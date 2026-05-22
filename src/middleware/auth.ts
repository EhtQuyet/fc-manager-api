import type { Context, Next } from 'hono'
import jwt from 'jsonwebtoken'
import type { JwtPayload, UserRole } from '../types/index.js'

export async function authMiddleware(c: Context, next: Next): Promise<void> {
  const header = c.req.header('Authorization')
  if (!header?.startsWith('Bearer ')) {
    c.res = c.json({ error: 'Unauthorized' }, 401) as Response
    return
  }

  const token = header.slice(7)
  try {
    const secret = process.env.JWT_SECRET ?? ''
    const payload = jwt.verify(token, secret) as JwtPayload
    c.set('jwtPayload', payload)
    await next()
  } catch {
    c.res = c.json({ error: 'Unauthorized' }, 401) as Response
  }
}

export function requireRole(...roles: UserRole[]) {
  return async (c: Context, next: Next): Promise<void> => {
    const payload = c.get('jwtPayload')
    if (!payload || !roles.includes(payload.role)) {
      c.res = c.json({ error: 'Insufficient permissions' }, 403) as Response
      return
    }
    await next()
  }
}
