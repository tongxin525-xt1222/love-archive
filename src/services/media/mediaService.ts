import { supabase } from '@/api/supabase'
import { appConfig } from '@/config/app'
import { toServiceError, ServiceError } from '@/services/common/serviceError'
import { buildStoragePath } from './mediaValidation'
import { createSignedMediaUrls, deleteStorageFiles, uploadMediaFile } from '@/services/storage/storageService'
import type { HomeMediaItem, MediaItem, MediaItemRow, MediaItemViewModel, MediaMetadata, MediaType, UploadFailure, UploadResult } from '@/types/media'
import { calculateRelationshipDay } from '@/utils/relationshipDay'

const map=(r:MediaItemRow):MediaItem=>({id:r.id,recordId:r.record_id,mediaType:r.media_type,storagePath:r.storage_path,fileName:r.file_name,mimeType:r.mime_type,fileSize:r.file_size,width:r.width,height:r.height,duration:r.duration,sortOrder:r.sort_order,uploadedBy:r.uploaded_by,createdAt:r.created_at})
export const getMediaItemsByRecordId=async(recordId:string):Promise<MediaItem[]>=>{const{data,error}=await supabase.from('media_items').select('*').eq('record_id',recordId).order('sort_order');if(error)throw toServiceError(error);return(data??[]).map(map)}
export const getMediaViewModels=async(recordId:string):Promise<MediaItemViewModel[]>=>{const items=await getMediaItemsByRecordId(recordId);const urls=await createSignedMediaUrls(items.map(i=>i.storagePath));return items.map(i=>({...i,signedUrl:urls.get(i.storagePath)??null,urlError:!urls.has(i.storagePath)}))}
export const getRecentHomeMedia = async (limit = 24): Promise<HomeMediaItem[]> => {
  const records = await supabase
    .from('day_records')
    .select('id, record_date, title')
    .order('record_date', { ascending: false })
    .limit(limit)
  if (records.error) throw toServiceError(records.error)
  if (!records.data?.length) return []

  const media = await supabase
    .from('media_items')
    .select('*')
    .in('record_id', records.data.map(record => record.id))
    .order('sort_order')
    .limit(limit)
  if (media.error) throw toServiceError(media.error)

  const items = (media.data ?? []).map(map)
  const byId = new Map(records.data.map(record => [record.id, record]))
  const urls = await createSignedMediaUrls(items.map(item => item.storagePath))
  return items.flatMap((item) => {
    const record = byId.get(item.recordId)
    if (!record) return []
    return [{
      ...item,
      signedUrl: urls.get(item.storagePath) ?? null,
      urlError: !urls.has(item.storagePath),
      recordDate: record.record_date,
      relationshipDay: calculateRelationshipDay(appConfig.relationshipStartDate, record.record_date),
      recordTitle: record.title,
    }]
  }).sort((left, right) => right.recordDate.localeCompare(left.recordDate) || left.sortOrder - right.sortOrder)
}
export const insertMediaItem=async(recordId:string,file:File,type:MediaType,path:string,metadata:MediaMetadata,sortOrder:number):Promise<MediaItem>=>{const{data,error}=await supabase.rpc('create_media_item',{p_record_id:recordId,p_media_type:type,p_storage_path:path,p_file_name:file.name,p_mime_type:file.type,p_file_size:file.size,p_width:metadata.width,p_height:metadata.height,p_duration:metadata.duration,p_sort_order:sortOrder});if(error)throw toServiceError(error);if(!data)throw new ServiceError('unknown','媒体信息保存失败。');return map(data)}
export const uploadAndCreateMediaItem=async(queueId:string,recordId:string,file:File,type:MediaType,metadata:MediaMetadata,sortOrder:number):Promise<UploadResult|UploadFailure>=>{const path=buildStoragePath(recordId,file.name);try{await uploadMediaFile(path,file);try{const mediaItem=await insertMediaItem(recordId,file,type,path,metadata,sortOrder);return{queueId,mediaItem}}catch{let compensationFailed=false;try{await deleteStorageFiles([path])}catch{compensationFailed=true}return{queueId,message:compensationFailed?'媒体信息保存失败，且清理上传文件失败，请联系管理员排查。':'媒体信息保存失败，已清理上传文件。',compensationFailed}}}catch{return{queueId,message:'上传失败，请检查网络后重试。',compensationFailed:false}}}
export const deleteMediaItemWithStorage=async(item:MediaItem):Promise<void>=>{await deleteStorageFiles([item.storagePath]);const{data,error}=await supabase.from('media_items').delete().eq('id',item.id).select('id').maybeSingle();if(error||!data)throw new ServiceError('unknown','文件已移除，但数据库同步失败，请刷新页面。',error)}
export const reorderMediaItems=async(recordId:string,ids:string[]):Promise<MediaItem[]>=>{const{data,error}=await supabase.rpc('reorder_media_items',{p_record_id:recordId,p_media_ids:ids});if(error)throw toServiceError(error);return(data??[]).map(map)}
export const deleteRecordWithMedia=async(recordId:string):Promise<void>=>{const items=await getMediaItemsByRecordId(recordId);await deleteStorageFiles(items.map(i=>i.storagePath));const{data,error}=await supabase.from('day_records').delete().eq('id',recordId).select('id').maybeSingle();if(error||!data)throw new ServiceError('unknown','媒体已移除，但记录删除失败，请刷新页面。',error)}
