import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import MobileDayPreviewDrawer from './MobileDayPreviewDrawer.vue'
import type { DayRecordSummary } from '@/types/records'

const record: DayRecordSummary = { id: 'r1', recordDate: '2026-05-25', relationshipDay: 0, title: '开始', content: '故事开始的晚上', weather: null, location: null, createdBy: 'u', createdAt: '', updatedAt: '', tags: [], imageCount: 1, videoCount: 0 }
const options = {
  props: { record, mediaUrls: ['https://example.test/a.jpg'] },
  attachTo: document.body,
  global: { stubs: { Teleport: true, RouterLink: { template: '<a href="#"><slot /></a>' } } },
} as const

afterEach(() => { document.body.style.overflow = '' })

describe('MobileDayPreviewDrawer', () => {
  it('打开时锁定滚动，并支持 ESC 关闭和焦点恢复', async () => {
    const trigger = document.createElement('button'); document.body.append(trigger); trigger.focus()
    document.body.style.overflow = 'auto'
    const wrapper = mount(MobileDayPreviewDrawer, options)
    await wrapper.vm.$nextTick()
    expect(document.body.style.overflow).toBe('hidden')
    expect(wrapper.get('[role="dialog"]').text()).toContain('Day 0')
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    expect(wrapper.emitted('close')).toHaveLength(1)
    wrapper.unmount()
    expect(document.body.style.overflow).toBe('auto')
    expect(document.activeElement).toBe(trigger)
    trigger.remove()
  })

  it('点击遮罩和关闭按钮均可关闭', async () => {
    const wrapper = mount(MobileDayPreviewDrawer, options)
    await wrapper.get('.fixed').trigger('click')
    await wrapper.findAll('button').at(-1)?.trigger('click')
    expect(wrapper.emitted('close')).toHaveLength(2)
    wrapper.unmount()
  })

  it('焦点在最后一项按 Tab 时回到第一项', async () => {
    const wrapper = mount(MobileDayPreviewDrawer, options)
    const focusable = wrapper.findAll('a,button')
    const first = focusable[0]?.element as HTMLElement
    const last = focusable.at(-1)?.element as HTMLElement
    last.focus()
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true }))
    expect(document.activeElement).toBe(first)
    wrapper.unmount()
  })
})
