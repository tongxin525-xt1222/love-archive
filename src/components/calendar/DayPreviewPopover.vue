<script setup lang="ts">
import { ref } from 'vue'
import type { CSSProperties } from 'vue'
import { RouterLink } from 'vue-router'
import type { DayRecordSummary } from '@/types/records'
import { getWeekdayText } from '@/utils/relationshipDay'

const props = defineProps<{ record: DayRecordSummary; position: CSSProperties; mediaUrls: string[] }>()
const emit = defineEmits<{ enter: []; leave: []; close: []; open: [id: string] }>()
const failed = ref(new Set<string>())
const markFailed = (url: string): void => { failed.value = new Set([...failed.value, url]) }
const openFromCard = (event: KeyboardEvent): void => {
  if (event.target === event.currentTarget) emit('open', props.record.id)
}
</script>
<template>
  <aside
    class="preview-card fixed z-40 w-[min(21rem,calc(100vw-1rem))] rounded-3xl border border-white bg-surface p-5 shadow-overlay"
    :style="position"
    tabindex="0"
    @keydown.esc.stop="emit('close')"
    @keydown.enter="openFromCard"
    @mouseenter="$emit('enter')"
    @mouseleave="$emit('leave')"
  >
    <div
      v-if="mediaUrls.length"
      class="mb-4 grid h-28 gap-1.5 overflow-hidden rounded-2xl bg-accent-soft/20"
      :class="mediaUrls.length === 1 ? 'grid-cols-1' : mediaUrls.length === 2 ? 'grid-cols-2' : 'grid-cols-3'"
    >
      <template
        v-for="(url, index) in mediaUrls.slice(0, 3)"
        :key="url"
      >
        <img
          v-if="!failed.has(url)"
          :src="url"
          :alt="`${record.recordDate} ${record.title || '这一天'} 的第 ${index + 1} 张照片`"
          loading="lazy"
          class="h-full min-w-0 object-cover"
          @error="markFailed(url)"
        >
        <span
          v-else
          class="grid h-full place-items-center text-xs text-secondary"
        >照片暂不可用</span>
      </template>
    </div>
    <div
      v-else
      class="mb-4 grid h-16 place-items-center rounded-2xl border border-dashed border-border text-xs text-secondary"
    >
      这一天没有照片
    </div>
    <p class="text-xs tracking-wider text-gold">
      {{ record.recordDate }} · {{ getWeekdayText(record.recordDate) }}
    </p>
    <p class="mt-1 text-xs uppercase tracking-[0.18em] text-accent">
      Day {{ record.relationshipDay }}
    </p>
    <h3 class="mt-2 line-clamp-2 font-semibold text-ink">
      {{ record.title || '这一天' }}
    </h3>
    <p class="mt-2 line-clamp-3 whitespace-pre-line text-sm leading-6 text-muted">
      {{ record.content || '这一天还没有写下文字。' }}
    </p>
    <div class="mt-3 flex flex-wrap gap-1.5">
      <span
        v-for="tag in record.tags.slice(0, 3)"
        :key="tag.id"
        class="rounded-full bg-cappuccino/30 px-2 py-1 text-xs text-muted"
      >{{ tag.name }}</span>
    </div>
    <p class="mt-3 text-xs text-muted">
      图片 {{ record.imageCount }} · 视频 {{ record.videoCount }}
    </p>
    <RouterLink
      class="mt-4 inline-flex min-h-10 items-center rounded-full bg-ink px-4 text-sm text-paper"
      :to="`/records/${record.id}`"
    >
      查看当天
    </RouterLink>
  </aside>
</template>
