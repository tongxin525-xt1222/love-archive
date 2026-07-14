import { supabase } from '@/api/supabase'
import { toServiceError } from '@/services/common/serviceError'
import type { Tag } from '@/types/records'

export const getTags = async (signal?: AbortSignal): Promise<Tag[]> => {
  let query = supabase.from('tags').select('id, name, created_at').order('name')
  if (signal) query = query.abortSignal(signal)
  const { data, error } = await query
  if (error) throw toServiceError(error)
  return (data ?? []).map((row) => ({ id: row.id, name: row.name, createdAt: row.created_at }))
}
