<script setup lang="ts">
defineProps<{ message: string }>()
defineEmits<{ retry: [] }>()
</script>
<template>
  <div
    class="rounded-3xl border border-rose/25 bg-rose/10 p-6 text-center"
    role="alert"
  >
    <p class="text-sm text-rose">
      {{ message }}
    </p>
    <button
      class="mt-4 min-h-11 rounded-full bg-ink px-5 text-sm text-paper"
      type="button"
      @click="$emit('retry')"
    >
      重新尝试
    </button>
  </div>
</template>
