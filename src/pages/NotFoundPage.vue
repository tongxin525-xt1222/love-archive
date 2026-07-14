<script setup lang="ts">
import { RouterLink } from 'vue-router'
</script>

<template>
  <main class="safe-page grid min-h-screen place-items-center px-5 text-center">
    <div>
      <p class="text-sm uppercase tracking-[0.25em] text-gold">
        404
      </p>
      <h1 class="mt-4 text-3xl font-semibold text-ink">
        这一页还没有故事
      </h1>
      <RouterLink
        class="mt-8 inline-flex min-h-11 items-center rounded-full bg-ink px-6 text-sm text-paper"
        to="/"
      >
        回到首页
      </RouterLink>
    </div>
  </main>
</template>
