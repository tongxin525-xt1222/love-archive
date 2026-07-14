import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import DeleteConfirmDialog from './DeleteConfirmDialog.vue'

describe('DeleteConfirmDialog', () => {
  it('明确说明不可撤销并只在确认按钮触发删除', async () => {
    const wrapper = mount(DeleteConfirmDialog, { props: { busy: false }, global: { stubs: { Teleport: true } } })
    expect(document.body.style.overflow).toBe('hidden')
    expect(wrapper.text()).toContain('此操作无法撤销')
    const buttons = wrapper.findAll('button'); await buttons[1]?.trigger('click')
    expect(wrapper.emitted('confirm')).toHaveLength(1)
    wrapper.unmount()
    expect(document.body.style.overflow).toBe('')
  })
})
