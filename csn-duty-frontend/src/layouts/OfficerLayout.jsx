import {
  Bell,
  LayoutDashboard,
  ClipboardList,
  CalendarCheck,
  UserCircle,
} from 'lucide-react';
import DashboardLayout from './DashboardLayout';

const OFFICER_NAV_ITEMS = [
  { to: '/officer/dashboard', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/officer/duties', label: 'My Duties', icon: ClipboardList },
  { to: '/officer/attendance', label: 'My Attendance', icon: CalendarCheck },
  { to: '/officer/notices', label: 'Notices', icon: Bell },
  { to: '/officer/profile', label: 'My Profile', icon: UserCircle },
];

export default function OfficerLayout() {
  return <DashboardLayout portalLabel="Officer Portal" navItems={OFFICER_NAV_ITEMS} />;
}
