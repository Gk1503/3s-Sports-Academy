import { z } from 'zod';
import { objectId, isoDate, optText, text, phone, email, time, imageRefInput, boolQuery, rupees, stringList, dateInput } from './common.js';
import { STUDENT_STATUSES, PLAYING_ROLES, BOWLING_STYLES } from '../models/StudentProfile.js';
import { SPECIALIZATIONS, DAYS } from '../models/CoachProfile.js';
import { BATCH_STATUSES } from '../models/Batch.js';
import { ATTENDANCE_STATUSES, PERF_CATEGORIES } from '../models/Training.js';
import { BILLING_CYCLES, PAYMENT_METHODS, FEE_STATUSES } from '../models/Fees.js';
import { MATCH_STATUSES } from '../models/Match.js';
import { ALL_ROLES } from '../utils/roles.js';
import { username } from './auth.validators.js';

const contact = z.object({ name: optText(120), phone: phone.optional().or(z.literal('')), relation: optText(40) }).partial();
const csv = z.enum(['json', 'csv']).optional();
const range = { from: isoDate.optional(), to: isoDate.optional() };

// ---------- Students ----------
export const studentSchema = z.object({
  firstName: text(60, 1),
  lastName: optText(60),
  dateOfBirth: isoDate.optional().nullable(),
  gender: z.enum(['male', 'female', 'other', 'undisclosed']).optional(),
  phone: phone.optional().or(z.literal('')),
  email: email.optional().or(z.literal('')),
  address: optText(300),
  guardian: contact.optional(),
  emergencyContact: contact.optional(),
  playingRole: z.enum(PLAYING_ROLES).optional().nullable(),
  battingStyle: z.enum(['right', 'left']).optional().nullable(),
  bowlingStyle: z.enum(BOWLING_STYLES).optional().nullable(),
  program: objectId.optional().nullable(),
  status: z.enum(STUDENT_STATUSES).optional(),
  enrollmentDate: isoDate.optional(),
  photo: imageRefInput.optional(),
  medicalNotes: optText(500),
  notes: optText(2000),
});
export const createStudentSchema = studentSchema.extend({
  batch: objectId.optional(),
  createLogin: z.object({ username }).optional(),
  enquiry: objectId.optional(),
});
export const studentListQuery = z.object({
  status: z.enum(STUDENT_STATUSES).optional(),
  program: objectId.optional(),
  batch: objectId.optional(),
  format: csv,
});
export const enrollSchema = z.object({ batch: objectId });
export const studentAccountSchema = z.object({ username });

// ---------- Coaches ----------
const availability = z.array(z.object({ day: z.enum(DAYS), start: time, end: time })).max(21);
export const coachCreateSchema = z.object({
  name: text(120, 2),
  email: email.optional(),
  username,
  role: z.enum(['coach', 'senior_coach']).default('coach'),
  phone: phone.optional().or(z.literal('')),
  specializations: z.array(z.enum(SPECIALIZATIONS)).max(7).optional(),
  supervisor: objectId.optional().nullable(),
  availability: availability.optional(),
  joinedOn: isoDate.optional(),
  employmentType: z.enum(['full_time', 'part_time', 'contract', 'volunteer']).optional(),
  notes: optText(2000),
  publicProfile: objectId.optional().nullable(),
});
export const coachUpdateSchema = coachCreateSchema.omit({ username: true, role: true }).partial().extend({ isActive: z.boolean().optional() });
export const coachListQuery = z.object({
  specialization: z.enum(SPECIALIZATIONS).optional(),
  isActive: boolQuery.optional(),
  role: z.enum(['coach', 'senior_coach']).optional(),
});

// ---------- Batches ----------
export const batchSchema = z.object({
  name: text(80, 2),
  program: objectId.optional().nullable(),
  coach: objectId.optional().nullable(),
  assistantCoaches: z.array(objectId).max(10).optional(),
  days: z.array(z.enum(DAYS)).max(7).optional(),
  startTime: time.optional(),
  endTime: time.optional(),
  location: optText(160),
  capacity: z.coerce.number().int().min(1).max(500).optional(),
  status: z.enum(BATCH_STATUSES).optional(),
  startDate: isoDate.optional().nullable(),
  endDate: isoDate.optional().nullable(),
  description: optText(1000),
});
const timeOrder = (b) => !b.startTime || !b.endTime || b.startTime < b.endTime;
export const batchCreateSchema = batchSchema.refine(timeOrder, { message: 'End time must be after start time', path: ['endTime'] });
export const batchUpdateSchema = batchSchema.partial().refine(timeOrder, { message: 'End time must be after start time', path: ['endTime'] });
export const batchListQuery = z.object({
  coach: objectId.optional(),
  program: objectId.optional(),
  status: z.enum(BATCH_STATUSES).optional(),
  day: z.enum(DAYS).optional(),
});
export const rosterSchema = z.object({ students: z.array(objectId).min(1).max(200) });
export const batchStudentParams = z.object({ id: objectId, studentId: objectId });

// ---------- Attendance ----------
export const attendanceSheetQuery = z.object({ batch: objectId, date: isoDate, session: objectId.optional() });
export const markAttendanceSchema = z.object({
  batch: objectId,
  date: isoDate,
  session: objectId.optional(),
  reason: optText(300),
  records: z
    .array(z.object({ student: objectId, status: z.enum(ATTENDANCE_STATUSES), note: optText(300) }))
    .min(1)
    .max(300),
});
export const attendanceListQuery = z.object({
  batch: objectId.optional(),
  student: objectId.optional(),
  status: z.enum(ATTENDANCE_STATUSES).optional(),
  ...range,
  format: csv,
});
export const attendanceSummaryQuery = z.object({ batch: objectId.optional(), student: objectId.optional(), ...range, format: csv });

// ---------- Fees ----------
export const feePlanSchema = z.object({
  name: text(80, 2),
  description: optText(500),
  program: objectId.optional().nullable(),
  amount: rupees,
  billingCycle: z.enum(BILLING_CYCLES).optional(),
  isActive: z.boolean().optional(),
});
export const assignFeesSchema = z
  .object({
    students: z.array(objectId).min(1).max(300),
    feePlan: objectId.optional(),
    title: optText(120),
    amount: rupees.optional(), // overrides plan amount
    discount: rupees.optional(),
    periodStart: isoDate.optional(),
    periodEnd: isoDate.optional(),
    dueDate: isoDate,
    notes: optText(500),
  })
  .refine((d) => d.feePlan || (d.title && d.amount !== undefined), { message: 'Choose a fee plan or provide a title and amount', path: ['feePlan'] });
export const updateAssignmentSchema = z.object({
  dueDate: isoDate.optional(),
  discount: rupees.optional(),
  notes: optText(500),
  title: optText(120),
});
export const cancelAssignmentSchema = z.object({ reason: text(300, 3) });
export const assignmentListQuery = z.object({
  student: objectId.optional(),
  status: z.enum(FEE_STATUSES).optional(),
  dueFrom: isoDate.optional(),
  dueTo: isoDate.optional(),
  format: csv,
});
export const paymentSchema = z.object({
  amount: rupees.refine((v) => v > 0, 'Amount must be greater than zero'),
  method: z.enum(PAYMENT_METHODS),
  reference: optText(80),
  paidAt: isoDate.optional(),
  note: optText(300),
  idempotencyKey: z.string().uuid().optional(),
});
export const refundSchema = z.object({ amount: rupees.refine((v) => v > 0), method: z.enum(PAYMENT_METHODS), note: text(300, 3) });
export const reverseSchema = z.object({ reason: text(300, 3) });
export const transactionListQuery = z.object({
  student: objectId.optional(),
  method: z.enum(PAYMENT_METHODS).optional(),
  type: z.enum(['payment', 'refund', 'reversal']).optional(),
  ...range,
  format: csv,
});

// ---------- Training & performance ----------
const focus = z.array(z.enum(['batting', 'bowling', 'fielding', 'fitness', 'match_simulation', 'mental'])).max(6);
export const sessionSchema = z.object({
  batch: objectId,
  date: isoDate,
  startTime: time.optional(),
  endTime: time.optional(),
  title: text(120, 2),
  focus: focus.optional(),
  objectives: stringList(15, 200).optional(),
  drills: z.array(z.object({ name: text(120, 1), durationMin: z.coerce.number().int().min(0).max(600).optional(), notes: optText(500) })).max(30).optional(),
  coachNotes: optText(3000),
  status: z.enum(['scheduled', 'completed', 'cancelled']).optional(),
  coach: objectId.optional().nullable(),
});
export const sessionListQuery = z.object({
  batch: objectId.optional(),
  coach: objectId.optional(),
  student: objectId.optional(),
  status: z.enum(['scheduled', 'completed', 'cancelled']).optional(),
  ...range,
});
export const metricSchema = z.object({
  key: z.string().regex(/^[a-z][a-zA-Z0-9_]{1,40}$/, 'Key: start with a letter; letters, numbers, underscore'),
  label: text(60, 1),
  category: z.enum(PERF_CATEGORIES),
  unit: optText(20),
  type: z.enum(['number', 'rating']).optional(),
  min: z.number().optional(),
  max: z.number().optional(),
  higherIsBetter: z.boolean().optional(),
  isActive: z.boolean().optional(),
  order: z.number().int().optional(),
});
export const performanceSchema = z.object({
  student: objectId,
  category: z.enum(PERF_CATEGORIES),
  date: isoDate,
  batch: objectId.optional().nullable(),
  session: objectId.optional().nullable(),
  match: objectId.optional().nullable(),
  metrics: z.array(z.object({ key: z.string().max(40), value: z.number().finite() })).max(30).default([]),
  observations: optText(2000),
});
export const performanceListQuery = z.object({
  student: objectId.optional(),
  batch: objectId.optional(),
  category: z.enum(PERF_CATEGORIES).optional(),
  recordedBy: objectId.optional(),
  ...range,
});
export const progressQuery = z.object({ student: objectId, category: z.enum(PERF_CATEGORIES).optional(), ...range });

// ---------- Matches ----------
export const matchSchema = z.object({
  title: text(140, 3),
  matchType: z.enum(['practice', 'friendly', 'league', 'tournament']).optional(),
  tournament: objectId.optional().nullable(),
  format: optText(40),
  date: dateInput,
  venue: optText(160),
  teamName: optText(80),
  opponent: optText(80),
  status: z.enum(MATCH_STATUSES).optional(),
  result: z
    .object({
      outcome: z.enum(['won', 'lost', 'draw', 'tie', 'no_result']).optional().nullable(),
      ourScore: optText(40),
      opponentScore: optText(40),
      summary: optText(1000),
    })
    .optional(),
  squad: z.array(z.object({ student: objectId, role: optText(40), isCaptain: z.boolean().optional() })).max(30).optional(),
  internalNotes: optText(3000),
  isPublished: z.boolean().optional(),
  resultPublished: z.boolean().optional(),
});
export const matchListQuery = z.object({
  status: z.enum(MATCH_STATUSES).optional(),
  tournament: objectId.optional(),
  student: objectId.optional(),
  when: z.enum(['upcoming', 'past']).optional(),
  ...range,
});

// ---------- Announcements & notifications ----------
export const announcementSchema = z.object({
  title: text(140, 3),
  body: text(5000, 3),
  audience: z.object({ roles: z.array(z.enum(ALL_ROLES)).max(4).default([]), batches: z.array(objectId).max(50).default([]) }).default({ roles: [], batches: [] }),
  isPublic: z.boolean().optional(),
  pinned: z.boolean().optional(),
  publishAt: dateInput.optional(),
  expiresAt: dateInput.optional().nullable(),
  notify: z.boolean().default(true),
});

// ---------- Reports ----------
export const reportQuery = z.object({ ...range, batch: objectId.optional(), program: objectId.optional(), format: csv });
