import { Hono } from 'hono'
import { zValidator } from '@hono/zod-validator'
import { z } from 'zod'
import mongoose from 'mongoose'
import { Match, type IMatchEvent } from '../models/match.model.js'
import { Player } from '../models/player.model.js'
import { authMiddleware, requireRole } from '../middleware/auth.js'

const router = new Hono()
router.use('*', authMiddleware)

const matchSchema = z.object({
  opponent: z.string().min(1),
  date: z.string(),
  venue: z.string().min(1),
  type: z.enum(['friendly', 'league']),
  status: z.enum(['scheduled', 'completed', 'cancelled']).optional(),
  estimatedCost: z.number().min(0).optional(),
  ourScore: z.number().int().min(0).optional(),
  theirScore: z.number().int().min(0).optional(),
})

const eventSchema = z.object({
  minute: z.number().int().min(0).max(120),
  type: z.enum(['goal', 'yellow', 'red', 'assist']),
  playerId: z.string(),
})

const scoreSchema = z.object({
  ourScore: z.number().int().min(0),
  theirScore: z.number().int().min(0),
})

router.get('/', async (c) => {
  const { status, type } = c.req.query()
  const filter: Record<string, unknown> = {}
  if (status) filter.status = status
  if (type) filter.type = type
  const matches = await Match.find(filter).sort({ date: -1 })
  return c.json(matches)
})

router.get('/:id', async (c) => {
  const match = await Match.findById(c.req.param('id'))
    .populate('lineupIds', 'fullName nickname jersey position')
    .populate('events.playerId', 'fullName nickname jersey')
  if (!match) return c.json({ error: 'Match not found' }, 404)
  return c.json(match)
})

router.post('/', requireRole('admin'), zValidator('json', matchSchema), async (c) => {
  const body = c.req.valid('json')
  const match = await Match.create({ ...body, date: new Date(body.date) })
  return c.json(match, 201)
})

router.put('/:id', requireRole('admin'), zValidator('json', matchSchema.partial()), async (c) => {
  const body = c.req.valid('json')
  const match = await Match.findByIdAndUpdate(
    c.req.param('id'),
    { ...body, ...(body.date ? { date: new Date(body.date) } : {}) },
    { new: true, runValidators: true }
  )
  if (!match) return c.json({ error: 'Match not found' }, 404)
  return c.json(match)
})

router.delete('/:id', requireRole('admin'), async (c) => {
  const match = await Match.findByIdAndDelete(c.req.param('id'))
  if (!match) return c.json({ error: 'Match not found' }, 404)
  return c.json({ message: 'Deleted' })
})

router.post('/:id/events', requireRole('admin'), zValidator('json', eventSchema), async (c) => {
  const match = await Match.findById(c.req.param('id'))
  if (!match) return c.json({ error: 'Match not found' }, 404)

  const body = c.req.valid('json')
  match.events.push(body as never)

  if (body.type === 'goal') {
    await Player.findByIdAndUpdate(body.playerId, { $inc: { goals: 1 } })
  } else if (body.type === 'assist') {
    await Player.findByIdAndUpdate(body.playerId, { $inc: { assists: 1 } })
  }

  await match.save()
  return c.json(match.events.at(-1), 201)
})

router.delete('/:id/events/:eventId', requireRole('admin'), async (c) => {
  const match = await Match.findById(c.req.param('id'))
  if (!match) return c.json({ error: 'Match not found' }, 404)

  const eventId = c.req.param('eventId') ?? ''
  const event = (match.events as mongoose.Types.DocumentArray<mongoose.Document & IMatchEvent>).id(eventId)
  if (!event) return c.json({ error: 'Event not found' }, 404)

  if (event.type === 'goal') {
    await Player.findByIdAndUpdate(event.playerId, { $inc: { goals: -1 } })
  } else if (event.type === 'assist') {
    await Player.findByIdAndUpdate(event.playerId, { $inc: { assists: -1 } })
  }

  event.deleteOne()
  await match.save()
  return c.json({ message: 'Deleted' })
})

router.put('/:id/lineup', requireRole('admin'), zValidator('json', z.object({ lineupIds: z.array(z.string()) })), async (c) => {
  const { lineupIds } = c.req.valid('json')
  const match = await Match.findByIdAndUpdate(c.req.param('id'), { lineupIds }, { new: true })
  if (!match) return c.json({ error: 'Match not found' }, 404)
  return c.json(match)
})

router.put('/:id/attendance', requireRole('admin', 'treasurer'), async (c) => {
  const body = await c.req.json<Record<string, string>>()
  const match = await Match.findById(c.req.param('id'))
  if (!match) return c.json({ error: 'Match not found' }, 404)
  for (const [playerId, status] of Object.entries(body)) {
    match.attendance.set(playerId, status)
  }
  await match.save()
  return c.json(Object.fromEntries(match.attendance))
})

router.put('/:id/score', requireRole('admin'), zValidator('json', scoreSchema), async (c) => {
  const body = c.req.valid('json')
  const match = await Match.findByIdAndUpdate(
    c.req.param('id'),
    { ourScore: body.ourScore, theirScore: body.theirScore, status: 'completed' },
    { new: true }
  )
  if (!match) return c.json({ error: 'Match not found' }, 404)
  return c.json(match)
})

export default router
