import { createPinia, setActivePinia } from 'pinia'
import { mount, type VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import WelcomeIntro from './WelcomeIntro.vue'
import { useUiStore } from '@/stores/ui'

let wrapper: VueWrapper | undefined

const mountIntro = (): VueWrapper => mount(WelcomeIntro, {
  global: { stubs: { Teleport: true } },
})

beforeEach(() => {
  localStorage.clear()
  setActivePinia(createPinia())
  vi.useFakeTimers()
})

afterEach(() => {
  wrapper?.unmount()
  wrapper = undefined
  vi.useRealTimers()
  document.body.style.overflow = ''
})

describe('WelcomeIntro', () => {
  it('按顺序展示文案并通过开始阅读完成', async () => {
    wrapper = mountIntro()
    expect(wrapper.text()).not.toContain('开始阅读')
    await vi.advanceTimersByTimeAsync(4_000)
    const start = wrapper.findAll('button').find(button => button.text() === '开始阅读')
    expect(start).toBeDefined()
    await start?.trigger('click')
    expect(useUiStore().hasSeenIntro).toBe(true)
    expect(localStorage.getItem('love-archive-has-seen-intro')).toBe('true')
  })

  it('可以随时跳过', async () => {
    wrapper = mountIntro()
    await wrapper.get('button').trigger('click')
    expect(useUiStore().introPlaying).toBe(false)
    expect(useUiStore().hasSeenIntro).toBe(true)
  })

  it('ESC 可以跳过', () => {
    wrapper = mountIntro()
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    expect(useUiStore().hasSeenIntro).toBe(true)
  })

  it('减少动效时直接显示完整内容和开始按钮', async () => {
    useUiStore().systemReduceMotion = true
    wrapper = mountIntro()
    await wrapper.vm.$nextTick()
    expect(wrapper.text()).toContain('给笑笑的一份礼物')
    expect(wrapper.text()).toContain('欢迎进入我们的故事')
    expect(wrapper.text()).toContain('开始阅读')
  })
})
