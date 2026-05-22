import mongoose, { Document, Schema } from 'mongoose'
import type { TxType, TxCategory } from '../types/index.js'

export interface ITransaction extends Document {
  type: TxType
  category: TxCategory
  amount: number
  description: string
  date: Date
  playerId?: mongoose.Types.ObjectId
}

const TransactionSchema = new Schema<ITransaction>(
  {
    type: { type: String, enum: ['income', 'expense'], required: true },
    category: {
      type: String,
      enum: ['monthly_fee', 'match_fee', 'equipment', 'food', 'other'],
      required: true,
    },
    amount: { type: Number, required: true, min: 0 },
    description: { type: String, required: true, trim: true },
    date: { type: Date, required: true },
    playerId: { type: Schema.Types.ObjectId, ref: 'Player' },
  },
  { timestamps: true }
)

export const Transaction = mongoose.model<ITransaction>('Transaction', TransactionSchema)
