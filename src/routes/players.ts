import { Hono } from 'hono'
import { zValidator } from '@hono/zod-validator'
import { z } from 'zod'
import { Player } from '../models/player.model.js'
import { Match } from '../models/match.model.js'
import { authMiddleware, requireRole } from '../middleware/auth.js'

const router = new Hono()
router.use('*', authMiddleware)

const playerSchema = z.object({
  fullName: z.string().min(1),
  nickname: z.string().min(1),
  jersey: z.number().int().min(1).max(99),
  position: z.enum(['GK', 'CB', 'CM', 'ST']),
  dob: z.string().optional(),
  phone: z.string().optional(),
  status: z.enum(['active', 'injured', 'inactive']).optional(),
  avatarUrl: z.string().url().optional(),
})

router.get('/', async (c) => {
  const { position, status, q } = c.req.query()
  const filter: Record<string, unknown> = {}
  if (position) filter.position = position
  if (status) filter.status = status
  if (q) filter.$or = [
    { fullName: { $regex: q, $options: 'i' } },
    { nickname: { $regex: q, $options: 'i' } },
  ]
  const players = await Player.find(filter).sort({ jersey: 1 })
  return c.json(players)
})

router.get('/:id', async (c) => {
  const player = await Player.findById(c.req.param('id'))
  if (!player) return c.json({ error: 'Player not found' }, 404)
  return c.json(player)
})

router.post('/', requireRole('admin'), zValidator('json', playerSchema), async (c) => {
  const body = c.req.valid('json')
  const player = await Player.create({ ...body, dob: body.dob ? new Date(body.dob) : undefined })
  return c.json(player, 201)
})

router.put('/:id', requireRole('admin'), zValidator('json', playerSchema.partial()), async (c) => {
  const body = c.req.valid('json')
  const player = await Player.findByIdAndUpdate(
    c.req.param('id'),
    { ...body, dob: body.dob ? new Date(body.dob) : undefined },
    { new: true, runValidators: true }
  )
  if (!player) return c.json({ error: 'Player not found' }, 404)
  return c.json(player)
})

router.delete('/:id', requireRole('admin'), async (c) => {
  const player = await Player.findByIdAndDelete(c.req.param('id'))
  if (!player) return c.json({ error: 'Player not found' }, 404)
  return c.json({ message: 'Deleted' })
})

router.get('/:id/matches', async (c) => {
  const playerId = c.req.param('id')
  const matches = await Match.find({
    $or: [{ lineupIds: playerId }, { 'events.playerId': playerId }],
  }).sort({ date: -1 })
  return c.json(matches)
})

export default router
