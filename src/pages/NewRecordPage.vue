<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { onBeforeRouteLeave, useRoute, useRouter } from 'vue-router'
import RecordEditor from '@/components/records/RecordEditor.vue'
import { appConfig } from '@/config/app'
import { getRecordByDate } from '@/services/records/recordService'
import { useRecordsStore } from '@/stores/records'
import { useMediaStore } from '@/stores/media'
import type { DayRecordFormInput } from '@/types/records'
import { formatLocalDate, parseLocalDate } from '@/utils/relationshipDay'

const store = useRecordsStore(); const route = useRoute(); const router = useRouter(); const dirty = ref(false); const duplicateId = ref<string | null>(null)
const media=useMediaStore();const createdId=ref<string|undefined>()
const normalizeDate = (value: unknown): string => {
  if (typeof value !== 'string') return formatLocalDate(new Date(), appConfig.timezone)
  try { parseLocalDate(value); return value } catch { return formatLocalDate(new Date(), appConfig.timezone) }
}
const queryDate = normalizeDate(route.query.date)
const initial: DayRecordFormInput = { recordDate: queryDate, title: '', content: '', weather: '', location: '', tagIds: [], newTagNames: [] }
const beforeUnload = (event: BeforeUnloadEvent): void => { if (dirty.value) event.preventDefault() }
onMounted(() => { window.addEventListener('beforeunload', beforeUnload); void store.fetchTags() })
onBeforeUnmount(() => window.removeEventListener('beforeunload', beforeUnload))
onBeforeRouteLeave(() => (!dirty.value&&!media.uploading&&media.uploadQueue.length===0) || window.confirm('还有未保存或未完成上传的内容，确定离开吗？'))
const save = async (value: DayRecordFormInput): Promise<void> => {
  if(createdId.value){const result=await media.uploadQueueItems(createdId.value);if(result.failures.length===0){media.clearUploadQueue();dirty.value=false;await router.replace({name:'record-detail',params:{id:createdId.value}})}return}
  duplicateId.value = null
  try {
    const existing = await getRecordByDate(value.recordDate)
    if (existing) { duplicateId.value = existing.id; return }
  } catch {
    // RPC remains authoritative; this preliminary check only improves the duplicate-date experience.
  }
  const record = await store.createRecord(value)
  if (record) { createdId.value=record.id;const result=await media.uploadQueueItems(record.id);if(result.failures.length===0){dirty.value=false;media.clearUploadQueue();await router.replace({name:'record-detail',params:{id:record.id}})} }
}
</script>
<template>
  <section class="editor-page mx-auto max-w-4xl px-5 py-8 sm:px-8 sm:py-14">
    <RouterLink
      class="secondary-link"
      to="/home"
    >
      ← 返回日历
    </RouterLink>
    <header class="mb-9 mt-9 border-b border-border pb-8 sm:mb-12 sm:mt-12">
      <p class="eyebrow">
        New Entry
      </p>
      <h1 class="mt-3 text-4xl font-semibold text-ink sm:text-5xl">
        写下今天
      </h1>
      <p class="mt-4 max-w-xl text-base leading-7 text-muted">
        把照片、日期和此刻想说的话，一起收进我们的档案里。
      </p>
    </header>
    <p
      v-if="store.error"
      class="mb-5 rounded-2xl border border-danger/25 bg-danger/5 p-4 text-sm text-danger"
      role="alert"
    >
      {{ store.error }}
    </p><p
      v-if="duplicateId"
      class="mb-5 rounded-2xl border border-gold/25 bg-gold/10 p-4 text-sm text-ink"
      role="status"
    >
      这个日期已经有记录。<RouterLink
        class="underline"
        :to="`/records/${duplicateId}/edit`"
      >
        前往编辑
      </RouterLink>
    </p><RecordEditor
      :initial-value="initial"
      :tags="store.availableTags"
      :busy="store.saving"
      submit-label="保存记录"
      :min-date="appConfig.relationshipStartDate"
      :record-id="createdId"
      @dirty="dirty = $event"
      @submit="save"
    />
  </section>
</template>
