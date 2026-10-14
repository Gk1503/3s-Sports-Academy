/**
 * DEMO DATA — for local development and UI testing only. Every record is clearly labelled "Demo".
 * Never run in production (seed.js refuses when NODE_ENV=production).
 */
import {
  User, StudentProfile, CoachProfile, Program, Batch, BatchEnrollment, Attendance, FeePlan, FeeAssignment, PaymentTransaction,
  TrainingSession, PerformanceRecord, Match, Announcement, nextSequence,
} from '../models/index.js';
import { createAccount } from '../controllers/users.controller.js';
import { recalculateAssignment } from '../services/fee.service.js';
import { todayUTC, addDays, WEEKDAYS } from '../utils/dates.js';

const DEMO_PASSWORD = 'DemoPass123';
let seed = 42;
const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const pick = (arr) => arr[Math.floor(rand() * arr.length)];

async function demoUser(username, name, role) {
  const existing = await User.findOne({ username });
  if (existing) return existing;
  return (await createAccount({ name, username, role, password: DEMO_PASSWORD })).user;
}

export async function seedDemo() {
  if (await Batch.exists({ name: /^Demo / })) {
    console.log('  Demo data already present — skipping.');
    return;
  }
  console.log('Seeding DEMO academy data…');
  const admin = await demoUser('demo.admin', 'Demo Admin', 'admin');
  const senior = await demoUser('demo.senior', 'Demo Senior Coach', 'senior_coach');
  const coach = await demoUser('demo.coach', 'Demo Coach', 'coach');
  await CoachProfile.updateOne({ user: senior._id }, { $setOnInsert: { user: senior._id, specializations: ['batting', 'general'] } }, { upsert: true });
  await CoachProfile.updateOne({ user: coach._id }, { $setOnInsert: { user: coach._id, specializations: ['bowling', 'fielding'], supervisor: senior._id } }, { upsert: true });

  const programs = await Program.find().sort({ order: 1 }).lean();
  const batches = await Batch.insertMany([
    { name: 'Demo Beginner Morning', program: programs[0]?._id, coach: coach._id, days: ['mon', 'wed', 'fri'], startTime: '07:00', endTime: '08:30', location: 'Academy ground', capacity: 15 },
    { name: 'Demo Intermediate Evening', program: programs[1]?._id, coach: senior._id, assistantCoaches: [coach._id], days: ['tue', 'thu', 'sat'], startTime: '17:00', endTime: '19:00', location: 'Nets', capacity: 15 },
    { name: 'Demo Advanced Weekend', program: programs[3]?._id, coach: senior._id, days: ['sat', 'sun'], startTime: '07:00', endTime: '10:00', location: 'Academy ground', capacity: 12 },
  ]);

  const roles = ['batsman', 'bowler', 'all_rounder', 'wicket_keeper'];
  const students = [];
  for (let i = 1; i <= 24; i++) {
    const seq = await nextSequence('student');
    const enrolled = addDays(todayUTC(), -Math.floor(rand() * 330) - 20);
    students.push(
      await StudentProfile.create({
        studentCode: `3S-${String(seq).padStart(4, '0')}`,
        firstName: 'Demo',
        lastName: `Student ${String(i).padStart(2, '0')}`,
        dateOfBirth: addDays(todayUTC(), -365 * (9 + (i % 9))),
        gender: i % 4 === 0 ? 'female' : 'male',
        guardian: { name: `Demo Guardian ${i}`, phone: `+91 90000 ${String(10000 + i).slice(-5)}`, relation: 'Parent' },
        playingRole: pick(roles),
        battingStyle: i % 5 === 0 ? 'left' : 'right',
        program: programs[i % programs.length]?._id,
        enrollmentDate: enrolled,
        status: i === 24 ? 'inactive' : 'active',
      }),
    );
  }
  // Athlete login for the first demo student.
  const athlete = await demoUser('demo.athlete', 'Demo Student 01', 'athlete');
  await StudentProfile.updateOne({ _id: students[0]._id }, { user: athlete._id });

  const enrollments = [];
  students.slice(0, 23).forEach((s, i) => enrollments.push({ student: s._id, batch: batches[i % 3]._id, startDate: addDays(todayUTC(), -60), assignedBy: admin._id }));
  await BatchEnrollment.insertMany(enrollments);

  // Attendance for the last 30 days on scheduled weekdays.
  const att = [];
  for (let d = 30; d >= 1; d--) {
    const day = addDays(todayUTC(), -d);
    const wd = WEEKDAYS[day.getUTCDay()];
    for (const b of batches) {
      if (!b.days.includes(wd)) continue;
      for (const e of enrollments.filter((x) => String(x.batch) === String(b._id))) {
        const r = rand();
        att.push({ batch: b._id, student: e.student, date: day, sessionKey: 'regular', status: r < 0.78 ? 'present' : r < 0.86 ? 'late' : r < 0.95 ? 'absent' : 'excused', markedBy: b.coach });
      }
    }
  }
  await Attendance.insertMany(att);

  const plan = await FeePlan.create({ name: 'Demo Monthly Coaching', amount: 250000, billingCycle: 'monthly', description: 'Demo fee plan (₹2,500/month)' });
  for (const [mi, offset] of [-45, -15, 15].entries()) {
    const periodStart = addDays(todayUTC(), offset - 10);
    for (const s of students.slice(0, 23)) {
      const a = await FeeAssignment.create({ student: s._id, feePlan: plan._id, title: `Demo Monthly Coaching #${mi + 1}`, amountDue: plan.amount, periodStart, dueDate: addDays(todayUTC(), offset), createdBy: admin._id });
      const r = rand();
      if (offset < 0 && r < 0.85) {
        const amount = r < 0.7 ? plan.amount : 100000;
        const seq = await nextSequence('receipt');
        await PaymentTransaction.create({ assignment: a._id, student: s._id, amount, method: pick(['cash', 'upi', 'bank_transfer']), paidAt: addDays(todayUTC(), offset - 2), receiptNumber: `3S-R${new Date().getUTCFullYear()}-${String(seq).padStart(5, '0')}`, recordedBy: admin._id });
      }
      await recalculateAssignment(a._id);
    }
  }

  const sessions = [];
  for (let d = -14; d <= 7; d += 3) {
    for (const b of batches.slice(0, 2)) {
      sessions.push({
        batch: b._id, date: addDays(todayUTC(), d), startTime: b.startTime, endTime: b.endTime, title: d < 0 ? 'Demo: Front-foot drives & catching' : 'Demo: Match simulation',
        focus: ['batting', 'fielding'], objectives: ['Demo objective'], drills: [{ name: 'Demo drill', durationMin: 20 }],
        coachNotes: 'Demo coach notes (private to staff).', status: d < 0 ? 'completed' : 'scheduled', coach: b.coach, createdBy: b.coach,
      });
    }
  }
  await TrainingSession.insertMany(sessions);

  const perf = [];
  for (const s of students.slice(0, 12)) {
    for (let k = 0; k < 6; k++) {
      const date = addDays(todayUTC(), -150 + k * 25);
      const balls = 20 + Math.floor(rand() * 25);
      perf.push({ student: s._id, category: 'batting', date, recordedBy: coach._id, metrics: [{ key: 'runs', value: Math.floor(balls * (0.7 + rand() * 0.6 + k * 0.05)) }, { key: 'ballsFaced', value: balls }, { key: 'battingTechnique', value: Math.min(10, 4 + k + Math.floor(rand() * 2)) }], observations: 'Demo observation' });
      perf.push({ student: s._id, category: 'fitness', date, recordedBy: senior._id, metrics: [{ key: 'sprint20m', value: Math.round((3.9 - k * 0.05 + rand() * 0.2) * 100) / 100 }, { key: 'yoyoLevel', value: Math.round((12 + k * 0.4 + rand()) * 10) / 10 }] });
    }
  }
  await PerformanceRecord.insertMany(perf);

  await Match.insertMany([
    { title: 'Demo Practice Match', matchType: 'practice', date: addDays(todayUTC(), -10), venue: 'Academy ground', teamName: '3S Demo XI', opponent: 'Demo Opponents', status: 'completed', result: { outcome: 'won', ourScore: '142/6 (20)', opponentScore: '128/9 (20)', summary: 'Demo result' }, squad: students.slice(0, 11).map((s, i) => ({ student: s._id, isCaptain: i === 0 })), internalNotes: 'Demo internal notes', createdBy: admin._id },
    { title: 'Demo Friendly Fixture', matchType: 'friendly', date: addDays(todayUTC(), 12), venue: 'Academy ground', teamName: '3S Demo XI', opponent: 'Demo Club', status: 'scheduled', squad: students.slice(2, 13).map((s) => ({ student: s._id })), createdBy: admin._id },
  ]);
  await Announcement.create({ title: 'Demo announcement', body: 'This is demo content for local development.', audience: { roles: [], batches: [] }, createdBy: admin._id });

  console.log(`  Demo logins (password "${DEMO_PASSWORD}"): demo.admin, demo.senior, demo.coach, demo.athlete`);
}
