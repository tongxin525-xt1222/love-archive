<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import CalendarDayCell from './CalendarDayCell.vue'
import DayPreviewPopover from './DayPreviewPopover.vue'
import MobileDayPreviewDrawer from './MobileDayPreviewDrawer.vue'
import type { CalendarCell, DayRecordSummary } from '@/types/records'
import type { HomeMediaItem } from '@/types/media'

const props = defineProps<{ cells: CalendarCell[]; records: DayRecordSummary[]; media?: HomeMediaItem[] }>()
const emit = defineEmits<{ emptyDate: [date: string]; openRecord: [id: string] }>()
const weekdays = ['一', '二', '三', '四', '五', '六', '日']
const recordsByDate = computed(() => new Map(props.records.map((record) => [record.recordDate, record])))
const mediaByRecord = computed(() => {
  const result = new Map<string, string[]>()
  for (const item of props.media ?? []) {
    if (item.mediaType !== 'image' || !item.signedUrl) continue
    const urls = result.get(item.recordId) ?? []
    if (urls.length < 3) urls.push(item.signedUrl)
    result.set(item.recordId, urls)
  }
  return result
})
const preview = ref<DayRecordSummary | null>(null)
const drawer = ref<DayRecordSummary | null>(null)
const position = ref({ top: '0px', left: '0px' })
let closeTimer: number | null = null

const cancelClose = (): void => { if (closeTimer !== null) window.clearTimeout(closeTimer); closeTimer = null }
const scheduleClose = (): void => { cancelClose(); closeTimer = window.setTimeout(() => { preview.value = null }, 140) }
const closePreview = (): void => { cancelClose(); preview.value = null }
const showPreview = (record: DayRecordSummary, target: HTMLElement): void => {
  if (window.matchMedia('(hover: none), (pointer: coarse)').matches) return
  cancelClose()
  const rect = target.getBoundingClientRect(); const gap = 8; const width = Math.min(336, window.innerWidth - gap * 2); const height = 390
  const left = Math.min(Math.max(gap, rect.left), window.innerWidth - width - gap)
  const top = rect.bottom + height + gap < window.innerHeight ? rect.bottom + gap : Math.max(gap, rect.top - height - gap)
  position.value = { top: `${top}px`, left: `${left}px` }; preview.value = record
}
const activate = (cell: CalendarCell, record?: DayRecordSummary): void => {
  if (!record) { emit('emptyDate', cell.date); return }
  if (window.matchMedia('(hover: none), (pointer: coarse)').matches) drawer.value = record
  else { closePreview(); emit('openRecord', record.id) }
}
onBeforeUnmount(cancelClose)
</script>
<template>
  <div>
    <div class="mb-2 grid grid-cols-7 text-center text-xs text-muted">
      <span
        v-for="day in weekdays"
        :key="day"
        class="py-2"
      >周{{ day }}</span>
    </div>
    <div
      class="grid grid-cols-7 gap-1 sm:gap-2"
      aria-label="恋爱日历"
    >
      <CalendarDayCell
        v-for="cell in cells"
        :key="cell.date"
        :cell="cell"
        :record="recordsByDate.get(cell.date)"
        :thumbnail="recordsByDate.get(cell.date) ? mediaByRecord.get(recordsByDate.get(cell.date)!.id)?.[0] : undefined"
        @activate="activate"
        @preview="showPreview"
        @leave="scheduleClose"
      />
    </div>
    <DayPreviewPopover
      v-if="preview"
      :record="preview"
      :position="position"
      :media-urls="mediaByRecord.get(preview.id) ?? []"
      @enter="cancelClose"
      @leave="scheduleClose"
      @close="closePreview"
      @open="emit('openRecord', $event)"
    />
    <MobileDayPreviewDrawer
      v-if="drawer"
      :record="drawer"
      :media-urls="mediaByRecord.get(drawer.id) ?? []"
      @close="drawer = null"
    />
  </div>
</template>
