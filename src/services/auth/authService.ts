import type { Session, User } from '@supabase/supabase-js'
import { supabase } from '@/api/supabase'
import type { AllowedUser } from '@/types/auth'

export const sendEmailOtp = async (email: string): Promise<void> => {
  const emailRedirectTo = new URL(import.meta.env.BASE_URL, window.location.origin).toString()
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: {
      shouldCreateUser: false,
      emailRedirectTo,
    },
  })
  if (error) throw error
}

export const verifyEmailOtp = async (email: string, token: string): Promise<Session> => {
  const { data, error } = await supabase.auth.verifyOtp({ email, token, type: 'email' })
  if (error) throw error
  if (!data.session) throw new Error('验证码已失效，请重新获取。')
  return data.session
}

export const fetchAllowedUser = async (user: User): Promise<AllowedUser | null> => {
  if (!user.email) return null

  const { data, error } = await supabase
    .from('allowed_users')
    .select('id, email, role, created_at')
    .eq('email', user.email.toLowerCase())
    .maybeSingle()

  if (error) throw error
  if (!data) return null

  return {
    id: data.id,
    email: data.email,
    role: data.role,
    createdAt: data.created_at,
  }
}

export const signOutSession = async (): Promise<void> => {
  const { error } = await supabase.auth.signOut()
  if (error) throw error
}
