import mongoose, { Document, Schema } from 'mongoose'
import type { MatchType, MatchStatus, EventType } from '../types/index.js'

export interface IMatchEvent {
  _id: mongoose.Types.ObjectId
  minute: number
  type: EventType
  playerId: mongoose.Types.ObjectId
}

export interface IMatch extends Document {
  opponent: string
  date: Date
  venue: string
  type: MatchType
  status: MatchStatus
  estimatedCost: number
  ourScore?: number
  theirScore?: number
  events: IMatchEvent[]
  lineupIds: mongoose.Types.ObjectId[]
  attendance: Map<string, string>
}

const MatchEventSchema = new Schema<IMatchEvent>({
  minute: { type: Number, required: true },
  type: { type: String, enum: ['goal', 'yellow', 'red', 'assist'], required: true },
  playerId: { type: Schema.Types.ObjectId, ref: 'Player', required: true },
})

const MatchSchema = new Schema<IMatch>(
  {
    opponent: { type: String, required: true, trim: true },
    date: { type: Date, required: true },
    venue: { type: String, required: true, trim: true },
    type: { type: String, enum: ['friendly', 'league'], required: true },
    status: { type: String, enum: ['scheduled', 'completed', 'cancelled'], default: 'scheduled' },
    estimatedCost: { type: Number, default: 0 },
    ourScore: { type: Number },
    theirScore: { type: Number },
    events: { type: [MatchEventSchema], default: [] },
    lineupIds: [{ type: Schema.Types.ObjectId, ref: 'Player' }],
    attendance: { type: Map, of: String, default: {} },
  },
  { timestamps: true }
)

export const Match = mongoose.model<IMatch>('Match', MatchSchema)
