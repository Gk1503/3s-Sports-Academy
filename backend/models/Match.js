import mongoose from 'mongoose';

const { Schema } = mongoose;

const tournamentSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    organizer: { type: String, trim: true, maxlength: 120 },
    startDate: { type: Date, required: true },
    endDate: Date,
    venue: { type: String, trim: true, maxlength: 160 },
    description: { type: String, trim: true, maxlength: 2000 },
    status: { type: String, enum: ['upcoming', 'ongoing', 'completed', 'cancelled'], default: 'upcoming' },
    result: { type: String, trim: true, maxlength: 300 },
    isPublished: { type: Boolean, default: false },
  },
  { timestamps: true },
);
tournamentSchema.index({ isPublished: 1, startDate: -1 });
export const Tournament = mongoose.model('Tournament', tournamentSchema);

export const MATCH_STATUSES = ['scheduled', 'completed', 'cancelled', 'abandoned'];

const matchSchema = new Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 140 },
    matchType: { type: String, enum: ['practice', 'friendly', 'league', 'tournament'], default: 'practice' },
    tournament: { type: Schema.Types.ObjectId, ref: 'Tournament' },
    format: { type: String, trim: true, maxlength: 40 },
    date: { type: Date, required: true },
    venue: { type: String, trim: true, maxlength: 160 },
    teamName: { type: String, trim: true, maxlength: 80 },
    opponent: { type: String, trim: true, maxlength: 80 },
    status: { type: String, enum: MATCH_STATUSES, default: 'scheduled' },
    result: {
      outcome: { type: String, enum: ['won', 'lost', 'draw', 'tie', 'no_result'] },
      ourScore: { type: String, trim: true, maxlength: 40 },
      opponentScore: { type: String, trim: true, maxlength: 40 },
      summary: { type: String, trim: true, maxlength: 1000 },
    },
    squad: [
      {
        _id: false,
        student: { type: Schema.Types.ObjectId, ref: 'StudentProfile', required: true },
        role: { type: String, trim: true, maxlength: 40 },
        isCaptain: Boolean,
      },
    ],
    internalNotes: { type: String, trim: true, maxlength: 3000 }, // never sent publicly
    isPublished: { type: Boolean, default: false },
    resultPublished: { type: Boolean, default: false },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true },
);
matchSchema.index({ isPublished: 1, date: -1 });
matchSchema.index({ 'squad.student': 1, date: -1 });
matchSchema.index({ tournament: 1 });
export const Match = mongoose.model('Match', matchSchema);
