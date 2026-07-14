import { IMAGE_MAX_SIZE, MAX_FILE_COUNT, MAX_VIDEO_COUNT, SUPPORTED_IMAGE_EXTENSIONS, SUPPORTED_VIDEO_EXTENSIONS, SUPPORTED_VIDEO_MIME_TYPES, TOTAL_MAX_SIZE, VIDEO_MAX_SIZE } from '@/config/media'
import type { MediaType, MediaValidationResult } from '@/types/media'

const extension = (name:string):string => name.split('.').pop()?.toLowerCase() ?? ''
export const validateMediaFiles = (files:File[], existing:File[]=[]):MediaValidationResult => {
  const accepted:MediaValidationResult['accepted']=[]; const errors:MediaValidationResult['errors']=[]
  const fingerprints=new Set(existing.map(f=>`${f.name}:${f.size}:${f.lastModified}`)); let total=existing.reduce((n,f)=>n+f.size,0); let videos=existing.filter(f=>SUPPORTED_VIDEO_MIME_TYPES.includes(f.type as never)).length
  for(const file of files){ const ext=extension(file.name); const prefix=`${file.name}：`; const image=(['jpg','jpeg'].includes(ext)&&file.type==='image/jpeg')||(ext==='png'&&file.type==='image/png')||(ext==='webp'&&file.type==='image/webp'); const video=(ext==='mp4'&&file.type==='video/mp4')||(ext==='mov'&&file.type==='video/quicktime')||(ext==='webm'&&file.type==='video/webm'); const key=`${file.name}:${file.size}:${file.lastModified}`
    let message=''; if(['heic','heif'].includes(ext)) message='当前暂不支持 HEIC/HEIF，请先在手机相册中转换或导出为 JPG。'; else if(!image&&!video) message='文件扩展名与 MIME 类型不受支持或不匹配。'; else if(file.size===0) message='文件为空。'; else if(image&&file.size>IMAGE_MAX_SIZE) message='图片不能超过 15MB。'; else if(video&&file.size>VIDEO_MAX_SIZE) message='视频不能超过 200MB。'; else if(fingerprints.has(key)) message='同一文件已在队列中。'; else if(existing.length+accepted.length>=MAX_FILE_COUNT) message='单次最多选择 30 个媒体文件。'; else if(video&&videos>=MAX_VIDEO_COUNT) message='单次最多选择 10 个视频。'; else if(total+file.size>TOTAL_MAX_SIZE) message='本次选择文件总大小超过 500MB。'
    if(message){errors.push({fileName:file.name,message:prefix+message});continue} const mediaType:MediaType=image?'image':'video'; accepted.push({file,mediaType}); fingerprints.add(key); total+=file.size; if(video)videos++
  } return {accepted,errors}
}
export const buildStoragePath=(recordId:string,fileName:string):string=>{ if(!/^[0-9a-f-]{36}$/i.test(recordId))throw new Error('记录 ID 无效。'); const ext=extension(fileName); if(![...SUPPORTED_IMAGE_EXTENSIONS,...SUPPORTED_VIDEO_EXTENSIONS].includes(ext as never))throw new Error('文件扩展名不支持。'); return `records/${recordId.toLowerCase()}/${crypto.randomUUID()}.${ext}` }
