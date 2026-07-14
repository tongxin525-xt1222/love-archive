import { createPinia, setActivePinia } from 'pinia'
import { mount, type VueWrapper } from '@vue/test-utils'
import { beforeEach, describe, expect, it } from 'vitest'
import AutoMediaCarousel from './AutoMediaCarousel.vue'
import { useUiStore } from '@/stores/ui'
import type { HomeMediaItem } from '@/types/media'

const item = (index: number, signedUrl: string | null = `https://example.test/${index}.jpg`): HomeMediaItem => ({
  id: `media-${index}`,
  recordId: `record-${index}`,
  mediaType: 'image',
  storagePath: `record-${index}/image.jpg`,
  fileName: 'image.jpg',
  mimeType: 'image/jpeg',
  fileSize: 1_024,
  width: 800,
  height: 600,
  duration: null,
  sortOrder: index,
  uploadedBy: 'user',
  createdAt: '2026-07-01T00:00:00Z',
  signedUrl,
  urlError: signedUrl === null,
  recordDate: `2026-07-${String(index + 1).padStart(2, '0')}`,
  relationshipDay: index + 1,
  recordTitle: `记录 ${index + 1}`,
})

const mountCarousel = (items: HomeMediaItem[]): VueWrapper => mount(AutoMediaCarousel, {
  props: { items, loading: false },
  global: { stubs: { RouterLink: { template: '<a><slot /></a>' } } },
})

beforeEach(() => {
  localStorage.clear()
  setActivePinia(createPinia())
})

describe('AutoMediaCarousel', () => {
  it('没有媒体时显示温柔空状态', () => {
    const wrapper = mountCarousel([])
    expect(wrapper.text()).toContain('我们的下一张照片，还在未来等着我们。')
  })

  it('三项以内保持静态且不复制', () => {
    const wrapper = mountCarousel([item(0), item(1), item(2)])
    expect(wrapper.findAll('.group')).toHaveLength(3)
    expect(wrapper.text()).not.toContain('悬停、聚焦或触摸即可暂停')
  })

  it('媒体足够时启用双行滚动，并在悬停时暂停', async () => {
    const wrapper = mountCarousel([item(0), item(1), item(2), item(3)])
    expect(wrapper.findAll('.group')).toHaveLength(8)
    await wrapper.get('section').trigger('mouseenter')
    expect(wrapper.findAll('.film-track').every(track => track.classes().includes('is-paused'))).toBe(true)
  })

  it('设置关闭后停止复制并保留手动浏览内容', async () => {
    const wrapper = mountCarousel([item(0), item(1), item(2), item(3)])
    useUiStore().setAutoMediaScroll(false)
    await wrapper.vm.$nextTick()
    expect(wrapper.findAll('.group')).toHaveLength(4)
    expect(wrapper.text()).toContain('已关闭自动滚动')
  })

  it('Signed URL 或图片请求失败时显示单项占位', async () => {
    const wrapper = mountCarousel([item(0), item(1, null)])
    await wrapper.get('img').trigger('error')
    expect(wrapper.findAll('img')).toHaveLength(0)
    expect(wrapper.findAll('div.grid.h-full.place-items-center.text-sm')).toHaveLength(2)
  })
})
