import 'dotenv/config'
import bcrypt from 'bcryptjs'
import { connectDB } from './config/db.js'
import { Player } from './models/player.model.js'
import { Match } from './models/match.model.js'
import { Transaction } from './models/transaction.model.js'
import { MonthlyFee } from './models/monthly-fee.model.js'
import { TeamSettings } from './models/team-settings.model.js'
import { User } from './models/user.model.js'

// ---- Mock data (mirror của footballhub-vn-admin/src/lib/mock-data.ts) ----

const VN_NAMES = [
  ['Nguyễn Văn Anh', 'Anh'],
  ['Trần Minh Quân', 'Quân'],
  ['Lê Hoàng Nam', 'Nam'],
  ['Phạm Đức Huy', 'Huy'],
  ['Hoàng Văn Tùng', 'Tùng'],
  ['Đỗ Quang Hải', 'Hải'],
  ['Vũ Mạnh Hùng', 'Hùng'],
  ['Bùi Tiến Dũng', 'Dũng'],
  ['Nguyễn Công Phượng', 'Phượng'],
  ['Lương Xuân Trường', 'Trường'],
  ['Nguyễn Văn Toàn', 'Toàn'],
  ['Phan Văn Đức', 'Đức'],
  ['Nguyễn Tiến Linh', 'Linh'],
  ['Đoàn Văn Hậu', 'Hậu'],
  ['Nguyễn Quang Hải', 'Q. Hải'],
  ['Trần Đình Trọng', 'Trọng'],
] as const

const POSITIONS = ['GK', 'CB', 'CB', 'CB', 'CM', 'CM', 'CM', 'CM', 'ST', 'ST', 'ST', 'CB', 'CM', 'ST', 'CM', 'GK'] as const
const STATUSES = ['active', 'active', 'active', 'active', 'active', 'active', 'injured', 'active', 'active', 'active', 'active', 'active', 'inactive', 'active', 'active', 'active'] as const

const dayOffset = (n: number) => {
  const d = new Date()
  d.setDate(d.getDate() + n)
  d.setHours(19, 30, 0, 0)
  return d
}

// ---- Seed ----

async function seed() {
  await connectDB()

  console.log('Clearing collections...')
  await Promise.all([
    Player.deleteMany({}),
    Match.deleteMany({}),
    Transaction.deleteMany({}),
    MonthlyFee.deleteMany({}),
    TeamSettings.deleteMany({}),
    User.deleteMany({}),
  ])

  // Players
  console.log('Seeding players...')
  const players = await Player.insertMany(
    VN_NAMES.map(([fullName, nickname], i) => ({
      fullName,
      nickname,
      jersey: i + 1,
      position: POSITIONS[i],
      dob: new Date(`199${(i % 9) + 1}-0${(i % 9) + 1}-1${i % 9}`),
      phone: `09${String(10000000 + i * 13579).slice(0, 8)}`,
      status: STATUSES[i],
      goals: Math.max(0, Math.round(20 - i * 1.1 + (i % 3) * 2)),
      assists: Math.max(0, Math.round(12 - i * 0.6)),
      matches: 10 + (i % 8),
    }))
  )

  // Matches
  console.log('Seeding matches...')
  const matches = await Match.insertMany([
    { opponent: 'FC Sài Gòn Trẻ', date: dayOffset(-21), venue: 'Sân Mỹ Đình 3', type: 'league', status: 'completed', estimatedCost: 1500000, ourScore: 3, theirScore: 1 },
    { opponent: 'FC Hà Nội Phố', date: dayOffset(-14), venue: 'Sân Bách Khoa', type: 'friendly', status: 'completed', estimatedCost: 1200000, ourScore: 2, theirScore: 2 },
    { opponent: 'FC Thủ Đô', date: dayOffset(-7), venue: 'Sân Cầu Giấy', type: 'league', status: 'completed', estimatedCost: 1500000, ourScore: 4, theirScore: 2 },
    { opponent: 'FC Hoàng Mai', date: dayOffset(-3), venue: 'Sân Mỹ Đình 3', type: 'league', status: 'completed', estimatedCost: 1500000, ourScore: 1, theirScore: 2 },
    { opponent: 'FC Đông Anh', date: dayOffset(4), venue: 'Sân Mỹ Đình 3', type: 'league', status: 'scheduled', estimatedCost: 1500000 },
    { opponent: 'FC Tây Hồ', date: dayOffset(11), venue: 'Sân Tây Hồ', type: 'friendly', status: 'scheduled', estimatedCost: 1300000 },
    { opponent: 'FC Long Biên', date: dayOffset(18), venue: 'Sân Long Biên', type: 'league', status: 'scheduled', estimatedCost: 1500000 },
  ])

  // Transactions
  console.log('Seeding transactions...')
  await Transaction.insertMany([
    { type: 'income', category: 'monthly_fee', amount: 300000, description: 'Phí tháng 5 - Anh', date: dayOffset(-25), playerId: players[0]._id },
    { type: 'income', category: 'monthly_fee', amount: 300000, description: 'Phí tháng 5 - Quân', date: dayOffset(-25), playerId: players[1]._id },
    { type: 'income', category: 'monthly_fee', amount: 300000, description: 'Phí tháng 5 - Nam', date: dayOffset(-25), playerId: players[2]._id },
    { type: 'expense', category: 'match_fee', amount: 1500000, description: 'Thuê sân Mỹ Đình', date: dayOffset(-21) },
    { type: 'expense', category: 'equipment', amount: 2400000, description: 'Mua áo đấu mới', date: dayOffset(-18) },
    { type: 'expense', category: 'match_fee', amount: 1200000, description: 'Thuê sân Bách Khoa', date: dayOffset(-14) },
    { type: 'expense', category: 'food', amount: 850000, description: 'Liên hoan sau trận', date: dayOffset(-14) },
    { type: 'income', category: 'monthly_fee', amount: 300000, description: 'Phí tháng 5 - Huy', date: dayOffset(-12), playerId: players[3]._id },
    { type: 'expense', category: 'match_fee', amount: 1500000, description: 'Thuê sân Cầu Giấy', date: dayOffset(-7) },
    { type: 'income', category: 'other', amount: 2000000, description: 'Tài trợ từ anh Long', date: dayOffset(-6) },
    { type: 'expense', category: 'match_fee', amount: 1500000, description: 'Thuê sân trận FC Hoàng Mai', date: dayOffset(-3) },
    { type: 'expense', category: 'food', amount: 600000, description: 'Nước uống', date: dayOffset(-2) },
  ])

  // Monthly fees
  console.log('Seeding monthly fees...')
  const months = ['2026-01', '2026-02', '2026-03', '2026-04', '2026-05']
  const feeRecords = players.flatMap((p, i) =>
    months.map((month, mi) => ({
      playerId: p._id,
      month,
      paid: (i + mi) % 4 !== 0,
      paidAt: (i + mi) % 4 !== 0 ? new Date() : undefined,
    }))
  )
  await MonthlyFee.insertMany(feeRecords)

  // Team settings
  console.log('Seeding team settings...')
  await TeamSettings.create({
    name: 'FootballHub VN',
    homeGround: 'Sân Mỹ Đình 3, Hà Nội',
    description: 'Đội bóng đá phong trào 7 người, thành lập 2020.',
    monthlyFeeAmount: 300000,
  })

  // Admin user
  console.log('Seeding users...')
  const passwordHash = await bcrypt.hash('Admin@123', 10)
  await User.create({
    name: 'Admin',
    email: 'admin@fhvn.vn',
    passwordHash,
    role: 'admin',
  })

  console.log('\n✅ Seed complete!')
  console.log(`   ${players.length} players`)
  console.log(`   ${matches.length} matches`)
  console.log(`   ${feeRecords.length} monthly fee records`)
  console.log('   Admin: admin@fhvn.vn / Admin@123')

  process.exit(0)
}

seed().catch((err) => {
  console.error('Seed failed:', err)
  process.exit(1)
})
