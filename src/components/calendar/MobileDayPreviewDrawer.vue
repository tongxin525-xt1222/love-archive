<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import type { DayRecordSummary } from '@/types/records'
import { getWeekdayText } from '@/utils/relationshipDay'

defineProps<{ record: DayRecordSummary; mediaUrls: string[] }>()
const emit = defineEmits<{ close: [] }>()
const panel = ref<HTMLElement | null>(null)
const failed = ref(new Set<string>())
let previous: HTMLElement | null = null
let previousBodyOverflow = ''
const markFailed = (url: string): void => { failed.value = new Set([...failed.value, url]) }
const keydown = (event: KeyboardEvent): void => {
  if (event.key === 'Escape') emit('close')
  if (event.key !== 'Tab' || !panel.value) return
  const items = [...panel.value.querySelectorAll<HTMLElement>('a,button')]
  const first = items[0]; const last = items.at(-1)
  if (document.activeElement === panel.value) { event.preventDefault(); (event.shiftKey ? last : first)?.focus() }
  else if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus() }
  else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus() }
}
onMounted(() => { previous = document.activeElement instanceof HTMLElement ? document.activeElement : null; previousBodyOverflow = document.body.style.overflow; document.body.style.overflow = 'hidden'; document.addEventListener('keydown', keydown); void nextTick(() => panel.value?.focus()) })
onBeforeUnmount(() => { document.removeEventListener('keydown', keydown); document.body.style.overflow = previousBodyOverflow; previous?.focus() })
</script>
<template>
  <Teleport to="body">
    <div
      class="fixed inset-0 z-50 flex items-end bg-ink/30"
      @click.self="emit('close')"
    >
      <section
        ref="panel"
        class="mobile-drawer-panel safe-page flex w-full flex-col rounded-t-[2rem] bg-paper px-5 pt-4 shadow-overlay sm:px-6"
        tabindex="-1"
        role="dialog"
        aria-modal="true"
        aria-labelledby="drawer-title"
      >
        <div class="mx-auto mb-4 h-1 w-12 rounded-full bg-cappuccino/45" />
        <div class="min-h-0 overflow-y-auto overscroll-contain pr-1">
          <div
            v-if="mediaUrls.length"
            class="mb-4 grid h-36 gap-1.5 overflow-hidden rounded-2xl bg-accent-soft/20"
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
                class="grid h-full place-items-center px-1 text-center text-xs text-secondary"
              >照片暂不可用</span>
            </template>
          </div>
          <p class="text-xs tracking-wider text-gold">
            {{ record.recordDate }} · {{ getWeekdayText(record.recordDate) }}
          </p>
          <p class="mt-1 text-xs uppercase tracking-[0.18em] text-accent">
            Day {{ record.relationshipDay }}
          </p>
          <h2
            id="drawer-title"
            class="mt-2 break-words text-xl font-semibold text-ink"
          >
            {{ record.title || '这一天' }}
          </h2>
          <p class="mt-3 line-clamp-5 whitespace-pre-line text-base leading-7 text-muted">
            {{ record.content || '这一天还没有写下文字。' }}
          </p>
          <div class="mt-3 flex flex-wrap gap-2">
            <span
              v-for="tag in record.tags.slice(0, 3)"
              :key="tag.id"
              class="rounded-full bg-cappuccino/20 px-2 py-1 text-xs"
            >{{ tag.name }}</span>
          </div>
          <p class="mt-3 text-xs text-muted">
            图片 {{ record.imageCount }} · 视频 {{ record.videoCount }}
          </p>
        </div>
        <div class="mt-5 grid shrink-0 grid-cols-3 gap-2 border-t border-border pt-4">
          <RouterLink
            class="grid min-h-11 place-items-center rounded-full bg-ink text-sm text-paper"
            :to="`/records/${record.id}`"
          >
            查看详情
          </RouterLink>
          <RouterLink
            class="grid min-h-11 place-items-center rounded-full border border-cappuccino text-sm"
            :to="`/records/${record.id}/edit`"
          >
            编辑
          </RouterLink>
          <button
            class="min-h-11 rounded-full border border-cappuccino text-sm"
            type="button"
            @click="emit('close')"
          >
            关闭
          </button>
        </div>
      </section>
    </div>
  </Teleport>
</template>
