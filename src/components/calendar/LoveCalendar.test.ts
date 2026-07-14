import { mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import LoveCalendar from './LoveCalendar.vue'
import type { HomeMediaItem } from '@/types/media'
import type { CalendarCell, DayRecordSummary } from '@/types/records'

const cells: CalendarCell[] = [{ date: '2026-05-25', dayNumber: 25, isCurrentMonth: true, isToday: false, isRelationshipStart: true, isDay52: false }]
const record: DayRecordSummary = { id: 'r1', recordDate: '2026-05-25', relationshipDay: 0, title: '开始', content: '', weather: null, location: null, createdBy: 'u', createdAt: '', updatedAt: '', tags: [], imageCount: 0, videoCount: 0 }
const media: HomeMediaItem = { id: 'm1', recordId: 'r1', mediaType: 'image', storagePath: 'r1/a.jpg', fileName: 'a.jpg', mimeType: 'image/jpeg', fileSize: 10, width: 100, height: 100, duration: null, sortOrder: 0, uploadedBy: 'u', createdAt: '', signedUrl: 'https://example.test/a.jpg', urlError: false, recordDate: record.recordDate, relationshipDay: 0, recordTitle: record.title }

beforeEach(() => { vi.stubGlobal('matchMedia', vi.fn(() => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() }))) })

describe('LoveCalendar', () => {
  it('空月份不显示记录标记并可进入新增', async () => {
    const wrapper = mount(LoveCalendar, { props: { cells, records: [] }, global: { stubs: { RouterLink: true, Teleport: true } } })
    expect(wrapper.text()).not.toContain('已记录'); await wrapper.find('button').trigger('click')
    expect(wrapper.emitted('emptyDate')?.[0]).toEqual(['2026-05-25'])
  })
  it('标记已有记录并在点击时打开记录', async () => {
    const wrapper = mount(LoveCalendar, { props: { cells, records: [record] }, global: { stubs: { RouterLink: true, Teleport: true } } })
    expect(wrapper.text()).toContain('已记录'); await wrapper.find('button').trigger('click')
    expect(wrapper.emitted('openRecord')?.[0]).toEqual(['r1'])
  })
  it('触摸设备点击已有记录打开底部预览', async () => {
    vi.stubGlobal('matchMedia', vi.fn(() => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() })))
    const wrapper = mount(LoveCalendar, { props: { cells, records: [record] }, global: { stubs: { RouterLink: true, Teleport: true } } })
    await wrapper.find('button').trigger('click')
    expect(wrapper.find('[role="dialog"]').exists()).toBe(true)
    expect(wrapper.text()).toContain('图片 0 · 视频 0')
  })
  it('Hover 打开预览，移入卡片后保持，离开后延迟关闭', async () => {
    vi.useFakeTimers()
    const wrapper = mount(LoveCalendar, { props: { cells, records: [record] }, global: { stubs: { RouterLink: true, Teleport: true } } })
    const cell = wrapper.get('button')
    await cell.trigger('mouseenter')
    expect(wrapper.find('aside').exists()).toBe(true)
    await cell.trigger('mouseleave')
    await wrapper.get('aside').trigger('mouseenter')
    await vi.advanceTimersByTimeAsync(200)
    expect(wrapper.find('aside').exists()).toBe(true)
    await wrapper.get('aside').trigger('mouseleave')
    await vi.advanceTimersByTimeAsync(200)
    expect(wrapper.find('aside').exists()).toBe(false)
    wrapper.unmount(); vi.useRealTimers()
  })
  it('预览支持 ESC 关闭，日期支持键盘进入详情', async () => {
    const wrapper = mount(LoveCalendar, { props: { cells, records: [record] }, global: { stubs: { RouterLink: true, Teleport: true } } })
    const cell = wrapper.get('button')
    await cell.trigger('focus')
    await wrapper.get('aside').trigger('keydown', { key: 'Escape' })
    expect(wrapper.find('aside').exists()).toBe(false)
    await cell.trigger('keydown', { key: 'Enter' })
    expect(wrapper.emitted('openRecord')?.at(-1)).toEqual(['r1'])
  })
  it('缩略图失败不影响预览和日期操作', async () => {
    const wrapper = mount(LoveCalendar, { props: { cells, records: [{ ...record, imageCount: 1 }], media: [media] }, global: { stubs: { RouterLink: true, Teleport: true } } })
    await wrapper.get('button').trigger('mouseenter')
    await wrapper.get('aside img').trigger('error')
    expect(wrapper.get('aside').text()).toContain('照片暂不可用')
    await wrapper.get('button').trigger('keydown', { key: 'Enter' })
    expect(wrapper.emitted('openRecord')?.at(-1)).toEqual(['r1'])
  })
})
