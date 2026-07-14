import { createPinia } from 'pinia'
import { mount, type VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import ImageLightbox from './ImageLightbox.vue'
import MediaGallery from './MediaGallery.vue'
import type { MediaItemViewModel } from '@/types/media'

const mediaItem = (id: string, mediaType: 'image' | 'video'): MediaItemViewModel => ({
  id,
  recordId: 'record-1',
  mediaType,
  storagePath: `records/record-1/${id}.${mediaType === 'image' ? 'jpg' : 'mp4'}`,
  fileName: `${id}.${mediaType === 'image' ? 'jpg' : 'mp4'}`,
  mimeType: mediaType === 'image' ? 'image/jpeg' : 'video/mp4',
  fileSize: 1_024,
  width: 800,
  height: 600,
  duration: mediaType === 'video' ? 10 : null,
  sortOrder: 0,
  uploadedBy: 'user-1',
  createdAt: '2026-07-15T00:00:00Z',
  signedUrl: `https://example.test/${id}`,
  urlError: false,
})

let wrapper: VueWrapper | undefined

beforeEach(() => {
  vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => undefined)
  vi.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(() => undefined)
})

afterEach(() => {
  wrapper?.unmount()
  wrapper = undefined
  document.body.style.overflow = ''
  vi.restoreAllMocks()
})

describe('MediaGallery', () => {
  it('同时渲染图片和视频，并允许图片打开预览', async () => {
    wrapper = mount(MediaGallery, {
      props: {
        items: [mediaItem('image-1', 'image'), mediaItem('video-1', 'video')],
        recordTitle: '今天的故事',
        recordDate: '2026-07-15',
      },
      attachTo: document.body,
      global: { plugins: [createPinia()], stubs: { Teleport: true } },
    })

    expect(wrapper.findAll('video')).toHaveLength(1)
    await wrapper.get('button[aria-label^="全屏查看"]').trigger('click')
    expect(wrapper.findComponent(ImageLightbox).exists()).toBe(true)
  })

  it('播放一个视频时暂停其他视频', async () => {
    wrapper = mount(MediaGallery, {
      props: {
        items: [mediaItem('video-1', 'video'), mediaItem('video-2', 'video')],
        recordTitle: '视频记录',
        recordDate: '2026-07-15',
      },
      global: { plugins: [createPinia()] },
    })

    const videos = wrapper.findAll('video')
    expect(videos).toHaveLength(2)
    await videos[0].trigger('play')
    expect(HTMLMediaElement.prototype.pause).toHaveBeenCalledTimes(1)
  })
})
