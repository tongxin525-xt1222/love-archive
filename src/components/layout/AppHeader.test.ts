import { createPinia, setActivePinia } from 'pinia'
import { mount, type VueWrapper } from '@vue/test-utils'
import { createMemoryHistory, createRouter, type Router } from 'vue-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import AppHeader from './AppHeader.vue'
import { useAuthStore } from '@/stores/auth'
import { useUiStore } from '@/stores/ui'

vi.mock('@/api/supabase', () => ({ supabase: {} }))

let wrapper: VueWrapper | undefined
let router: Router

beforeEach(async () => {
  setActivePinia(createPinia())
  router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/home', component: { template: '<div />' } },
      { path: '/records/new', component: { template: '<div />' } },
      { path: '/settings', component: { template: '<div />' } },
    ],
  })
  await router.push('/home'); await router.isReady()
  useAuthStore().allowedUser = { id: 'allowed', email: 'private@example.test', role: 'partner', createdAt: '' }
})

afterEach(() => {
  wrapper?.unmount(); wrapper = undefined; document.body.style.overflow = ''
})

const mountHeader = (): VueWrapper => mount(AppHeader, {
  attachTo: document.body,
  global: { plugins: [router], stubs: { Teleport: true } },
})

describe('AppHeader mobile navigation', () => {
  it('打开时锁定滚动，ESC 关闭并恢复触发按钮焦点', async () => {
    wrapper = mountHeader()
    const trigger = wrapper.get('button[aria-label="打开导航菜单"]')
    await trigger.trigger('click')
    expect(useUiStore().mobileNavOpen).toBe(true)
    expect(document.body.style.overflow).toBe('hidden')
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    await wrapper.vm.$nextTick()
    expect(useUiStore().mobileNavOpen).toBe(false)
    expect(document.activeElement).toBe(trigger.element)
  })

  it('路由变化后关闭菜单', async () => {
    wrapper = mountHeader()
    await wrapper.get('button[aria-label="打开导航菜单"]').trigger('click')
    await router.push('/settings'); await wrapper.vm.$nextTick()
    expect(useUiStore().mobileNavOpen).toBe(false)
    expect(document.body.style.overflow).toBe('')
  })

  it('焦点在最后一项按 Tab 时回到第一项', async () => {
    wrapper = mountHeader()
    await wrapper.get('button[aria-label="打开导航菜单"]').trigger('click')
    await wrapper.vm.$nextTick()
    const menu = wrapper.get('#mobile-navigation')
    const focusable = menu.findAll('a,button')
    const first = focusable[0]?.element as HTMLElement
    const last = focusable.at(-1)?.element as HTMLElement
    last.focus()
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true }))
    expect(document.activeElement).toBe(first)
  })
})
