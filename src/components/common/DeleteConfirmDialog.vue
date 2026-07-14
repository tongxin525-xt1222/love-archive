<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue'

defineProps<{ busy: boolean }>()
const emit = defineEmits<{ confirm: []; close: [] }>()
const panel = ref<HTMLElement | null>(null)
let previouslyFocused: HTMLElement | null = null
let previousBodyOverflow = ''

const onKeydown = (event: KeyboardEvent): void => {
  if (event.key === 'Escape') emit('close')
  if (event.key !== 'Tab' || !panel.value) return
  const focusable = [...panel.value.querySelectorAll<HTMLElement>('button:not(:disabled)')]
  if (focusable.length === 0) return
  const first = focusable[0]
  const last = focusable.at(-1)
  if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus() }
  else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus() }
}

onMounted(() => {
  previouslyFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null
  previousBodyOverflow = document.body.style.overflow
  document.body.style.overflow = 'hidden'
  document.addEventListener('keydown', onKeydown)
  void nextTick(() => panel.value?.querySelector<HTMLElement>('button')?.focus())
})
onBeforeUnmount(() => { document.removeEventListener('keydown', onKeydown); document.body.style.overflow = previousBodyOverflow; previouslyFocused?.focus() })
</script>
<template>
  <Teleport to="body">
    <div
      class="fixed inset-0 z-50 grid place-items-center bg-ink/35 p-5"
      role="presentation"
      @click.self="emit('close')"
    >
      <section
        ref="panel"
        class="w-full max-w-md rounded-[2rem] bg-paper p-6 shadow-soft sm:p-8"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="delete-title"
      >
        <h2
          id="delete-title"
          class="text-xl font-semibold text-ink"
        >
          确认删除这一天的记录吗？
        </h2>
        <p class="mt-4 whitespace-pre-line text-sm leading-7 text-muted">
          删除后，关联的文字、标签和媒体记录都会被删除。
          关联的私有 Storage 文件也会同步移除。
          此操作无法撤销。
        </p>
        <div class="mt-7 flex justify-end gap-3">
          <button
            class="min-h-11 rounded-full border border-cappuccino px-5 text-sm"
            type="button"
            :disabled="busy"
            @click="emit('close')"
          >
            取消
          </button>
          <button
            class="min-h-11 rounded-full bg-danger px-5 text-sm text-white disabled:opacity-50"
            type="button"
            :disabled="busy"
            @click="emit('confirm')"
          >
            {{ busy ? '正在删除…' : '确认删除' }}
          </button>
        </div>
      </section>
    </div>
  </Teleport>
</template>
