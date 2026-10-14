import {
  LayoutDashboard, GraduationCap, UserCog, Layers, ClipboardCheck, Wallet, BookOpen, Activity, Trophy, CalendarDays, Images, Inbox,
  Megaphone, BarChart3, Users, Settings, UserCircle, Bell, Dumbbell,
} from 'lucide-react';

const A = 'admin';
const SC = 'senior_coach';
const C = 'coach';
const AT = 'athlete';

export const NAV = [
  {
    group: 'Overview',
    items: [{ to: '/portal', label: 'Dashboard', icon: LayoutDashboard, end: true, roles: [A, SC, C, AT] }],
  },
  {
    group: 'Academy',
    items: [
      { to: '/portal/students', label: 'Students', icon: GraduationCap, roles: [A, SC, C] },
      { to: '/portal/coaches', label: 'Coaches', icon: UserCog, roles: [A, SC] },
      { to: '/portal/batches', label: 'Batches', icon: Layers, roles: [A, SC, C] },
      { to: '/portal/attendance', label: 'Attendance', icon: ClipboardCheck, roles: [A, SC, C] },
      { to: '/portal/fees', label: 'Fees', icon: Wallet, roles: [A] },
      { to: '/portal/programs', label: 'Programs', icon: BookOpen, roles: [A] },
    ],
  },
  {
    group: 'Cricket',
    items: [
      { to: '/portal/training', label: 'Training Activities', icon: Dumbbell, roles: [A, SC, C] },
      { to: '/portal/performance', label: 'Performance Tracking', icon: Activity, roles: [A, SC, C] },
      { to: '/portal/matches', label: 'Matches & Tournaments', icon: Trophy, roles: [A, SC, C] },
      { to: '/portal/events', label: 'Events', icon: CalendarDays, roles: [A] },
    ],
  },
  {
    group: 'My academy',
    items: [
      { to: '/portal/me', label: 'My Profile', icon: UserCircle, roles: [AT] },
      { to: '/portal/me?tab=attendance', label: 'My Attendance', icon: ClipboardCheck, roles: [AT] },
      { to: '/portal/me?tab=fees', label: 'My Fees', icon: Wallet, roles: [AT] },
      { to: '/portal/me?tab=training', label: 'My Training', icon: Dumbbell, roles: [AT] },
      { to: '/portal/me?tab=performance', label: 'My Performance', icon: Activity, roles: [AT] },
      { to: '/portal/me?tab=matches', label: 'My Matches', icon: Trophy, roles: [AT] },
    ],
  },
  {
    group: 'Communication',
    items: [
      { to: '/portal/gallery', label: 'Gallery', icon: Images, roles: [A] },
      { to: '/portal/enquiries', label: 'Enquiries', icon: Inbox, roles: [A] },
      { to: '/portal/announcements', label: 'Announcements', icon: Megaphone, roles: [A, SC, C, AT] },
      { to: '/portal/notifications', label: 'Notifications', icon: Bell, roles: [A, SC, C, AT] },
    ],
  },
  {
    group: 'Administration',
    items: [
      { to: '/portal/reports', label: 'Reports', icon: BarChart3, roles: [A, SC] },
      { to: '/portal/users', label: 'User Management', icon: Users, roles: [A] },
      { to: '/portal/settings', label: 'Settings', icon: Settings, roles: [A] },
    ],
  },
];
