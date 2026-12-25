import { NavLink, useNavigate, Link } from 'react-router-dom';
import {
  LayoutGrid,
  CalendarDays,
  FileText,
  Stethoscope,
  MessageSquare,
  LineChart,
  Users,
  Ambulance,
  UsersRound,
  Settings,
  LogOut,
  MessagesSquare,
  CreditCard,
  X,
} from 'lucide-react';
import { Logo } from '../ui/Logo';
import { useAuth } from '../../auth/AuthContext';

interface NavItem {
  to: string;
  label: string;
  icon: typeof LayoutGrid;
  permission?: string;
}

const NAV: NavItem[] = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutGrid, permission: 'dashboard:read' },
  { to: '/appointments', label: 'Appointment', icon: CalendarDays, permission: 'appointments:read' },
  { to: '/doctors', label: 'Doctor', icon: Stethoscope, permission: 'doctors:read' },
  { to: '/records', label: 'Record', icon: FileText, permission: 'medical_records:read' },
  { to: '/messages', label: 'Message', icon: MessageSquare },
  { to: '/progress', label: 'Progress', icon: LineChart },
  { to: '/patients', label: 'Patient', icon: Users, permission: 'patients:read' },
  { to: '/billing', label: 'Billing', icon: CreditCard, permission: 'billing:read' },
  { to: '/ambulance', label: 'Ambulance', icon: Ambulance },
  { to: '/staff', label: 'Staff', icon: UsersRound, permission: 'users:read' },
  { to: '/chatbot', label: 'Support Bot', icon: MessagesSquare },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export function Sidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { user, logout, hasPermission } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const visible = NAV.filter((n) => !n.permission || hasPermission(n.permission));

  return (
    <>
      {/* mobile backdrop */}
      {open && <div className="fixed inset-0 z-30 bg-black/40 lg:hidden" onClick={onClose} />}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-line bg-surface px-4 py-5
          transition-transform lg:static lg:translate-x-0 ${open ? 'translate-x-0' : '-translate-x-full'}`}
      >
        <div className="flex items-center justify-between px-1.5">
          <Link to="/dashboard" onClick={onClose} aria-label="Go to dashboard">
            <Logo />
          </Link>
          <button onClick={onClose} className="lg:hidden text-ink-soft" aria-label="Close menu">
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="mt-8 flex flex-1 flex-col gap-1 overflow-y-auto">
          {visible.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={onClose}
              className={({ isActive }) => `nav-item ${isActive ? 'nav-item-active' : ''}`}
            >
              <item.icon className="h-5 w-5 shrink-0" />
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="mt-4 border-t border-line pt-4">
          {user && (
            <p className="px-3.5 pb-2 text-xs text-ink-muted">
              {user.name} · <span className="capitalize">{user.role.toLowerCase().replace('_', ' ')}</span>
            </p>
          )}
          <button onClick={handleLogout} className="nav-item w-full text-red-500 hover:bg-red-500/10 hover:text-red-600">
            <LogOut className="h-5 w-5" />
            <span>Log Out</span>
          </button>
        </div>
      </aside>
    </>
  );
}
