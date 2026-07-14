import { mount, type VueWrapper } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import ImageLightbox from './ImageLightbox.vue'

let wrapper: VueWrapper | undefined
const mountLightbox = (): VueWrapper => mount(ImageLightbox, {
  props: { images: [{ url: 'a', alt: 'A' }, { url: 'b', alt: 'B' }], index: 0 },
  attachTo: document.body,
  global: { stubs: { Teleport: true } },
})
const swipe = async (start: [number, number], end: [number, number]): Promise<void> => {
  const panel = wrapper!.get('section')
  await panel.trigger('touchstart', { touches: [{ clientX: start[0], clientY: start[1] }] })
  await panel.trigger('touchend', { changedTouches: [{ clientX: end[0], clientY: end[1] }] })
}

afterEach(() => { wrapper?.unmount(); wrapper = undefined; document.body.style.overflow = '' })

describe('ImageLightbox', () => {
  it('保留键盘切换和 ESC 关闭，并恢复滚动', () => {
    const trigger = document.createElement('button'); document.body.append(trigger); trigger.focus()
    document.body.style.overflow = 'auto'; wrapper = mountLightbox()
    expect(document.body.style.overflow).toBe('hidden')
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }))
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    expect(wrapper.emitted('change')?.[0]).toEqual([1])
    expect(wrapper.emitted('close')).toHaveLength(1)
    wrapper.unmount(); wrapper = undefined
    expect(document.body.style.overflow).toBe('auto')
    expect(document.activeElement).toBe(trigger)
    trigger.remove()
  })

  it('左滑下一张、右滑上一张', async () => {
    wrapper = mountLightbox()
    await swipe([180, 100], [70, 105])
    await swipe([60, 100], [170, 105])
    expect(wrapper.emitted('change')).toEqual([[1], [-1]])
  })

  it('小幅移动不切换', async () => {
    wrapper = mountLightbox()
    await swipe([100, 100], [65, 102])
    expect(wrapper.emitted('change')).toBeUndefined()
  })

  it('垂直手势不切换', async () => {
    wrapper = mountLightbox()
    await swipe([100, 60], [80, 180])
    expect(wrapper.emitted('change')).toBeUndefined()
  })

  it('点击空白遮罩关闭并限制焦点', async () => {
    wrapper = mountLightbox()
    const panel = wrapper.get('section')
    panel.element.focus()
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, bubbles: true, cancelable: true }))
    expect(document.activeElement).toBe(wrapper.findAll('button').at(-1)?.element)
    await panel.trigger('click')
    expect(wrapper.emitted('close')).toHaveLength(1)
  })
})
