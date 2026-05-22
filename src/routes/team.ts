import { Hono } from 'hono'
import { zValidator } from '@hono/zod-validator'
import { z } from 'zod'
import { TeamSettings } from '../models/team-settings.model.js'
import { authMiddleware, requireRole } from '../middleware/auth.js'

const router = new Hono()
router.use('*', authMiddleware)

const teamSchema = z.object({
  name: z.string().min(1).optional(),
  homeGround: z.string().optional(),
  description: z.string().optional(),
  monthlyFeeAmount: z.number().min(0).optional(),
  logoUrl: z.string().url().optional(),
})

router.get('/', async (c) => {
  let settings = await TeamSettings.findOne()
  if (!settings) {
    settings = await TeamSettings.create({
      name: 'FootballHub VN',
      homeGround: '',
      description: '',
      monthlyFeeAmount: 300000,
    })
  }
  return c.json(settings)
})

router.put('/', requireRole('admin'), zValidator('json', teamSchema), async (c) => {
  const body = c.req.valid('json')
  let settings = await TeamSettings.findOne()
  if (!settings) {
    settings = await TeamSettings.create({ name: 'FootballHub VN', ...body })
  } else {
    Object.assign(settings, body)
    await settings.save()
  }
  return c.json(settings)
})

export default router
