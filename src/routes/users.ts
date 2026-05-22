import { Hono } from 'hono'
import { zValidator } from '@hono/zod-validator'
import { z } from 'zod'
import bcrypt from 'bcryptjs'
import { User } from '../models/user.model.js'
import { authMiddleware, requireRole } from '../middleware/auth.js'

const router = new Hono()
router.use('*', authMiddleware, requireRole('admin'))

const createUserSchema = z.object({
  name: z.string().min(1),
  email: z.string().email(),
  password: z.string().min(6),
  role: z.enum(['admin', 'treasurer', 'player']).optional(),
  playerId: z.string().optional(),
})

const updateUserSchema = z.object({
  name: z.string().min(1).optional(),
  role: z.enum(['admin', 'treasurer', 'player']).optional(),
  playerId: z.string().nullable().optional(),
})

router.get('/', async (c) => {
  const users = await User.find().select('-passwordHash').populate('playerId', 'fullName nickname jersey')
  return c.json(users)
})

router.post('/', zValidator('json', createUserSchema), async (c) => {
  const { password, ...rest } = c.req.valid('json')
  const passwordHash = await bcrypt.hash(password, 10)
  const user = await User.create({ ...rest, passwordHash })
  const { passwordHash: _, ...safe } = user.toObject()
  return c.json(safe, 201)
})

router.put('/:id', zValidator('json', updateUserSchema), async (c) => {
  const body = c.req.valid('json')
  const user = await User.findByIdAndUpdate(c.req.param('id'), body, { new: true, runValidators: true })
    .select('-passwordHash')
  if (!user) return c.json({ error: 'User not found' }, 404)
  return c.json(user)
})

router.delete('/:id', async (c) => {
  const user = await User.findByIdAndDelete(c.req.param('id'))
  if (!user) return c.json({ error: 'User not found' }, 404)
  return c.json({ message: 'Deleted' })
})

router.put('/:id/password', zValidator('json', z.object({ password: z.string().min(6) })), async (c) => {
  const { password } = c.req.valid('json')
  const passwordHash = await bcrypt.hash(password, 10)
  const user = await User.findByIdAndUpdate(c.req.param('id'), { passwordHash }, { new: true }).select('-passwordHash')
  if (!user) return c.json({ error: 'User not found' }, 404)
  return c.json(user)
})

export default router
