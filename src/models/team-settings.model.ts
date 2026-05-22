import mongoose, { Document, Schema } from 'mongoose'

export interface ITeamSettings extends Document {
  name: string
  homeGround: string
  description: string
  monthlyFeeAmount: number
  logoUrl?: string
}

const TeamSettingsSchema = new Schema<ITeamSettings>({
  name: { type: String, required: true, trim: true },
  homeGround: { type: String, trim: true, default: '' },
  description: { type: String, trim: true, default: '' },
  monthlyFeeAmount: { type: Number, default: 300000 },
  logoUrl: { type: String },
})

export const TeamSettings = mongoose.model<ITeamSettings>('TeamSettings', TeamSettingsSchema)
