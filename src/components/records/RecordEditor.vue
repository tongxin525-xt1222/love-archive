<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import MediaUploader from '@/components/media/MediaUploader.vue'
import type { DayRecordFormInput, Tag } from '@/types/records'

const props = defineProps<{
  initialValue: DayRecordFormInput
  tags: Tag[]
  busy: boolean
  submitLabel: string
  minDate: string
  recordId?: string
}>()
const emit = defineEmits<{ submit: [value: DayRecordFormInput]; dirty: [value: boolean] }>()
const form = reactive<DayRecordFormInput>({ ...props.initialValue, tagIds: [...props.initialValue.tagIds], newTagNames: [...props.initialValue.newTagNames] })
const newTag = ref('')
const errors = reactive({ recordDate: '', newTag: '' })
const baseline = JSON.stringify(form)
watch(form, () => emit('dirty', JSON.stringify(form) !== baseline), { deep: true })

const selected = computed(() => new Set(form.tagIds))
const toggleTag = (id: string): void => {
  form.tagIds = selected.value.has(id) ? form.tagIds.filter((value) => value !== id) : [...form.tagIds, id]
}
const addTag = (): void => {
  const value = newTag.value.trim()
  errors.newTag = ''
  if (!value || value.length > 30) { errors.newTag = '标签需为 1–30 个字符。'; return }
  if (props.tags.some((tag) => tag.name.toLowerCase() === value.toLowerCase())) { errors.newTag = '这个标签已经存在，可直接选择。'; return }
  if (!form.newTagNames.some((name) => name.toLowerCase() === value.toLowerCase())) form.newTagNames.push(value)
  newTag.value = ''
}
const submit = (): void => {
  errors.recordDate = form.recordDate ? '' : '请选择记录日期。'
  if (errors.recordDate || props.busy) return
  emit('submit', { ...form, tagIds: [...form.tagIds], newTagNames: [...form.newTagNames] })
}
</script>
<template>
  <form
    class="space-y-7"
    novalidate
    @submit.prevent="submit"
  >
    <fieldset class="editor-section">
      <legend class="editor-legend">
        <span>01</span> 文字记录
      </legend>
      <div class="mt-6 grid gap-5 sm:grid-cols-2">
        <label
          class="block"
          for="record-date"
        ><span class="field-label">日期 <span aria-hidden="true">*</span></span><input
          id="record-date"
          v-model="form.recordDate"
          class="field-control"
          type="date"
          required
          :min="minDate"
          :aria-invalid="Boolean(errors.recordDate)"
          :aria-describedby="errors.recordDate ? 'date-error' : undefined"
        ></label>
        <label
          class="block"
          for="record-title"
        ><span class="field-label">给今天起个名字</span><input
          id="record-title"
          v-model="form.title"
          class="field-control"
          maxlength="200"
          placeholder="比如：一起看完日落"
        ></label>
      </div>
      <p
        v-if="errors.recordDate"
        id="date-error"
        class="field-error"
        role="alert"
      >
        <span aria-hidden="true">!</span> {{ errors.recordDate }}
      </p>
      <label
        class="mt-6 block"
        for="record-content"
      ><span class="field-label">今天想说的话</span><textarea
        id="record-content"
        v-model="form.content"
        class="field-control min-h-52 resize-y py-4 leading-8"
        placeholder="把这一天慢慢写下来…"
      /></label>
      <div class="mt-6 grid gap-5 sm:grid-cols-2">
        <label
          class="block"
          for="record-weather"
        ><span class="field-label">天气</span><input
          id="record-weather"
          v-model="form.weather"
          class="field-control"
          maxlength="50"
          placeholder="晴、微风"
        ></label>
        <label
          class="block"
          for="record-location"
        ><span class="field-label">我们去了哪里</span><input
          id="record-location"
          v-model="form.location"
          class="field-control"
          maxlength="200"
          placeholder="记下我们去过的地方"
        ></label>
      </div>
      <fieldset class="mt-7 border-0 p-0">
        <legend class="field-label">
          今天的关键词
        </legend>
        <div class="flex flex-wrap gap-2">
          <button
            v-for="tag in tags"
            :key="tag.id"
            class="min-h-11 rounded-full border px-4 text-sm"
            :class="selected.has(tag.id) ? 'border-accent bg-accent-soft/35 text-ink' : 'border-border text-muted'"
            type="button"
            :aria-pressed="selected.has(tag.id)"
            @click="toggleTag(tag.id)"
          >
            {{ tag.name }}
          </button>
        </div>
      </fieldset>
      <div class="mt-5">
        <label
          class="field-label"
          for="new-tag"
        >添加新关键词</label>
        <div class="flex min-w-0 flex-col gap-2 sm:flex-row">
          <input
            id="new-tag"
            v-model="newTag"
            class="field-control min-w-0 flex-1"
            maxlength="30"
            placeholder="最多 30 个字符"
            :aria-invalid="Boolean(errors.newTag)"
            :aria-describedby="errors.newTag ? 'new-tag-error' : undefined"
            @keydown.enter.prevent="addTag"
          >
          <button
            class="secondary-action shrink-0"
            type="button"
            @click="addTag"
          >
            添加
          </button>
        </div>
        <p
          v-if="errors.newTag"
          id="new-tag-error"
          class="field-error"
          role="alert"
        >
          <span aria-hidden="true">!</span> {{ errors.newTag }}
        </p>
        <div class="mt-3 flex flex-wrap gap-2">
          <button
            v-for="(tag, index) in form.newTagNames"
            :key="tag"
            class="rounded-full bg-gold/10 px-3 py-2 text-sm text-gold"
            type="button"
            :aria-label="`移除新标签 ${tag}`"
            @click="form.newTagNames.splice(index, 1)"
          >
            {{ tag }} ×
          </button>
        </div>
      </div>
    </fieldset>

    <fieldset class="editor-section">
      <legend class="editor-legend">
        <span>02</span> 照片和视频
      </legend>
      <p class="mb-5 mt-2 text-sm leading-6 text-muted">
        可以先挑选媒体，再和文字一起保存；失败的单项仍可重试。
      </p>
      <MediaUploader :record-id="recordId" />
    </fieldset>

    <div
      class="editor-actions"
      data-testid="mobile-save-area"
    >
      <p class="hidden text-sm text-muted sm:block">
        保存后仍可以继续修改这一天。
      </p>
      <button
        class="primary-action w-full sm:w-auto"
        type="submit"
        :disabled="busy"
      >
        {{ busy ? '正在保存…' : submitLabel }}
      </button>
    </div>
  </form>
</template>
