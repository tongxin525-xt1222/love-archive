<script setup lang="ts">
import { APP_SUBTITLE, APP_TITLE, HOME_HERO_TEXT, INITIAL_VERSION } from '@/config/content'
defineProps<{ relationshipDay:number; startDate:string }>()
</script>
<template>
  <section class="relative mx-auto flex min-h-[72vh] max-w-content items-center px-5 py-20 sm:px-8">
    <div class="relative max-w-3xl">
      <p class="text-xs uppercase tracking-[0.3em] text-gold">
        Love Archive · Version {{ INITIAL_VERSION }}
      </p>
      <h1 class="mt-7 text-4xl font-semibold leading-tight tracking-[-0.035em] text-text sm:text-7xl">
        {{ APP_TITLE }}
      </h1>
      <p class="mt-4 text-base text-secondary sm:text-lg">
        {{ APP_SUBTITLE }}
      </p>
      <div class="mt-10 flex flex-wrap items-end gap-x-5 gap-y-3">
        <span class="text-sm uppercase tracking-[0.2em] text-secondary">我们已经在一起</span><strong class="text-5xl font-semibold tabular-nums text-accent sm:text-7xl">Day {{ relationshipDay }}</strong>
      </div>
      <p class="mt-5 tracking-[0.12em] text-secondary">
        {{ startDate.replaceAll('-', '.') }} — 至今
      </p>
      <p class="mt-10 whitespace-pre-line text-xl leading-9 text-text sm:text-2xl">
        {{ HOME_HERO_TEXT.join('\n') }}
      </p>
      <a
        class="mt-10 inline-flex min-h-12 items-center rounded-full border border-accent-soft bg-surface/75 px-6 text-sm text-text shadow-card"
        href="#love-calendar"
      >查看我们的故事 ↓</a>
    </div>
    <div class="pointer-events-none absolute right-8 top-20 hidden h-64 w-48 rotate-3 rounded-[1.5rem] border border-white/80 bg-surface/55 shadow-card lg:block">
      <span class="absolute bottom-4 left-5 text-xs tracking-[0.18em] text-secondary">52 DAYS · AND MORE</span>
    </div>
  </section>
</template>
