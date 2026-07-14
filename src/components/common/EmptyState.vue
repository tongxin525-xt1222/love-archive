<script setup lang="ts">
defineProps<{ title: string; description: string }>()
</script>
<template>
  <div class="rounded-3xl border border-dashed border-cappuccino bg-white/35 px-6 py-10 text-center">
    <p class="font-medium text-ink">
      {{ title }}
    </p>
    <p class="mt-2 text-sm text-muted">
      {{ description }}
    </p>
  </div>
</template>
