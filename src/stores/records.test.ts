import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getMonthCalendarRange } from '@/utils/relationshipDay'
import type { DayRecordSummary } from '@/types/records'

const services = vi.hoisted(() => ({ getRecordsByDateRange: vi.fn(), getRecordById: vi.fn(), createRecord: vi.fn(), updateRecord: vi.fn(), deleteRecord: vi.fn() }))
vi.mock('@/services/records/recordService', () => services)
vi.mock('@/services/tags/tagService', () => ({ getTags: vi.fn(async () => []) }))
vi.mock('@/services/media/mediaService', () => ({ deleteRecordWithMedia: vi.fn(async () => undefined) }))
import { useRecordsStore } from './records'

const record = (id: string, date: string): DayRecordSummary => ({ id, recordDate: date, relationshipDay: 1, title: id, content: '', weather: null, location: null, createdBy: 'u', createdAt: '', updatedAt: '', tags: [], imageCount: 0, videoCount: 0 })

beforeEach(() => { setActivePinia(createPinia()); vi.clearAllMocks() })

describe('records store', () => {
  it('写入月份缓存并在清理时移除私人数据', async () => {
    services.getRecordsByDateRange.mockResolvedValue([record('a', '2026-05-25')])
    const store = useRecordsStore(); await store.fetchMonthRecords(getMonthCalendarRange(2026, 5))
    expect(store.currentMonthRecords).toHaveLength(1)
    store.clearPrivateData(); expect(store.currentMonthRecords).toHaveLength(0)
  })

  it('旧月份请求不会覆盖新请求', async () => {
    let resolveOld!: (value: DayRecordSummary[]) => void
    services.getRecordsByDateRange
      .mockReturnValueOnce(new Promise((resolve) => { resolveOld = resolve }))
      .mockResolvedValueOnce([record('new', '2026-06-01')])
    const store = useRecordsStore(); const old = store.fetchMonthRecords(getMonthCalendarRange(2026, 5)); await store.fetchMonthRecords(getMonthCalendarRange(2026, 6)); resolveOld([record('old', '2026-05-01')]); await old
    expect(store.recordsById.new).toBeDefined(); expect(store.recordsById.old).toBeUndefined()
  })

  it('新增、编辑和删除同步缓存', async () => {
    const first = record('a', '2026-05-25'); const edited = { ...first, title: 'edited' }
    services.createRecord.mockResolvedValue(first); services.updateRecord.mockResolvedValue(edited); services.deleteRecord.mockResolvedValue(undefined)
    const store = useRecordsStore(); await store.createRecord({ recordDate: first.recordDate, title: '', content: '', weather: '', location: '', tagIds: [], newTagNames: [] }); expect(store.recordsByDate[first.recordDate]).toBe('a')
    await store.updateRecord({ recordDate: first.recordDate, title: '', content: '', weather: '', location: '', tagIds: [], newTagNames: [], id: 'a', originalUpdatedAt: '' }); expect(store.recordsById.a?.title).toBe('edited')
    await store.deleteRecord('a'); expect(store.recordsById.a).toBeUndefined()
  })
})
