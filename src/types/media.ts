export type MediaType = 'image' | 'video'
export type UploadStatus = 'queued' | 'validating' | 'uploading' | 'saving' | 'success' | 'error' | 'cancelled'
export interface MediaMetadata { width: number | null; height: number | null; duration: number | null }
export interface MediaItem { id:string; recordId:string; mediaType:MediaType; storagePath:string; fileName:string; mimeType:string; fileSize:number; width:number|null; height:number|null; duration:number|null; sortOrder:number; uploadedBy:string; createdAt:string }
export type MediaItemRow = import('./database').Database['public']['Tables']['media_items']['Row']
export interface MediaItemViewModel extends MediaItem { signedUrl:string|null; urlError:boolean }
export interface HomeMediaItem extends MediaItemViewModel { recordDate:string; relationshipDay:number; recordTitle:string }
export interface UploadQueueItem { id:string; file:File; previewUrl?:string; mediaType:MediaType; status:UploadStatus; error?:string; retryCount:number; storagePath?:string; mediaItemId?:string; metadata:MediaMetadata }
export interface UploadResult { queueId:string; mediaItem:MediaItem }
export interface UploadFailure { queueId:string; message:string; compensationFailed:boolean }
export interface UploadBatchResult { successes:UploadResult[]; failures:UploadFailure[] }
export interface SignedUrlCacheEntry { url:string; expiresAt:number }
export interface MediaValidationError { fileName:string; message:string }
export interface MediaValidationResult { accepted:Array<{file:File;mediaType:MediaType}>; errors:MediaValidationError[] }
