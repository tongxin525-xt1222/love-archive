import { mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import { describe, expect, it, vi } from 'vitest'
import NewRecordPage from './NewRecordPage.vue'

const mocks = vi.hoisted(() => ({
  records: { error: null, saving: false, availableTags: [], fetchTags: vi.fn(), createRecord: vi.fn() },
  media: { uploading: false, uploadQueue: [], validationErrors: [], overallProgress: 0, addFilesToQueue: vi.fn(), uploadQueueItems: vi.fn(), clearUploadQueue: vi.fn() },
}))
vi.mock('@/config/app', () => ({ appConfig: { relationshipStartDate: '2026-05-25', timezone: 'Asia/Shanghai' } }))
vi.mock('@/stores/records', () => ({ useRecordsStore: () => mocks.records }))
vi.mock('@/stores/media', () => ({ useMediaStore: () => mocks.media }))
vi.mock('@/services/records/recordService', () => ({ getRecordByDate: vi.fn() }))

describe('NewRecordPage unsaved guard', () => {
  it('修改表单后离开仍会显示未保存提示', async () => {
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: '/records/new', component: NewRecordPage },
        { path: '/home', component: { template: '<div />' } },
      ],
    })
    await router.push('/records/new'); await router.isReady()
    const wrapper = mount({ template: '<RouterView />' }, { global: { plugins: [router] } })
    await wrapper.get('#record-title').setValue('还没保存的故事')
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false)
    await router.push('/home')
    expect(confirm).toHaveBeenCalledWith('还有未保存或未完成上传的内容，确定离开吗？')
    expect(router.currentRoute.value.path).toBe('/records/new')
    confirm.mockReturnValue(true)
    await router.push('/home')
    expect(router.currentRoute.value.path).toBe('/home')
    wrapper.unmount(); confirm.mockRestore()
  })
})
