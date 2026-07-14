import { supabase } from '@/api/supabase'
import { SIGNED_URL_CACHE_SECONDS, SIGNED_URL_TTL_SECONDS } from '@/config/media'
import { ServiceError, toServiceError } from '@/services/common/serviceError'
import { signedUrlCache } from './signedUrlCache'

const BUCKET='love-media'
export const uploadMediaFile=async(path:string,file:File,signal?:AbortSignal):Promise<void>=>{if(signal?.aborted)throw new DOMException('Aborted','AbortError');const {error}=await supabase.storage.from(BUCKET).upload(path,file,{contentType:file.type,cacheControl:'3600',upsert:false});if(error)throw toServiceError(error)}
export const deleteStorageFiles=async(paths:string[]):Promise<void>=>{if(paths.length===0)return;const {error}=await supabase.storage.from(BUCKET).remove(paths);if(error)throw toServiceError(error);paths.forEach(path=>signedUrlCache.delete(path))}
export const createSignedMediaUrl=async(path:string):Promise<string>=>{const cached=signedUrlCache.get(path);if(cached)return cached;const {data,error}=await supabase.storage.from(BUCKET).createSignedUrl(path,SIGNED_URL_TTL_SECONDS);if(error||!data?.signedUrl)throw new ServiceError('unknown','图片临时访问地址生成失败，请刷新页面。',error);signedUrlCache.set(path,data.signedUrl,Date.now()+SIGNED_URL_CACHE_SECONDS*1000);return data.signedUrl}
export const createSignedMediaUrls=async(paths:string[]):Promise<Map<string,string>>=>{const values=await Promise.allSettled(paths.map(async p=>[p,await createSignedMediaUrl(p)] as const));return new Map(values.filter((v):v is PromiseFulfilledResult<readonly[string,string]>=>v.status==='fulfilled').map(v=>v.value))}
export const clearSignedUrlCache=():void=>signedUrlCache.clear()
