export const ROLES = Object.freeze({
  ADMIN: 'admin',
  SENIOR_COACH: 'senior_coach',
  COACH: 'coach',
  ATHLETE: 'athlete',
});

export const ALL_ROLES = Object.values(ROLES);
export const STAFF = [ROLES.ADMIN, ROLES.SENIOR_COACH, ROLES.COACH];
export const COACHING_STAFF = [ROLES.SENIOR_COACH, ROLES.COACH];
export const MANAGERS = [ROLES.ADMIN, ROLES.SENIOR_COACH];

export const isStaff = (user) => STAFF.includes(user?.role);
export const isAdmin = (user) => user?.role === ROLES.ADMIN;
