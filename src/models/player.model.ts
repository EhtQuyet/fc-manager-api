import mongoose, { Document, Schema } from 'mongoose'
import type { Position, PlayerStatus } from '../types/index.js'

export interface IPlayer extends Document {
  fullName: string
  nickname: string
  jersey: number
  position: Position
  dob?: Date
  phone?: string
  status: PlayerStatus
  goals: number
  assists: number
  matches: number
  avatarUrl?: string
}

const PlayerSchema = new Schema<IPlayer>(
  {
    fullName: { type: String, required: true, trim: true },
    nickname: { type: String, required: true, trim: true },
    jersey: { type: Number, required: true, unique: true },
    position: { type: String, enum: ['GK', 'CB', 'CM', 'ST'], required: true },
    dob: { type: Date },
    phone: { type: String, trim: true },
    status: { type: String, enum: ['active', 'injured', 'inactive'], default: 'active' },
    goals: { type: Number, default: 0 },
    assists: { type: Number, default: 0 },
    matches: { type: Number, default: 0 },
    avatarUrl: { type: String },
  },
  { timestamps: true }
)

export const Player = mongoose.model<IPlayer>('Player', PlayerSchema)
