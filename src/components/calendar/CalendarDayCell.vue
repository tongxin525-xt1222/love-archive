<script setup lang="ts">
import { ref, watch } from 'vue'
import type { CalendarCell, DayRecordSummary } from '@/types/records'

const props = defineProps<{ cell: CalendarCell; record?: DayRecordSummary; thumbnail?: string }>()
const emit = defineEmits<{
  activate: [cell: CalendarCell, record: DayRecordSummary | undefined]
  preview: [record: DayRecordSummary, target: HTMLElement]
  leave: []
}>()
const thumbnailFailed = ref(false)
watch(() => props.thumbnail, () => { thumbnailFailed.value = false })

const showPreview = (event: MouseEvent | FocusEvent): void => {
  if (props.record && event.currentTarget instanceof HTMLElement) emit('preview', props.record, event.currentTarget)
}

const label = (): string => {
  const recordText = props.record ? `，有记录：${props.record.title || `Day ${props.record.relationshipDay}`}` : '，无记录，按 Enter 新增'
  return `${props.cell.date}${recordText}${props.cell.isToday ? '，今天' : ''}`
}
const activate = (): void => emit('activate', props.cell, props.record)
</script>
<template>
  <button
    class="calendar-day group relative min-h-[4.75rem] w-full overflow-hidden rounded-xl border p-1 text-left transition sm:min-h-28 sm:rounded-2xl sm:p-2"
    :class="[
      cell.isCurrentMonth ? 'border-transparent bg-white/45' : 'border-transparent bg-white/15 text-muted/50',
      cell.isToday ? 'ring-1 ring-gold' : '',
      record ? 'hover:-translate-y-0.5 hover:border-rose/35 hover:bg-white/80 focus:border-rose/50' : 'hover:bg-white/55',
    ]"
    type="button"
    :aria-label="label()"
    @click="activate"
    @keydown.enter.prevent="activate"
    @keydown.space.prevent="activate"
    @mouseenter="showPreview"
    @mouseleave="emit('leave')"
    @focus="showPreview"
    @blur="emit('leave')"
  >
    <span class="flex items-center justify-between text-xs sm:text-sm">
      <span :class="cell.isToday ? 'font-semibold text-gold' : ''">{{ cell.dayNumber }}<span
        v-if="cell.isToday"
        class="sr-only"
      >，今天</span></span>
      <span
        v-if="cell.isRelationshipStart"
        class="rounded-full bg-accent-soft/55 px-1 text-[8px] text-accent sm:text-[10px]"
      >始</span>
      <span
        v-else-if="cell.isDay52"
        class="rounded-full border border-gold/35 px-0.5 text-[8px] text-gold sm:px-1 sm:text-[10px]"
      ><span
        class="sm:hidden"
        aria-hidden="true"
      >◇</span><span class="sr-only">Day 52</span><span
        class="hidden sm:inline"
        aria-hidden="true"
      >Day 52</span></span>
    </span>
    <span
      v-if="record"
      class="mt-2 block"
    >
      <img
        v-if="thumbnail && !thumbnailFailed"
        :src="thumbnail"
        alt=""
        loading="lazy"
        class="mb-1 h-8 w-full rounded-lg object-cover sm:h-10"
        @error="thumbnailFailed = true"
      >
      <span class="hidden truncate text-xs font-medium text-ink sm:block">{{ record.title || `Day ${record.relationshipDay}` }}</span>
      <span class="mt-1 hidden flex-wrap gap-1 sm:flex">
        <span
          v-for="tag in record.tags.slice(0, 2)"
          :key="tag.id"
          class="rounded-full bg-cappuccino/30 px-1.5 py-0.5 text-[9px] text-muted"
        >{{ tag.name }}</span>
      </span>
      <span class="mt-1 flex items-center gap-1 text-[8px] text-accent sm:text-[10px]"><span aria-hidden="true">●</span><span class="sr-only sm:not-sr-only">已记录</span><span
        v-if="record.imageCount + record.videoCount"
        class="hidden sm:inline"
      > · 媒体 {{ record.imageCount + record.videoCount }}</span></span>
    </span>
  </button>
</template>
