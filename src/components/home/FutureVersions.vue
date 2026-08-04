<script setup lang="ts">
import { FUTURE_VERSIONS, HOME_ENDING_TEXT } from '@/config/content'
</script>
<template>
  <footer class="mx-auto max-w-content px-5 pb-24 pt-16 text-center sm:px-8">
    <div class="mx-auto grid h-12 w-12 place-items-center rounded-full border border-accent/20 bg-accent/5 text-lg text-accent" aria-hidden="true">
      ♥
    </div><p class="mt-8 text-xl leading-9 text-text">
      {{ HOME_ENDING_TEXT[0] }}<br>{{ HOME_ENDING_TEXT[1] }}
    </p><div class="mt-10 flex flex-wrap justify-center gap-3">
      <div
        v-for="item in FUTURE_VERSIONS"
        :key="item.version"
        class="rounded-full border border-accent/15 bg-surface/65 px-5 py-3 text-left shadow-[0_8px_25px_rgba(103,20,36,.05)]"
      >
        <p class="text-xs tracking-wider text-gold">
          {{ item.version }}
        </p><p class="mt-1 text-xs text-secondary">
          {{ item.label }}
        </p>
      </div>
    </div>
  </footer>
</template>
