import { Hono } from 'hono'
import { zValidator } from '@hono/zod-validator'
import { z } from 'zod'
import { Transaction } from '../models/transaction.model.js'
import { authMiddleware, requireRole } from '../middleware/auth.js'

const router = new Hono()
router.use('*', authMiddleware)

const txSchema = z.object({
  type: z.enum(['income', 'expense']),
  category: z.enum(['monthly_fee', 'match_fee', 'equipment', 'food', 'other']),
  amount: z.number().min(0),
  description: z.string().min(1),
  date: z.string(),
  playerId: z.string().optional(),
})

router.get('/', requireRole('admin', 'treasurer'), async (c) => {
  const { type, category } = c.req.query()
  const filter: Record<string, unknown> = {}
  if (type) filter.type = type
  if (category) filter.category = category
  const txs = await Transaction.find(filter)
    .populate('playerId', 'fullName nickname')
    .sort({ date: -1 })
  return c.json(txs)
})

router.get('/summary', requireRole('admin', 'treasurer'), async (c) => {
  const txs = await Transaction.find()
  let income = 0
  let expense = 0
  for (const t of txs) {
    if (t.type === 'income') income += t.amount
    else expense += t.amount
  }
  return c.json({ income, expense, balance: income - expense })
})

router.get('/monthly-chart', async (c) => {
  const txs = await Transaction.find().sort({ date: 1 })
  const map = new Map<string, { month: string; income: number; expense: number }>()

  for (const t of txs) {
    const d = new Date(t.date)
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
    if (!map.has(key)) map.set(key, { month: key, income: 0, expense: 0 })
    const entry = map.get(key)!
    if (t.type === 'income') entry.income += t.amount
    else entry.expense += t.amount
  }

  return c.json([...map.values()])
})

router.post('/', requireRole('admin', 'treasurer'), zValidator('json', txSchema), async (c) => {
  const body = c.req.valid('json')
  const tx = await Transaction.create({ ...body, date: new Date(body.date) })
  return c.json(tx, 201)
})

router.put('/:id', requireRole('admin', 'treasurer'), zValidator('json', txSchema.partial()), async (c) => {
  const body = c.req.valid('json')
  const tx = await Transaction.findByIdAndUpdate(
    c.req.param('id'),
    { ...body, ...(body.date ? { date: new Date(body.date) } : {}) },
    { new: true, runValidators: true }
  )
  if (!tx) return c.json({ error: 'Transaction not found' }, 404)
  return c.json(tx)
})

router.delete('/:id', requireRole('admin'), async (c) => {
  const tx = await Transaction.findByIdAndDelete(c.req.param('id'))
  if (!tx) return c.json({ error: 'Transaction not found' }, 404)
  return c.json({ message: 'Deleted' })
})

export default router
