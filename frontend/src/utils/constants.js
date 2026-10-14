export const DAYS = [
  { value: 'mon', label: 'Mon' }, { value: 'tue', label: 'Tue' }, { value: 'wed', label: 'Wed' }, { value: 'thu', label: 'Thu' },
  { value: 'fri', label: 'Fri' }, { value: 'sat', label: 'Sat' }, { value: 'sun', label: 'Sun' },
];

export const STATUS_TONE = {
  // students
  active: 'success', inactive: 'neutral', on_hold: 'warning', graduated: 'info', left: 'neutral',
  // batches
  upcoming: 'info', paused: 'warning', completed: 'neutral',
  // fees
  paid: 'success', partially_paid: 'info', pending: 'warning', overdue: 'danger', cancelled: 'neutral',
  // attendance
  present: 'success', late: 'warning', absent: 'danger', excused: 'info',
  // enquiries
  new: 'orange', contacted: 'info', follow_up: 'warning', converted: 'success', closed: 'neutral', spam: 'danger',
  // matches/training
  scheduled: 'info', abandoned: 'neutral', ongoing: 'orange',
  won: 'success', lost: 'danger', draw: 'neutral', tie: 'neutral', no_result: 'neutral',
};

export const STUDENT_STATUSES = ['active', 'inactive', 'on_hold', 'graduated', 'left'];
export const PLAYING_ROLES = ['batsman', 'bowler', 'all_rounder', 'wicket_keeper'];
export const BOWLING_STYLES = ['right_arm_fast', 'right_arm_medium', 'right_arm_spin', 'left_arm_fast', 'left_arm_medium', 'left_arm_spin', 'none'];
export const SPECIALIZATIONS = ['batting', 'bowling', 'fielding', 'wicket_keeping', 'fitness', 'mental_conditioning', 'general'];
export const BATCH_STATUSES = ['upcoming', 'active', 'paused', 'completed'];
export const ATTENDANCE_STATUSES = ['present', 'late', 'absent', 'excused'];
export const FEE_STATUSES = ['pending', 'partially_paid', 'paid', 'overdue', 'cancelled'];
export const PAYMENT_METHODS = ['cash', 'upi', 'bank_transfer', 'cheque', 'card', 'other'];
export const BILLING_CYCLES = ['one_time', 'monthly', 'quarterly', 'half_yearly', 'yearly'];
export const ENQUIRY_STATUSES = ['new', 'contacted', 'follow_up', 'converted', 'closed', 'spam'];
export const ENQUIRY_TYPES = ['registration', 'contact', 'program', 'event'];
export const MATCH_STATUSES = ['scheduled', 'completed', 'cancelled', 'abandoned'];
export const MATCH_TYPES = ['practice', 'friendly', 'league', 'tournament'];
export const OUTCOMES = ['won', 'lost', 'draw', 'tie', 'no_result'];
export const PERF_CATEGORIES = ['batting', 'bowling', 'fielding', 'fitness'];
export const SESSION_FOCUS = ['batting', 'bowling', 'fielding', 'fitness', 'match_simulation', 'mental'];
export const EVENT_TYPES = ['camp', 'trial', 'workshop', 'ceremony', 'tournament', 'other'];
export const ROLES = ['admin', 'senior_coach', 'coach', 'athlete'];
