export type ServiceErrorCode =
  | 'unauthorized'
  | 'not_found'
  | 'duplicate_date'
  | 'conflict'
  | 'invalid_input'
  | 'network'
  | 'unknown'

export class ServiceError extends Error {
  readonly code: ServiceErrorCode
  readonly cause: unknown

  constructor(code: ServiceErrorCode, message: string, cause?: unknown) {
    super(message)
    this.name = 'ServiceError'
    this.code = code
    this.cause = cause
  }
}

interface SupabaseErrorLike {
  code?: string
  message?: string
}

export const toServiceError = (error: unknown): ServiceError => {
  if (error instanceof ServiceError) return error
  const value = error as SupabaseErrorLike
  if (value.code === '23505') return new ServiceError('duplicate_date', '这个日期已经有记录了。', error)
  if (value.code === '40001' || value.message === 'record_conflict') {
    return new ServiceError('conflict', '这条记录可能已经被另一位用户修改，请刷新后重试。', error)
  }
  if (value.code === 'P0002' || value.message === 'record_not_found') {
    return new ServiceError('not_found', '没有找到这条记录。', error)
  }
  if (value.code === '42501') return new ServiceError('unauthorized', '你没有执行此操作的权限。', error)
  if (value.code === '22008' || value.code === '22023') {
    return new ServiceError('invalid_input', '提交的日期或标签不符合要求。', error)
  }
  return new ServiceError('unknown', '请求失败，请稍后重试。', error)
}
