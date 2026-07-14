<script setup lang="ts">
import { computed, ref } from 'vue'

const props = defineProps<{
  email: string
  busy: boolean
}>()

const emit = defineEmits<{
  submit: [token: string]
  back: []
  resend: []
}>()

const token = ref('')
const normalizedToken = computed(() => token.value.replace(/\s/g, ''))
const canSubmit = computed(() => !props.busy && /^\d{6,8}$/.test(normalizedToken.value))

const submit = (): void => {
  if (canSubmit.value) emit('submit', normalizedToken.value)
}
</script>

<template>
  <form
    class="space-y-5"
    novalidate
    @submit.prevent="submit"
  >
    <div>
      <p class="text-sm text-muted">
        验证码已发送至
      </p>
      <p class="mt-1 break-all font-medium text-ink">
        {{ email }}
      </p>
    </div>
    <label class="block">
      <span class="mb-2 block text-sm text-muted">邮箱验证码</span>
      <input
        v-model="token"
        class="min-h-12 w-full rounded-2xl border border-cappuccino bg-white/80 px-4 text-center text-xl tracking-[0.35em] text-ink shadow-sm transition focus:border-rose focus:outline-none"
        type="text"
        inputmode="numeric"
        autocomplete="one-time-code"
        maxlength="8"
        placeholder="000000"
        :disabled="busy"
        required
      >
    </label>
    <button
      class="min-h-12 w-full rounded-2xl bg-ink px-5 font-medium text-paper transition hover:bg-ink/90 disabled:cursor-not-allowed disabled:opacity-50"
      type="submit"
      :disabled="!canSubmit"
    >
      {{ busy ? '正在验证…' : '进入我们的故事' }}
    </button>
    <div class="flex items-center justify-between gap-4 text-sm">
      <button
        class="min-h-11 text-muted hover:text-ink disabled:opacity-50"
        type="button"
        :disabled="busy"
        @click="emit('back')"
      >
        更换邮箱
      </button>
      <button
        class="min-h-11 text-rose hover:text-ink disabled:opacity-50"
        type="button"
        :disabled="busy"
        @click="emit('resend')"
      >
        重新发送
      </button>
    </div>
  </form>
</template>
