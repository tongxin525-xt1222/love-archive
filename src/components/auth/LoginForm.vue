<script setup lang="ts">
import { computed, ref } from 'vue'

const props = defineProps<{
  busy: boolean
}>()

const emit = defineEmits<{
  submit: [email: string]
}>()

const email = ref('')
const normalizedEmail = computed(() => email.value.trim().toLowerCase())
const canSubmit = computed(() => !props.busy && /^\S+@\S+\.\S+$/.test(normalizedEmail.value))

const submit = (): void => {
  if (canSubmit.value) emit('submit', normalizedEmail.value)
}
</script>

<template>
  <form
    class="space-y-5"
    novalidate
    @submit.prevent="submit"
  >
    <label class="block">
      <span class="mb-2 block text-sm text-muted">邮箱</span>
      <input
        v-model="email"
        class="min-h-12 w-full rounded-2xl border border-cappuccino bg-white/80 px-4 text-ink shadow-sm transition placeholder:text-muted/50 hover:border-rose focus:border-rose focus:outline-none"
        type="email"
        inputmode="email"
        autocomplete="email"
        placeholder="输入已开通的邮箱"
        :disabled="busy"
        required
      >
    </label>
    <button
      class="min-h-12 w-full rounded-2xl bg-ink px-5 font-medium text-paper transition hover:bg-ink/90 disabled:cursor-not-allowed disabled:opacity-50"
      type="submit"
      :disabled="!canSubmit"
    >
      {{ busy ? '正在发送…' : '发送验证码' }}
    </button>
    <p class="text-center text-xs leading-5 text-muted">
      这里只允许已经开通的两位成员登录，不提供公开注册。
    </p>
  </form>
</template>
