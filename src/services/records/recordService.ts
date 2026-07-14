import { supabase } from '@/api/supabase'
import { appConfig } from '@/config/app'
import { ServiceError, toServiceError } from '@/services/common/serviceError'
import { calculateRelationshipDay } from '@/utils/relationshipDay'
import type { Database } from '@/types/database'
import type {
  AdjacentRecord,
  AdjacentRecords,
  DayRecord,
  DayRecordCreatePayload,
  DayRecordDetail,
  DayRecordSummary,
  DayRecordUpdatePayload,
  Tag,
} from '@/types/records'

type RecordRow = Database['public']['Tables']['day_records']['Row']

const mapRecord = (row: RecordRow): DayRecord => ({
  id: row.id,
  recordDate: row.record_date,
  relationshipDay: calculateRelationshipDay(appConfig.relationshipStartDate, row.record_date),
  title: row.title,
  content: row.content,
  weather: row.weather,
  location: row.location,
  createdBy: row.created_by,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
})

const hydrateRecords = async (rows: RecordRow[], signal?: AbortSignal): Promise<DayRecordSummary[]> => {
  if (rows.length === 0) return []
  const ids = rows.map((row) => row.id)
  let tagLinksQuery = supabase.from('record_tags').select('record_id, tag_id, created_at').in('record_id', ids)
  let tagsQuery = supabase.from('tags').select('id, name, created_at').order('name')
  let mediaQuery = supabase.from('media_items').select('record_id, media_type').in('record_id', ids)
  if (signal) {
    tagLinksQuery = tagLinksQuery.abortSignal(signal)
    tagsQuery = tagsQuery.abortSignal(signal)
    mediaQuery = mediaQuery.abortSignal(signal)
  }
  const [linksResult, tagsResult, mediaResult] = await Promise.all([tagLinksQuery, tagsQuery, mediaQuery])
  const error = linksResult.error ?? tagsResult.error ?? mediaResult.error
  if (error) throw toServiceError(error)

  const tagsById = new Map<string, Tag>((tagsResult.data ?? []).map((tag) => [tag.id, {
    id: tag.id, name: tag.name, createdAt: tag.created_at,
  }]))
  const tagIdsByRecord = new Map<string, string[]>()
  for (const link of linksResult.data ?? []) {
    const values = tagIdsByRecord.get(link.record_id) ?? []
    values.push(link.tag_id)
    tagIdsByRecord.set(link.record_id, values)
  }
  const counts = new Map<string, { imageCount: number; videoCount: number }>()
  for (const media of mediaResult.data ?? []) {
    const value = counts.get(media.record_id) ?? { imageCount: 0, videoCount: 0 }
    if (media.media_type === 'image') value.imageCount += 1
    else value.videoCount += 1
    counts.set(media.record_id, value)
  }
  return rows.map((row) => {
    const count = counts.get(row.id) ?? { imageCount: 0, videoCount: 0 }
    return {
      ...mapRecord(row),
      tags: (tagIdsByRecord.get(row.id) ?? []).map((id) => tagsById.get(id)).filter((tag): tag is Tag => Boolean(tag)),
      ...count,
    }
  })
}

export const getRecentRecords = async (limit = 6): Promise<DayRecordSummary[]> => {
  const { data, error } = await supabase.from('day_records').select('*').order('record_date', { ascending: false }).limit(limit)
  if (error) throw toServiceError(error)
  return hydrateRecords(data ?? [])
}

export const getRecordsByDateRange = async (
  startDate: string,
  endDate: string,
  signal?: AbortSignal,
): Promise<DayRecordSummary[]> => {
  let query = supabase.from('day_records').select('*').gte('record_date', startDate).lte('record_date', endDate).order('record_date')
  if (signal) query = query.abortSignal(signal)
  const { data, error } = await query
  if (error) throw toServiceError(error)
  return hydrateRecords(data ?? [], signal)
}

export const getRecordById = async (id: string, signal?: AbortSignal): Promise<DayRecordDetail> => {
  let query = supabase.from('day_records').select('*').eq('id', id).maybeSingle()
  if (signal) query = query.abortSignal(signal)
  const { data, error } = await query
  if (error) throw toServiceError(error)
  if (!data) throw new ServiceError('not_found', '没有找到这条记录。')
  const [record] = await hydrateRecords([data], signal)
  if (!record) throw new ServiceError('not_found', '没有找到这条记录。')
  return record
}

export const getRecordByDate = async (date: string): Promise<DayRecordSummary | null> => {
  const { data, error } = await supabase.from('day_records').select('*').eq('record_date', date).maybeSingle()
  if (error) throw toServiceError(error)
  if (!data) return null
  return (await hydrateRecords([data]))[0] ?? null
}

const toAdjacent = (row: Pick<RecordRow, 'id' | 'record_date' | 'title'> | null): AdjacentRecord | null => row ? ({
  id: row.id,
  recordDate: row.record_date,
  relationshipDay: calculateRelationshipDay(appConfig.relationshipStartDate, row.record_date),
  title: row.title,
}) : null

export const getAdjacentRecords = async (recordDate: string): Promise<AdjacentRecords> => {
  const fields = 'id, record_date, title' as const
  const [previousResult, nextResult] = await Promise.all([
    supabase.from('day_records').select(fields).lt('record_date', recordDate).order('record_date', { ascending: false }).limit(1).maybeSingle(),
    supabase.from('day_records').select(fields).gt('record_date', recordDate).order('record_date', { ascending: true }).limit(1).maybeSingle(),
  ])
  const error = previousResult.error ?? nextResult.error
  if (error) throw toServiceError(error)
  return { previous: toAdjacent(previousResult.data), next: toAdjacent(nextResult.data) }
}

export const createRecord = async (payload: DayRecordCreatePayload): Promise<DayRecordDetail> => {
  const { data, error } = await supabase.rpc('create_day_record_with_tags', {
    p_record_date: payload.recordDate,
    p_title: payload.title.trim(),
    p_content: payload.content,
    p_weather: payload.weather.trim(),
    p_location: payload.location.trim(),
    p_tag_ids: payload.tagIds,
    p_new_tag_names: payload.newTagNames.map((name) => name.trim()),
  })
  if (error) throw toServiceError(error)
  if (!data) throw new ServiceError('unknown', '记录创建失败。')
  return getRecordById(data.id)
}

export const updateRecord = async (payload: DayRecordUpdatePayload): Promise<DayRecordDetail> => {
  const { data, error } = await supabase.rpc('update_day_record_with_tags', {
    p_record_id: payload.id,
    p_original_updated_at: payload.originalUpdatedAt,
    p_record_date: payload.recordDate,
    p_title: payload.title.trim(),
    p_content: payload.content,
    p_weather: payload.weather.trim(),
    p_location: payload.location.trim(),
    p_tag_ids: payload.tagIds,
    p_new_tag_names: payload.newTagNames.map((name) => name.trim()),
  })
  if (error) throw toServiceError(error)
  if (!data) throw new ServiceError('unknown', '记录更新失败。')
  return getRecordById(data.id)
}

export const deleteRecord = async (id: string): Promise<void> => {
  const { data, error } = await supabase.from('day_records').delete().eq('id', id).select('id').maybeSingle()
  if (error) throw toServiceError(error)
  if (!data) throw new ServiceError('not_found', '没有找到这条记录。')
}
