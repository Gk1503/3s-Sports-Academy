import mongoose from 'mongoose';

const { Schema } = mongoose;

export const SPECIALIZATIONS = ['batting', 'bowling', 'fielding', 'wicket_keeping', 'fitness', 'mental_conditioning', 'general'];
export const DAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];

// Private coach record (employment/account). Public website profile lives in CoachPublicProfile.
const coachSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    phone: { type: String, trim: true, maxlength: 20 },
    specializations: [{ type: String, enum: SPECIALIZATIONS }],
    supervisor: { type: Schema.Types.ObjectId, ref: 'User' }, // senior coach overseeing this coach
    availability: [
      {
        _id: false,
        day: { type: String, enum: DAYS, required: true },
        start: { type: String, match: /^\d{2}:\d{2}$/, required: true },
        end: { type: String, match: /^\d{2}:\d{2}$/, required: true },
      },
    ],
    joinedOn: Date,
    employmentType: { type: String, enum: ['full_time', 'part_time', 'contract', 'volunteer'], default: 'full_time' },
    notes: { type: String, trim: true, maxlength: 2000 },
    publicProfile: { type: Schema.Types.ObjectId, ref: 'CoachPublicProfile' },
  },
  { timestamps: true },
);

coachSchema.index({ user: 1 }, { unique: true });
coachSchema.index({ supervisor: 1 });

export const CoachProfile = mongoose.model('CoachProfile', coachSchema);
