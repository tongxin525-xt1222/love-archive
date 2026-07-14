<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'

defineProps<{ images: Array<{ url: string; alt: string }>; index: number }>()
const emit = defineEmits<{ close: []; change: [number] }>()
const panel = ref<HTMLElement | null>(null)
let previous: HTMLElement | null = null
let previousBodyOverflow = ''
let touchStart: { x: number; y: number } | null = null

const key = (event: KeyboardEvent): void => {
  if (event.key === 'Escape') emit('close')
  if (event.key === 'ArrowLeft') emit('change', -1)
  if (event.key === 'ArrowRight') emit('change', 1)
  if (event.key !== 'Tab' || !panel.value) return
  const items = [...panel.value.querySelectorAll<HTMLElement>('button:not(:disabled)')]
  const first = items[0]; const last = items.at(-1)
  if (document.activeElement === panel.value) { event.preventDefault(); (event.shiftKey ? last : first)?.focus() }
  else if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus() }
  else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus() }
}
const touchBegin = (event: TouchEvent): void => {
  const point = event.touches[0]
  if (point) touchStart = { x: point.clientX, y: point.clientY }
}
const touchEnd = (event: TouchEvent): void => {
  const start = touchStart; const point = event.changedTouches[0]
  touchStart = null
  if (!start || !point) return
  const dx = point.clientX - start.x; const dy = point.clientY - start.y
  if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.35) return
  emit('change', dx < 0 ? 1 : -1)
}
const cancelTouch = (): void => { touchStart = null }

onMounted(() => {
  previous = document.activeElement instanceof HTMLElement ? document.activeElement : null
  previousBodyOverflow = document.body.style.overflow
  document.body.style.overflow = 'hidden'
  document.addEventListener('keydown', key)
  panel.value?.focus()
})
onBeforeUnmount(() => {
  document.body.style.overflow = previousBodyOverflow
  document.removeEventListener('keydown', key)
  previous?.focus()
})
</script>
<template>
  <Teleport to="body">
    <div
      class="fixed inset-0 z-50 grid place-items-center bg-black/90 p-3 sm:p-5"
      @click.self="emit('close')"
    >
      <section
        ref="panel"
        tabindex="-1"
        role="dialog"
        aria-modal="true"
        aria-label="图片全屏预览"
        class="relative flex h-full min-h-0 w-full items-center justify-center"
        @touchstart.passive="touchBegin"
        @touchend.passive="touchEnd"
        @touchcancel.passive="cancelTouch"
        @click.self="emit('close')"
      >
        <img
          :src="images[index]?.url"
          :alt="images[index]?.alt"
          class="max-h-[calc(100vh-7rem)] max-w-full object-contain [max-height:calc(100dvh-7rem)]"
        >
        <button
          class="absolute right-[max(.5rem,env(safe-area-inset-right))] top-[max(.5rem,env(safe-area-inset-top))] min-h-11 rounded-full bg-white/15 px-4 text-white backdrop-blur"
          type="button"
          @click="emit('close')"
        >
          关闭
        </button>
        <button
          class="absolute left-[max(.25rem,env(safe-area-inset-left))] top-1/2 min-h-11 min-w-11 -translate-y-1/2 rounded-full bg-white/15 px-3 text-white backdrop-blur"
          type="button"
          aria-label="上一张"
          @click="emit('change', -1)"
        >
          ←
        </button>
        <button
          class="absolute right-[max(.25rem,env(safe-area-inset-right))] top-1/2 min-h-11 min-w-11 -translate-y-1/2 rounded-full bg-white/15 px-3 text-white backdrop-blur"
          type="button"
          aria-label="下一张"
          @click="emit('change', 1)"
        >
          →
        </button>
        <p
          class="absolute bottom-[max(.5rem,env(safe-area-inset-bottom))] rounded-full bg-black/25 px-3 py-1 text-sm text-white"
          aria-live="polite"
        >
          {{ index + 1 }} / {{ images.length }}
        </p>
      </section>
    </div>
  </Teleport>
</template>
