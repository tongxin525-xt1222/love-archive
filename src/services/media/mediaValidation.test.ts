import { describe,expect,it,vi } from 'vitest'
import { IMAGE_MAX_SIZE,TOTAL_MAX_SIZE,VIDEO_MAX_SIZE } from '@/config/media'
import { buildStoragePath,validateMediaFiles } from './mediaValidation'
const file=(name:string,type:string,size=10)=>{const value=new File([],name,{type,lastModified:1});Object.defineProperty(value,'size',{value:size});return value}
describe('media validation',()=>{
  it.each([['a.jpg','image/jpeg'],['a.png','image/png'],['a.webp','image/webp'],['a.mp4','video/mp4']])('accepts %s', (name,type)=>expect(validateMediaFiles([file(name,type)]).accepted).toHaveLength(1))
  it('rejects HEIC and mismatched MIME',()=>{expect(validateMediaFiles([file('a.heic','image/heic')]).errors[0]?.message).toContain('HEIC/HEIF');expect(validateMediaFiles([file('a.jpg','image/png')]).accepted).toHaveLength(0)})
  it('rejects empty and oversized files',()=>{expect(validateMediaFiles([file('a.jpg','image/jpeg',0)]).errors).toHaveLength(1);expect(validateMediaFiles([file('a.jpg','image/jpeg',IMAGE_MAX_SIZE+1)]).errors[0]?.message).toContain('15MB');expect(validateMediaFiles([file('a.mp4','video/mp4',VIDEO_MAX_SIZE+1)]).errors[0]?.message).toContain('200MB')})
  it('enforces count, duplicates and total',()=>{const same=file('a.jpg','image/jpeg');expect(validateMediaFiles([same],[same]).errors[0]?.message).toContain('同一文件');const existing=Array.from({length:30},(_,i)=>file(`${i}.jpg`,'image/jpeg'));expect(validateMediaFiles([file('x.jpg','image/jpeg')],existing).errors[0]?.message).toContain('30');expect(validateMediaFiles([file('x.mp4','video/mp4',10)],[file('big.mp4','video/mp4',TOTAL_MAX_SIZE)]).errors[0]?.message).toContain('500MB')})
  it('builds safe UUID paths without original name',()=>{vi.stubGlobal('crypto',{randomUUID:()=> '11111111-1111-4111-8111-111111111111'});const path=buildStoragePath('22222222-2222-4222-8222-222222222222','My Photo.JPG');expect(path).toBe('records/22222222-2222-4222-8222-222222222222/11111111-1111-4111-8111-111111111111.jpg');expect(path).not.toContain('My Photo')})
})
