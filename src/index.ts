import 'dotenv/config'
import { serve } from '@hono/node-server'
import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { connectDB } from './config/db.js'
import authRouter from './routes/auth.js'
import playersRouter from './routes/players.js'
import matchesRouter from './routes/matches.js'
import transactionsRouter from './routes/transactions.js'
import feesRouter from './routes/fees.js'
import teamRouter from './routes/team.js'
import usersRouter from './routes/users.js'

const app = new Hono()

const allowedOrigins = (process.env.CORS_ORIGIN ?? 'http://localhost:5173,http://localhost:8081,http://localhost:8080 ')
  .split(',')
  .map((o) => o.trim())

app.use(
  '*',
  cors({
    origin: (origin) => (allowedOrigins.includes(origin) ? origin : allowedOrigins[0]),
    allowHeaders: ['Authorization', 'Content-Type'],
    allowMethods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  })
)

app.route('/api/auth', authRouter)
app.route('/api/players', playersRouter)
app.route('/api/matches', matchesRouter)
app.route('/api/transactions', transactionsRouter)
app.route('/api/fees', feesRouter)
app.route('/api/team', teamRouter)
app.route('/api/users', usersRouter)

app.notFound((c) => c.json({ error: 'Not found' }, 404))

app.onError((err, c) => {
  console.error(err)
  return c.json({ error: 'Internal server error' }, 500)
})

const port = Number(process.env.PORT ?? 3001)

connectDB()
  .then(() => {
    serve({ fetch: app.fetch, port })
    console.log(`API running on http://localhost:${port}`)
  })
  .catch((err) => {
    console.error('DB connection failed:', err)
    process.exit(1)
  })

export default app
