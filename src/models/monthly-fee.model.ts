import mongoose, { Document, Schema } from 'mongoose'

export interface IMonthlyFee extends Document {
  playerId: mongoose.Types.ObjectId
  month: string
  paid: boolean
  paidAt?: Date
}

const MonthlyFeeSchema = new Schema<IMonthlyFee>({
  playerId: { type: Schema.Types.ObjectId, ref: 'Player', required: true },
  month: { type: String, required: true, match: /^\d{4}-\d{2}$/ },
  paid: { type: Boolean, default: false },
  paidAt: { type: Date },
})

MonthlyFeeSchema.index({ playerId: 1, month: 1 }, { unique: true })

export const MonthlyFee = mongoose.model<IMonthlyFee>('MonthlyFee', MonthlyFeeSchema)
