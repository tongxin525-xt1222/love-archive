export type AllowedUserRole = 'owner' | 'partner'

export interface AllowedUser {
  id: string
  email: string
  role: AllowedUserRole
  createdAt: string
}

export type AuthPhase = 'idle' | 'initializing' | 'anonymous' | 'verifying' | 'authorized'
