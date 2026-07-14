import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useUiStore } from './ui'

beforeEach(() => {
  localStorage.clear()
  document.documentElement.classList.remove('reduce-motion')
  setActivePinia(createPinia())
})

describe('ui store', () => {
  it('未看过时播放、看过后跳过，并允许立即重播', () => {
    const ui = useUiStore()
    ui.playIntro()
    expect(ui.introPlaying).toBe(true)
    ui.finishIntro()
    ui.playIntro()
    expect(ui.introPlaying).toBe(false)
    ui.replayIntro()
    expect(ui.introPlaying).toBe(true)
  })

  it('下次播放开关会重置观看状态', () => {
    const ui = useUiStore()
    ui.finishIntro()
    expect(ui.playIntroNextVisit).toBe(false)
    ui.setIntroNextVisit(true)
    expect(ui.playIntroNextVisit).toBe(true)
    expect(localStorage.getItem('love-archive-has-seen-intro')).toBe('false')
  })

  it('只持久化界面布尔偏好，不写入私人内容', () => {
    const ui = useUiStore()
    ui.setAutoMediaScroll(false)
    ui.setReduceMotion(true)
    ui.setMediaComfortMode(true)
    const keys = Array.from({ length: localStorage.length }, (_, index) => localStorage.key(index))
    expect(keys).toEqual(expect.arrayContaining([
      'love-archive-auto-scroll',
      'love-archive-reduce-motion',
      'love-archive-media-comfort',
    ]))
    expect(JSON.stringify(localStorage)).not.toContain('record')
    expect(JSON.stringify(localStorage)).not.toContain('signedUrl')
  })

  it('系统减少动效始终优先于用户设置', () => {
    vi.stubGlobal('matchMedia', vi.fn(() => ({
      matches: true,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })))
    const ui = useUiStore()
    ui.initializePreferences()
    ui.setReduceMotion(false)
    expect(ui.effectiveReduceMotion).toBe(true)
    expect(document.documentElement.classList.contains('reduce-motion')).toBe(true)
  })
})
