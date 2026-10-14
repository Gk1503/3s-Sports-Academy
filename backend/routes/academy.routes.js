import { Router } from 'express';
import { z } from 'zod';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { idParams, boolQuery } from '../validators/common.js';
import { paginationSchema } from '../utils/pagination.js';
import { ROLES, STAFF, MANAGERS, ALL_ROLES } from '../utils/roles.js';
import * as v from '../validators/academy.validators.js';
import * as students from '../controllers/students.controller.js';
import * as coaches from '../controllers/coaches.controller.js';
import * as batches from '../controllers/batches.controller.js';
import * as attendance from '../controllers/attendance.controller.js';
import * as fees from '../controllers/fees.controller.js';
import * as training from '../controllers/training.controller.js';
import * as matches from '../controllers/matches.controller.js';
import * as comm from '../controllers/communication.controller.js';
import * as reports from '../controllers/reports.controller.js';

const page = (shape) => paginationSchema.extend(shape.shape);
const ADMIN = ROLES.ADMIN;

// ---------- Students ----------
export const studentsRouter = Router();
studentsRouter.use(authenticate);
studentsRouter.get('/me', authorize(ROLES.ATHLETE), students.getMyStudent);
studentsRouter.get('/options', authorize(...STAFF), students.studentOptions);
studentsRouter.get('/', authorize(...STAFF), validate({ query: page(v.studentListQuery) }), students.listStudents);
studentsRouter.get('/:id', authorize(...ALL_ROLES), validate({ params: idParams }), students.getStudent);
studentsRouter.post('/', authorize(ADMIN), validate({ body: v.createStudentSchema }), students.createStudent);
studentsRouter.patch('/:id', authorize(ADMIN), validate({ params: idParams, body: v.studentSchema.partial() }), students.updateStudent);
studentsRouter.post('/:id/account', authorize(ADMIN), validate({ params: idParams, body: v.studentAccountSchema }), students.createStudentAccount);
studentsRouter.post('/:id/enrollments', authorize(...MANAGERS), validate({ params: idParams, body: v.enrollSchema }), students.addEnrollment);

// ---------- Coaches ----------
export const coachesRouter = Router();
coachesRouter.use(authenticate);
coachesRouter.get('/options', authorize(...STAFF), coaches.coachOptions);
coachesRouter.get('/', authorize(...MANAGERS), validate({ query: page(v.coachListQuery) }), coaches.listCoaches);
coachesRouter.get('/:id', authorize(...MANAGERS), validate({ params: idParams }), coaches.getCoach);
coachesRouter.post('/', authorize(ADMIN), validate({ body: v.coachCreateSchema }), coaches.createCoach);
coachesRouter.patch('/:id', authorize(ADMIN), validate({ params: idParams, body: v.coachUpdateSchema }), coaches.updateCoach);

// ---------- Batches ----------
export const batchesRouter = Router();
batchesRouter.use(authenticate);
batchesRouter.get('/options', authorize(...STAFF), batches.batchOptions);
batchesRouter.get('/', authorize(...STAFF), validate({ query: page(v.batchListQuery) }), batches.listBatches);
batchesRouter.get('/:id', authorize(...STAFF), validate({ params: idParams }), batches.getBatch);
batchesRouter.post('/', authorize(ADMIN), validate({ body: v.batchCreateSchema }), batches.createBatch);
batchesRouter.patch('/:id', authorize(...MANAGERS), validate({ params: idParams, body: v.batchUpdateSchema }), batches.updateBatch);
batchesRouter.delete('/:id', authorize(ADMIN), validate({ params: idParams }), batches.deleteBatch);
batchesRouter.post('/:id/students', authorize(...MANAGERS), validate({ params: idParams, body: v.rosterSchema }), batches.addStudents);
batchesRouter.delete('/:id/students/:studentId', authorize(...MANAGERS), validate({ params: v.batchStudentParams }), batches.removeStudent);

// ---------- Attendance ----------
export const attendanceRouter = Router();
attendanceRouter.use(authenticate);
attendanceRouter.get('/sheet', authorize(...STAFF), validate({ query: v.attendanceSheetQuery }), attendance.getSheet);
attendanceRouter.post('/mark', authorize(...STAFF), validate({ body: v.markAttendanceSchema }), attendance.markAttendance);
attendanceRouter.get('/summary', authorize(...ALL_ROLES), validate({ query: v.attendanceSummaryQuery }), attendance.attendanceSummary);
attendanceRouter.get('/', authorize(...ALL_ROLES), validate({ query: page(v.attendanceListQuery) }), attendance.listAttendance);

// ---------- Fees (admin; athletes read their own) ----------
export const feesRouter = Router();
feesRouter.use(authenticate);
feesRouter.get('/plans', authorize(ADMIN), validate({ query: z.object({ q: z.string().max(80).optional(), isActive: boolQuery.optional() }) }), fees.listPlans);
feesRouter.post('/plans', authorize(ADMIN), validate({ body: v.feePlanSchema }), fees.createPlan);
feesRouter.patch('/plans/:id', authorize(ADMIN), validate({ params: idParams, body: v.feePlanSchema.partial() }), fees.updatePlan);
feesRouter.get('/summary', authorize(ADMIN, ROLES.ATHLETE), fees.feeSummary);
feesRouter.post('/reminders', authorize(ADMIN), fees.sendReminders);
feesRouter.get('/assignments', authorize(ADMIN, ROLES.ATHLETE), validate({ query: page(v.assignmentListQuery) }), fees.listAssignments);
feesRouter.post('/assignments', authorize(ADMIN), validate({ body: v.assignFeesSchema }), fees.assignFees);
feesRouter.get('/assignments/:id', authorize(ADMIN, ROLES.ATHLETE), validate({ params: idParams }), fees.getAssignment);
feesRouter.patch('/assignments/:id', authorize(ADMIN), validate({ params: idParams, body: v.updateAssignmentSchema }), fees.updateAssignment);
feesRouter.post('/assignments/:id/cancel', authorize(ADMIN), validate({ params: idParams, body: v.cancelAssignmentSchema }), fees.cancelAssignment);
feesRouter.post('/assignments/:id/payments', authorize(ADMIN), validate({ params: idParams, body: v.paymentSchema }), fees.recordPayment);
feesRouter.post('/assignments/:id/refunds', authorize(ADMIN), validate({ params: idParams, body: v.refundSchema }), fees.refundPayment);

export const paymentsRouter = Router();
paymentsRouter.use(authenticate);
paymentsRouter.get('/', authorize(ADMIN, ROLES.ATHLETE), validate({ query: page(v.transactionListQuery) }), fees.listTransactions);
paymentsRouter.get('/:id/receipt', authorize(ADMIN, ROLES.ATHLETE), validate({ params: idParams }), fees.getReceipt);
paymentsRouter.post('/:id/reverse', authorize(ADMIN), validate({ params: idParams, body: v.reverseSchema }), fees.reverseTransaction);

// ---------- Training ----------
export const trainingRouter = Router();
trainingRouter.use(authenticate);
trainingRouter.get('/', authorize(...ALL_ROLES), validate({ query: page(v.sessionListQuery) }), training.listSessions);
trainingRouter.get('/:id', authorize(...ALL_ROLES), validate({ params: idParams }), training.getSession);
trainingRouter.post('/', authorize(...STAFF), validate({ body: v.sessionSchema }), training.createSession);
trainingRouter.patch('/:id', authorize(...STAFF), validate({ params: idParams, body: v.sessionSchema.partial() }), training.updateSession);
trainingRouter.delete('/:id', authorize(...STAFF), validate({ params: idParams }), training.deleteSession);

// ---------- Performance ----------
export const performanceRouter = Router();
performanceRouter.use(authenticate);
performanceRouter.get('/metrics', authorize(...ALL_ROLES), training.listMetrics);
performanceRouter.post('/metrics', authorize(ADMIN), validate({ body: v.metricSchema }), training.createMetric);
performanceRouter.patch('/metrics/:id', authorize(ADMIN), validate({ params: idParams, body: v.metricSchema.partial() }), training.updateMetric);
performanceRouter.get('/progress', authorize(...ALL_ROLES), validate({ query: v.progressQuery }), training.progress);
performanceRouter.get('/', authorize(...ALL_ROLES), validate({ query: page(v.performanceListQuery) }), training.listPerformance);
performanceRouter.post('/', authorize(...STAFF), validate({ body: v.performanceSchema }), training.createPerformance);
performanceRouter.patch('/:id', authorize(...STAFF), validate({ params: idParams, body: v.performanceSchema.partial() }), training.updatePerformance);
performanceRouter.delete('/:id', authorize(...STAFF), validate({ params: idParams }), training.deletePerformance);

// ---------- Matches ----------
export const matchesRouter = Router();
matchesRouter.use(authenticate);
matchesRouter.get('/', authorize(...ALL_ROLES), validate({ query: page(v.matchListQuery) }), matches.listMatches);
matchesRouter.get('/:id', authorize(...ALL_ROLES), validate({ params: idParams }), matches.getMatch);
matchesRouter.post('/', authorize(...MANAGERS), validate({ body: v.matchSchema }), matches.createMatch);
matchesRouter.patch('/:id', authorize(...MANAGERS), validate({ params: idParams, body: v.matchSchema.partial() }), matches.updateMatch);
matchesRouter.delete('/:id', authorize(ADMIN), validate({ params: idParams }), matches.deleteMatch);

// ---------- Announcements & notifications ----------
export const announcementsRouter = Router();
announcementsRouter.use(authenticate);
announcementsRouter.get('/feed', comm.feed);
announcementsRouter.get('/', authorize(ADMIN), validate({ query: paginationSchema }), comm.listAnnouncements);
announcementsRouter.post('/', authorize(ADMIN), validate({ body: v.announcementSchema }), comm.createAnnouncement);
announcementsRouter.patch('/:id', authorize(ADMIN), validate({ params: idParams, body: v.announcementSchema.partial() }), comm.updateAnnouncement);
announcementsRouter.delete('/:id', authorize(ADMIN), validate({ params: idParams }), comm.deleteAnnouncement);

export const notificationsRouter = Router();
notificationsRouter.use(authenticate);
notificationsRouter.get('/', validate({ query: paginationSchema.extend({ unread: boolQuery.optional() }) }), comm.myNotifications);
notificationsRouter.get('/unread-count', comm.unreadCount);
notificationsRouter.post('/read-all', comm.markAllRead);
notificationsRouter.post('/:id/read', validate({ params: idParams }), comm.markRead);

// ---------- Reports & dashboard ----------
export const reportsRouter = Router();
reportsRouter.use(authenticate);
reportsRouter.get('/dashboard', reports.dashboard);
reportsRouter.get('/enrollment', authorize(...MANAGERS), validate({ query: v.reportQuery }), reports.enrollmentReport);
reportsRouter.get('/attendance', authorize(...MANAGERS), validate({ query: v.reportQuery }), reports.attendanceReport);
reportsRouter.get('/fees', authorize(ADMIN), validate({ query: v.reportQuery }), reports.feeReport);
reportsRouter.get('/coach-activity', authorize(...MANAGERS), validate({ query: v.reportQuery }), reports.coachActivityReport);
reportsRouter.get('/batch-utilization', authorize(...MANAGERS), validate({ query: v.reportQuery }), reports.batchUtilizationReport);
reportsRouter.get('/performance', authorize(...MANAGERS), validate({ query: v.reportQuery }), reports.performanceReport);
reportsRouter.get('/match-participation', authorize(...MANAGERS), validate({ query: v.reportQuery }), reports.matchParticipationReport);

export const adminRouter = Router();
adminRouter.use(authenticate, authorize(ADMIN));
adminRouter.get('/audit-logs', validate({ query: paginationSchema.extend({ entity: z.string().max(40).optional(), action: z.string().max(40).optional() }) }), comm.listAuditLogs);
