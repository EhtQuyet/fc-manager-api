import { Hono } from 'hono'
import { zValidator } from '@hono/zod-validator'
import { z } from 'zod'
import { MonthlyFee } from '../models/monthly-fee.model.js'
import { Player } from '../models/player.model.js'
import { authMiddleware, requireRole } from '../middleware/auth.js'

const router = new Hono()
router.use('*', authMiddleware, requireRole('admin', 'treasurer'))

router.get('/', async (c) => {
  const players = await Player.find().select('fullName nickname jersey').sort({ jersey: 1 })
  const fees = await MonthlyFee.find()

  const feeMap = new Map<string, Map<string, IFeeEntry>>()
  for (const f of fees) {
    const pid = f.playerId.toString()
    if (!feeMap.has(pid)) feeMap.set(pid, new Map())
    feeMap.get(pid)!.set(f.month, { paid: f.paid, paidAt: f.paidAt })
  }

  return c.json(players.map((p) => ({
    player: { id: p._id, fullName: p.fullName, nickname: p.nickname, jersey: p.jersey },
    fees: Object.fromEntries(feeMap.get(p._id.toString()) ?? new Map()),
  })))
})

router.get('/:month', async (c) => {
  const { month } = c.req.param()
  const fees = await MonthlyFee.find({ month }).populate('playerId', 'fullName nickname jersey')
  return c.json(fees)
})

router.put(
  '/:playerId/:month',
  zValidator('json', z.object({ paid: z.boolean() })),
  async (c) => {
    const { playerId, month } = c.req.param()
    const { paid } = c.req.valid('json')

    const fee = await MonthlyFee.findOneAndUpdate(
      { playerId, month },
      { paid, paidAt: paid ? new Date() : undefined },
      { upsert: true, new: true }
    )
    return c.json(fee)
  }
)

interface IFeeEntry {
  paid: boolean
  paidAt?: Date
}

export default router
