import mongoose, { Document, Schema } from 'mongoose'
import type { UserRole } from '../types/index.js'

export interface IUser extends Document {
  name: string
  email: string
  passwordHash: string
  role: UserRole
  playerId?: mongoose.Types.ObjectId
}

const UserSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, trim: true, lowercase: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ['admin', 'treasurer', 'player'], default: 'player' },
    playerId: { type: Schema.Types.ObjectId, ref: 'Player' },
  },
  { timestamps: true }
)

export const User = mongoose.model<IUser>('User', UserSchema)
