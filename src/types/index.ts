export type Position = 'GK' | 'CB' | 'CM' | 'ST'
export type PlayerStatus = 'active' | 'injured' | 'inactive'

export type MatchType = 'friendly' | 'league'
export type MatchStatus = 'scheduled' | 'completed' | 'cancelled'
export type EventType = 'goal' | 'yellow' | 'red' | 'assist'
export type AttendanceStatus = 'confirmed' | 'absent' | 'pending'

export type TxType = 'income' | 'expense'
export type TxCategory = 'monthly_fee' | 'match_fee' | 'equipment' | 'food' | 'other'

export type UserRole = 'admin' | 'treasurer' | 'player'

export interface JwtPayload {
  userId: string
  role: UserRole
}

declare module 'hono' {
  interface ContextVariableMap {
    jwtPayload: JwtPayload
  }
}
