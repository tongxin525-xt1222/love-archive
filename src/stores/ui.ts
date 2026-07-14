import { defineStore } from 'pinia'

const keys = {
  hasSeenIntro: 'love-archive-has-seen-intro',
  introEnabled: 'love-archive-intro-enabled',
  autoScroll: 'love-archive-auto-scroll',
  reduceMotion: 'love-archive-reduce-motion',
  mediaComfort: 'love-archive-media-comfort',
} as const
const read = (key: string, fallback: boolean): boolean => {
  try {
    const value = localStorage.getItem(key)
    return value === null ? fallback : value === 'true'
  } catch {
    return fallback
  }
}
const write = (key: string, value: boolean): void => {
  try {
    localStorage.setItem(key, String(value))
  } catch {
    // 偏好写入失败不应阻止私人档案的正常使用。
  }
}
let motionListenerReady = false

export const useUiStore = defineStore('ui', {
  state: () => ({
    hasSeenIntro: read(keys.hasSeenIntro, false),
    introEnabled: read(keys.introEnabled, true),
    introPlaying: false,
    autoMediaScrollEnabled: read(keys.autoScroll, true),
    reduceMotionEnabled: read(keys.reduceMotion, false),
    systemReduceMotion: false,
    mediaComfortMode: read(keys.mediaComfort, false),
    mobileNavOpen: false,
    activeModal: null as string | null,
    activeDrawer: null as string | null,
  }),
  getters: {
    effectiveReduceMotion: (state): boolean => state.systemReduceMotion || state.reduceMotionEnabled,
    playIntroNextVisit: (state): boolean => state.introEnabled && !state.hasSeenIntro,
  },
  actions: {
    initializePreferences(): void {
      const query = window.matchMedia('(prefers-reduced-motion: reduce)')
      this.systemReduceMotion = query.matches
      this.syncMotionPreference()
      if (!motionListenerReady) {
        motionListenerReady = true
        query.addEventListener('change', (event) => { this.systemReduceMotion = event.matches; this.syncMotionPreference() })
      }
    },
    syncMotionPreference(): void {
      document.documentElement.classList.toggle('reduce-motion', this.effectiveReduceMotion)
    },
    playIntro(force = false): void {
      if (force || (this.introEnabled && !this.hasSeenIntro)) this.introPlaying = true
    },
    finishIntro(): void {
      this.introPlaying = false
      this.hasSeenIntro = true
      write(keys.hasSeenIntro, true)
    },
    replayIntro(): void { this.introPlaying = true },
    resetIntroForNextVisit(): void { this.hasSeenIntro = false; write(keys.hasSeenIntro, false) },
    setIntroEnabled(value: boolean): void { this.introEnabled = value; write(keys.introEnabled, value) },
    setIntroNextVisit(value: boolean): void {
      this.setIntroEnabled(value)
      if (value) this.resetIntroForNextVisit()
    },
    setAutoMediaScroll(value: boolean): void { this.autoMediaScrollEnabled = value; write(keys.autoScroll, value) },
    setReduceMotion(value: boolean): void { this.reduceMotionEnabled = value; write(keys.reduceMotion, value); this.syncMotionPreference() },
    setMediaComfortMode(value: boolean): void { this.mediaComfortMode = value; write(keys.mediaComfort, value) },
    setMobileNav(value: boolean): void { this.mobileNavOpen = value },
    clearPrivateData(): void { this.mobileNavOpen = false; this.activeModal = null; this.activeDrawer = null; this.introPlaying = false },
  },
})
