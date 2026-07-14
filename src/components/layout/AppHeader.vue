<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { APP_ENGLISH_TITLE, APP_TITLE } from '@/config/content'
import { useAuthStore } from '@/stores/auth'
import { useUiStore } from '@/stores/ui'

const auth = useAuthStore(); const ui = useUiStore(); const route = useRoute(); const router = useRouter()
const menu = ref<HTMLElement | null>(null); const trigger = ref<HTMLButtonElement | null>(null)
let previousBodyOverflow = ''
const nickname = () => auth.allowedUser?.role === 'owner' ? '菜卷' : '笑笑'
const close = (restoreFocus = true): void => {
  if (!ui.mobileNavOpen) return
  ui.setMobileNav(false)
  if (restoreFocus) void nextTick(() => trigger.value?.focus())
}
const keydown = (event: KeyboardEvent): void => {
  if (!ui.mobileNavOpen) return
  if (event.key === 'Escape') { close(); return }
  if (event.key !== 'Tab' || !menu.value) return
  const items = [...menu.value.querySelectorAll<HTMLElement>('a,button:not(:disabled)')]
  const first = items[0]; const last = items.at(-1)
  if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus() }
  else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus() }
}
const signOut = async (): Promise<void> => { close(); await auth.signOut(); await router.replace({ name: 'login' }) }
watch(() => route.fullPath, () => close(false))
watch(() => ui.mobileNavOpen, (open) => {
  if (open) {
    previousBodyOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    void nextTick(() => menu.value?.querySelector<HTMLElement>('a')?.focus())
  } else document.body.style.overflow = previousBodyOverflow
})
onMounted(() => document.addEventListener('keydown', keydown))
onBeforeUnmount(() => { document.removeEventListener('keydown', keydown); document.body.style.overflow = previousBodyOverflow })
</script>
<template>
  <header class="sticky top-0 z-30 border-b border-border bg-page/90 backdrop-blur-xl">
    <div class="mx-auto flex min-h-16 max-w-content items-center justify-between px-4 sm:px-8">
      <RouterLink
        class="flex items-center gap-3"
        to="/home"
      >
        <span class="grid h-9 w-9 place-items-center rounded-full border border-accent-soft text-xs text-accent">LA</span><span><span class="block text-sm font-semibold text-text">{{ APP_TITLE }}</span><span class="block text-[10px] uppercase tracking-[0.2em] text-secondary">{{ APP_ENGLISH_TITLE }}</span></span>
      </RouterLink>
      <nav
        class="hidden items-center gap-1 text-sm md:flex"
        aria-label="主导航"
      >
        <RouterLink
          class="nav-link"
          to="/home"
        >
          首页
        </RouterLink><RouterLink
          class="nav-link"
          to="/records/new"
        >
          新增记录
        </RouterLink><RouterLink
          class="nav-link"
          to="/settings"
        >
          设置
        </RouterLink><span class="mx-2 h-5 w-px bg-border" /><span class="px-2 text-secondary">{{ nickname() }}</span><button
          class="nav-link"
          type="button"
          @click="signOut"
        >
          退出
        </button>
      </nav>
      <button
        ref="trigger"
        class="grid min-h-11 min-w-11 place-items-center rounded-full border border-border md:hidden"
        type="button"
        aria-label="打开导航菜单"
        :aria-expanded="ui.mobileNavOpen"
        aria-controls="mobile-navigation"
        @click="ui.setMobileNav(true)"
      >
        ☰
      </button>
    </div>
    <Teleport to="body">
      <div
        v-if="ui.mobileNavOpen"
        class="fixed inset-0 z-[70] bg-text/25"
        @click.self="close()"
      >
        <nav
          id="mobile-navigation"
          ref="menu"
          class="safe-page ml-auto flex h-full w-[min(84vw,22rem)] flex-col bg-surface p-6 shadow-overlay"
          aria-label="移动导航"
        >
          <div class="mb-8 flex items-center justify-between">
            <span class="font-semibold">{{ nickname() }}的档案馆</span><button
              class="min-h-11 min-w-11"
              type="button"
              aria-label="关闭菜单"
              @click="close"
            >
              ×
            </button>
          </div><RouterLink
            class="mobile-nav-link"
            to="/home"
          >
            首页
          </RouterLink><RouterLink
            class="mobile-nav-link"
            to="/records/new"
          >
            写下今天
          </RouterLink><RouterLink
            class="mobile-nav-link"
            to="/settings"
          >
            设置
          </RouterLink><button
            class="mobile-nav-link mt-auto text-left text-danger"
            type="button"
            @click="signOut"
          >
            退出登录
          </button>
        </nav>
      </div>
    </Teleport>
  </header>
</template>
