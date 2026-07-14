import { beforeEach,describe,expect,it,vi } from 'vitest'
import { signedUrlCache } from './signedUrlCache'
describe('signed URL cache',()=>{beforeEach(()=>signedUrlCache.clear());it('hits cache and expires early',()=>{vi.spyOn(Date,'now').mockReturnValue(100);signedUrlCache.set('p','signed',200);expect(signedUrlCache.get('p')).toBe('signed');vi.spyOn(Date,'now').mockReturnValue(201);expect(signedUrlCache.get('p')).toBeNull()});it('clears on logout hook',()=>{signedUrlCache.set('p','u',999);signedUrlCache.clear();expect(signedUrlCache.size()).toBe(0)})})
