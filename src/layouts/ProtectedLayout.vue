<script setup lang="ts">
import { onMounted, watch } from 'vue'
import { RouterView, useRouter } from 'vue-router'
import AppHeader from '@/components/layout/AppHeader.vue'
import WelcomeIntro from '@/components/intro/WelcomeIntro.vue'
import { useAuthStore } from '@/stores/auth'
import { useUiStore } from '@/stores/ui'

const auth = useAuthStore(); const ui = useUiStore(); const router = useRouter()
watch(() => auth.phase, (phase) => { if (phase === 'anonymous') void router.replace({ name: 'login' }) })
onMounted(() => { ui.initializePreferences(); ui.playIntro() })
</script>
<template>
  <div
    v-if="auth.isAuthorized"
    class="min-h-screen overflow-x-clip"
  >
    <WelcomeIntro v-if="ui.introPlaying" />
    <AppHeader />
    <main>
      <RouterView v-slot="{ Component, route }">
        <Transition
          name="page"
          mode="out-in"
        >
          <component
            :is="Component"
            :key="route.path"
          />
        </Transition>
      </RouterView>
    </main>
  </div>
  <div
    v-else
    class="safe-page grid min-h-screen place-items-center text-sm text-secondary"
    role="status"
  >
    正在验证访问权限…
  </div>
</template>
