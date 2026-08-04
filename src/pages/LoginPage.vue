<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import LoginForm from '@/components/auth/LoginForm.vue'
import OtpVerifyForm from '@/components/auth/OtpVerifyForm.vue'
import { QIXI_DATE, QIXI_EDITION } from '@/config/content'
import { useAuthStore } from '@/stores/auth'

const authStore = useAuthStore()
const router = useRouter()
const route = useRoute()
const step = ref<'email' | 'otp'>('email')
const email = ref('')
const notice = ref<string | null>(null)

onMounted(() => {
  if (authStore.accessDenied) notice.value = '你没有访问权限。当前会话已经安全退出。'
})

const requestOtp = async (value: string): Promise<void> => {
  notice.value = null
  if (await authStore.sendOtp(value)) {
    email.value = value
    step.value = 'otp'
    notice.value = '验证码已发送，请查看邮箱。'
  }
}

const verifyOtp = async (token: string): Promise<void> => {
  notice.value = null
  if (await authStore.verifyOtp(email.value, token)) {
    const redirect = typeof route.query.redirect === 'string' ? route.query.redirect : '/'
    await router.replace(redirect)
  }
}

const back = (): void => {
  step.value = 'email'
  notice.value = null
  authStore.error = null
}
</script>

<template>
  <main class="safe-page grid min-h-screen place-items-center px-5 py-12">
    <section class="w-full max-w-md">
      <div class="mb-9 text-center">
        <div class="qixi-brand-heart mx-auto mb-6 text-sm" aria-hidden="true">
          ♥
        </div>
        <p class="text-xs uppercase tracking-[0.24em] text-accent">
          {{ QIXI_EDITION }} · {{ QIXI_DATE }}
        </p>
        <h1 class="mt-4 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
          笑笑和菜卷
        </h1>
        <p class="mt-3 text-sm leading-6 text-muted">
          这里只保存属于我们的故事。
        </p>
      </div>

      <div class="rounded-[2rem] border border-accent/15 bg-white/72 p-6 shadow-soft backdrop-blur sm:p-8">
        <div
          v-if="authStore.error || notice"
          class="mb-5 space-y-2"
          aria-live="polite"
        >
          <p
            v-if="authStore.error"
            class="rounded-xl bg-rose/10 px-4 py-3 text-sm leading-6 text-rose"
          >
            {{ authStore.error }}
          </p>
          <p
            v-if="notice"
            class="rounded-xl bg-cappuccino/25 px-4 py-3 text-sm leading-6 text-ink"
          >
            {{ notice }}
          </p>
        </div>

        <LoginForm
          v-if="step === 'email'"
          :busy="authStore.busy"
          @submit="requestOtp"
        />
        <OtpVerifyForm
          v-else
          :email="email"
          :busy="authStore.busy"
          @submit="verifyOtp"
          @back="back"
          @resend="requestOtp(email)"
        />
      </div>
      <p class="mt-6 text-center text-xs text-muted">
        ♥ Version 0.52 · Private by design
      </p>
    </section>
  </main>
</template>
