import { beforeEach, describe, expect, it, vi } from 'vitest'

const mockSupabase = vi.hoisted(() => ({ from: vi.fn(), rpc: vi.fn() }))
vi.mock('@/api/supabase', () => ({ supabase: mockSupabase }))

import { createRecord, deleteRecord, getRecordById, getRecordsByDateRange, updateRecord } from './recordService'

const row = {
  id: 'record-1', record_date: '2026-05-25', relationship_day: 1, title: '开始', content: '你好',
  weather: null, location: null, created_by: 'user-1', created_at: '2026-05-25T00:00:00Z', updated_at: '2026-05-25T00:00:00Z',
}

const query = (result: object): Record<string, unknown> => {
  const value: Record<string, unknown> = { ...result }
  for (const method of ['select', 'gte', 'lte', 'order', 'in', 'eq', 'lt', 'gt', 'limit', 'delete', 'abortSignal']) value[method] = vi.fn(() => value)
  value.maybeSingle = vi.fn(async () => result)
  return value
}

const payload = { recordDate: '2026-05-25', title: '开始', content: '你好', weather: '', location: '', tagIds: [], newTagNames: [] }

beforeEach(() => { vi.clearAllMocks() })

describe('recordService', () => {
  const mockDetailQueries = (): void => {
    mockSupabase.from.mockImplementation((table: string) => {
      if (table === 'day_records') return query({ data: row, error: null })
      return query({ data: [], error: null })
    })
  }

  it('查询日期范围并组合标签和媒体数量', async () => {
    mockSupabase.from.mockImplementation((table: string) => {
      if (table === 'day_records') return query({ data: [row], error: null })
      if (table === 'record_tags') return query({ data: [{ record_id: 'record-1', tag_id: 'tag-1', created_at: '' }], error: null })
      if (table === 'tags') return query({ data: [{ id: 'tag-1', name: '纪念日', created_at: '' }], error: null })
      return query({ data: [{ record_id: 'record-1', media_type: 'image' }], error: null })
    })
    const records = await getRecordsByDateRange('2026-05-01', '2026-05-31')
    expect(records[0]?.tags[0]?.name).toBe('纪念日')
    expect(records[0]?.imageCount).toBe(1)
  })

  it('按日期修正数据库中的旧 Day 数并查询单条详情', async () => {
    mockDetailQueries()
    await expect(getRecordById('record-1')).resolves.toMatchObject({ id: 'record-1', relationshipDay: 0 })
  })

  it('通过 RPC 创建记录成功', async () => {
    mockSupabase.rpc.mockResolvedValue({ data: row, error: null })
    mockDetailQueries()
    await expect(createRecord(payload)).resolves.toMatchObject({ id: 'record-1', title: '开始' })
  })

  it('把重复日期转换为用户安全错误', async () => {
    mockSupabase.rpc.mockResolvedValue({ data: null, error: { code: '23505', message: 'unique violation internal' } })
    await expect(createRecord(payload)).rejects.toMatchObject({ code: 'duplicate_date', message: '这个日期已经有记录了。' })
  })

  it('把乐观锁失败转换为冲突错误', async () => {
    mockSupabase.rpc.mockResolvedValue({ data: null, error: { code: '40001', message: 'record_conflict' } })
    await expect(updateRecord({ ...payload, id: 'record-1', originalUpdatedAt: row.updated_at })).rejects.toMatchObject({ code: 'conflict' })
  })

  it('删除成功', async () => {
    mockSupabase.from.mockReturnValue(query({ data: { id: 'record-1' }, error: null }))
    await expect(deleteRecord('record-1')).resolves.toBeUndefined()
  })
})
