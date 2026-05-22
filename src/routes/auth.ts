import { Hono } from 'hono'
import { zValidator } from '@hono/zod-validator'
import { z } from 'zod'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { User } from '../models/user.model.js'
import { authMiddleware } from '../middleware/auth.js'

const router = new Hono()

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
})

router.post('/login', zValidator('json', loginSchema), async (c) => {
  const { email, password } = c.req.valid('json')

  const user = await User.findOne({ email })
  if (!user) return c.json({ error: 'Invalid credentials' }, 401)

  const valid = await bcrypt.compare(password, user.passwordHash)
  if (!valid) return c.json({ error: 'Invalid credentials' }, 401)

  const secret = process.env.JWT_SECRET ?? ''
  const expiresIn = (process.env.JWT_EXPIRES_IN ?? '7d') as jwt.SignOptions['expiresIn']
  const token = jwt.sign({ userId: user._id.toString(), role: user.role }, secret, { expiresIn })

  return c.json({
    token,
    user: { id: user._id, name: user.name, email: user.email, role: user.role },
  })
})

router.post('/refresh', authMiddleware, async (c) => {
  const payload = c.get('jwtPayload')
  const user = await User.findById(payload.userId).select('-passwordHash')
  if (!user) return c.json({ error: 'User not found' }, 404)

  const secret = process.env.JWT_SECRET ?? ''
  const expiresIn = (process.env.JWT_EXPIRES_IN ?? '7d') as jwt.SignOptions['expiresIn']
  const token = jwt.sign({ userId: user._id.toString(), role: user.role }, secret, { expiresIn })

  return c.json({ token })
})

router.get('/me', authMiddleware, async (c) => {
  const payload = c.get('jwtPayload')
  const user = await User.findById(payload.userId).select('-passwordHash').populate('playerId')
  if (!user) return c.json({ error: 'User not found' }, 404)
  return c.json(user)
})

export default router
