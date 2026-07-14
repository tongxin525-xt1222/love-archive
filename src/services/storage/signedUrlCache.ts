import type { SignedUrlCacheEntry } from '@/types/media'
const cache=new Map<string,SignedUrlCacheEntry>()
export const signedUrlCache={get(path:string):string|null{const entry=cache.get(path);if(!entry||entry.expiresAt<=Date.now()){cache.delete(path);return null}return entry.url},set(path:string,url:string,expiresAt:number):void{cache.set(path,{url,expiresAt})},delete(path:string):void{cache.delete(path)},clear():void{cache.clear()},size():number{return cache.size}}
