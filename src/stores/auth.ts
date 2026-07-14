import type { Session, User } from '@supabase/supabase-js'
import { defineStore } from 'pinia'
import { supabase } from '@/api/supabase'
import {
  fetchAllowedUser,
  sendEmailOtp,
  signOutSession,
  verifyEmailOtp,
} from '@/services/auth/authService'
import { signedUrlCache } from '@/services/storage/signedUrlCache'
import type { AllowedUser, AuthPhase } from '@/types/auth'

interface AuthState {
  user: User | null
  allowedUser: AllowedUser | null
  phase: AuthPhase
  initialized: boolean
  busy: boolean
  error: string | null
  accessDenied: boolean
}

let initializePromise: Promise<void> | null = null
let listenerRegistered = false

const toFriendlyError = (error: unknown): string => {
  if (!(error instanceof Error)) return '操作失败，请稍后重试。'
  const message = error.message.toLowerCase()
  if (message.includes('rate limit')) return '发送次数过多，请稍后再试。'
  if (message.includes('invalid') && message.includes('token')) return '验证码错误或已过期。'
  if (message.includes('signups not allowed')) return '该邮箱未开通访问账号。'
  return error.message
}

export const useAuthStore = defineStore('auth', {
  state: (): AuthState => ({
    user: null,
    allowedUser: null,
    phase: 'idle',
    initialized: false,
    busy: false,
    error: null,
    accessDenied: false,
  }),
  getters: {
    isAuthorized: (state): boolean =>
      state.phase === 'authorized' && Boolean(state.user && state.allowedUser),
  },
  actions: {
    async initialize(): Promise<void> {
      if (this.initialized) return
      if (initializePromise) return initializePromise

      initializePromise = (async () => {
        this.phase = 'initializing'
        const { data, error } = await supabase.auth.getSession()
        if (error) {
          await this.clearSession(false)
          this.error = toFriendlyError(error)
        } else {
          await this.applySession(data.session)
        }

        if (!listenerRegistered) {
          listenerRegistered = true
          supabase.auth.onAuthStateChange((event, session) => {
            queueMicrotask(() => {
              void this.applySession(session, event === 'SIGNED_OUT' && this.accessDenied)
            })
          })
        }
        this.initialized = true
      })().finally(() => {
        initializePromise = null
      })

      return initializePromise
    },

    async applySession(session: Session | null, preserveAccessDenied = false): Promise<void> {
      if (!session) {
        await this.clearSession(preserveAccessDenied)
        return
      }

      this.phase = 'verifying'
      this.user = session.user
      try {
        const allowedUser = await fetchAllowedUser(session.user)
        if (!allowedUser) {
          this.accessDenied = true
          await signOutSession()
          await this.clearSession(true)
          return
        }
        this.allowedUser = allowedUser
        this.phase = 'authorized'
        this.accessDenied = false
        this.error = null
      } catch (error) {
        await this.clearSession(false)
        this.error = toFriendlyError(error)
      }
    },

    async sendOtp(email: string): Promise<boolean> {
      if (this.busy) return false
      this.busy = true
      this.error = null
      this.accessDenied = false
      try {
        await sendEmailOtp(email.trim().toLowerCase())
        return true
      } catch (error) {
        this.error = toFriendlyError(error)
        return false
      } finally {
        this.busy = false
      }
    },

    async verifyOtp(email: string, token: string): Promise<boolean> {
      if (this.busy) return false
      this.busy = true
      this.error = null
      try {
        const session = await verifyEmailOtp(email.trim().toLowerCase(), token.trim())
        await this.applySession(session)
        return this.isAuthorized
      } catch (error) {
        this.error = toFriendlyError(error)
        return false
      } finally {
        this.busy = false
      }
    },

    async signOut(): Promise<void> {
      if (this.busy) return
      this.busy = true
      this.error = null
      try {
        await signOutSession()
      } catch (error) {
        this.error = toFriendlyError(error)
      } finally {
        await this.clearSession(false)
        this.busy = false
      }
    },

    async clearSession(preserveAccessDenied: boolean): Promise<void> {
      const accessDenied = preserveAccessDenied ? this.accessDenied : false
      this.user = null
      this.allowedUser = null
      this.phase = 'anonymous'
      this.accessDenied = accessDenied
      signedUrlCache.clear()

      const [{ useRecordsStore }, { useUiStore }, { useMediaStore }] = await Promise.all([
        import('@/stores/records'),
        import('@/stores/ui'),
        import('@/stores/media'),
      ])
      useRecordsStore().clearPrivateData()
      useUiStore().clearPrivateData()
      useMediaStore().clearPrivateData()
    },
  },
})
