import { createPinia, setActivePinia } from 'pinia'
import { mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import RecordEditor from './RecordEditor.vue'
import type { DayRecordFormInput } from '@/types/records'

vi.mock('@/api/supabase', () => ({ supabase: {} }))

const initial: DayRecordFormInput = { recordDate: '2026-05-25', title: '', content: '', weather: '', location: '', tagIds: [], newTagNames: [] }
const mountEditor = () => mount(RecordEditor, {
  props: { initialValue: initial, tags: [], busy: false, submitLabel: '保存记录', minDate: '2026-05-25' },
})

beforeEach(() => { localStorage.clear(); setActivePinia(createPinia()) })

describe('RecordEditor', () => {
  it('渲染移动端吸底保存区域和自然字段文案', () => {
    const wrapper = mountEditor()
    expect(wrapper.get('[data-testid="mobile-save-area"]').text()).toContain('保存记录')
    expect(wrapper.text()).toContain('给今天起个名字')
    expect(wrapper.text()).toContain('今天想说的话')
    expect(wrapper.text()).toContain('我们去了哪里')
    expect(wrapper.text()).toContain('照片和视频')
  })

  it('日期错误通过 aria-describedby 与字段关联', async () => {
    const wrapper = mountEditor()
    await wrapper.get('#record-date').setValue('')
    await wrapper.get('form').trigger('submit')
    expect(wrapper.get('#record-date').attributes('aria-describedby')).toBe('date-error')
    expect(wrapper.get('#record-date').attributes('aria-invalid')).toBe('true')
    expect(wrapper.get('#date-error').attributes('role')).toBe('alert')
  })

  it('修改字段后继续发出未保存状态', async () => {
    const wrapper = mountEditor()
    await wrapper.get('#record-title').setValue('一起看日落')
    expect(wrapper.emitted('dirty')?.at(-1)).toEqual([true])
  })
})
