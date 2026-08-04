<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { INTRO_LINES, QIXI_DATE, QIXI_EDITION } from '@/config/content'
import { useUiStore } from '@/stores/ui'

const ui = useUiStore()
const stage = ref(0)
const effectiveReduceMotion = computed(() => ui.effectiveReduceMotion)
const complete = computed(() => stage.value >= INTRO_LINES.length)
const timers: number[] = []
let previousBodyOverflow = ''
const finish = (): void => ui.finishIntro()
const keydown = (event: KeyboardEvent): void => { if (event.key === 'Escape') finish() }
onMounted(() => {
  previousBodyOverflow = document.body.style.overflow
  document.body.style.overflow = 'hidden'
  document.addEventListener('keydown', keydown)
  if (ui.effectiveReduceMotion) { stage.value = INTRO_LINES.length; return }
  INTRO_LINES.forEach((_line, index) => timers.push(window.setTimeout(() => { stage.value = index + 1 }, 1_000 + index * 1_400)))
})
onBeforeUnmount(() => { timers.forEach(window.clearTimeout); document.removeEventListener('keydown', keydown); document.body.style.overflow = previousBodyOverflow })
</script>
<template>
  <Teleport to="body">
    <section
      class="intro-layer qixi-intro fixed inset-0 z-[80] grid min-h-screen place-items-center bg-page px-6 text-center"
      role="dialog"
      aria-modal="true"
      aria-label="欢迎进入恋爱档案馆"
    >
      <button
        class="absolute right-5 top-[max(1.25rem,env(safe-area-inset-top))] min-h-11 rounded-full px-4 text-sm text-secondary"
        type="button"
        @click="finish"
      >
        跳过
      </button>
      <div class="max-w-lg">
        <div class="qixi-heart-seal mx-auto" aria-hidden="true">
          ♥
        </div>
        <p class="mt-7 text-[10px] uppercase tracking-[0.3em] text-gold">
          {{ QIXI_EDITION }} · {{ QIXI_DATE }}
        </p>
        <p
          v-for="(line, index) in INTRO_LINES"
          v-show="stage > index || effectiveReduceMotion"
          :key="line"
          class="intro-line mt-4 text-sm tracking-[0.22em] text-secondary"
          :class="index === 2 ? 'text-2xl font-semibold tracking-normal text-text sm:text-4xl' : ''"
        >
          {{ line }}
        </p>
        <button
          v-if="complete"
          class="mt-10 min-h-12 rounded-full bg-accent px-8 text-sm text-white shadow-card"
          type="button"
          autofocus
          @click="finish"
        >
          开始阅读
        </button>
      </div>
    </section>
  </Teleport>
</template>

<style scoped>
.qixi-intro { background: radial-gradient(circle at 50% 38%, rgba(181,22,50,.12), transparent 20rem), var(--color-page); }
.qixi-intro::before, .qixi-intro::after { position: absolute; color: rgba(181,22,50,.035); content: "♥"; font-size: min(42vw, 28rem); line-height: 1; pointer-events: none; }
.qixi-intro::before { top: -10rem; left: -8rem; transform: rotate(-12deg); }
.qixi-intro::after { right: -8rem; bottom: -12rem; transform: rotate(12deg); }
.qixi-heart-seal { display: grid; height: 5.5rem; width: 5.5rem; place-items: center; border: .3rem double rgba(255,255,255,.85); border-radius: 999px; background: var(--color-accent); color: #fff; font-size: 2rem; box-shadow: 0 16px 40px rgba(181,22,50,.25); transform: rotate(-5deg); }
</style>
