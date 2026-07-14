<script setup lang="ts">
import { FUTURE_VERSIONS, HOME_ENDING_TEXT } from '@/config/content'
</script>
<template>
  <footer class="mx-auto max-w-content px-5 pb-24 pt-16 text-center sm:px-8">
    <div class="mx-auto h-px w-16 bg-gold/60" /><p class="mt-10 text-xl leading-9 text-text">
      {{ HOME_ENDING_TEXT[0] }}<br>{{ HOME_ENDING_TEXT[1] }}
    </p><div class="mt-10 flex flex-wrap justify-center gap-3">
      <div
        v-for="item in FUTURE_VERSIONS"
        :key="item.version"
        class="rounded-full border border-border bg-surface/45 px-5 py-3 text-left"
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
