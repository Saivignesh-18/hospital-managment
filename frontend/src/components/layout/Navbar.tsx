import { useEffect, useState } from 'react';
import { Bell, Mail, Menu, Search, ChevronDown } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { ThemeToggle } from '../ui/ThemeToggle';
import { ThemedAvatar } from '../ui/Logo';
import { useAuth } from '../../auth/AuthContext';
import { api } from '../../lib/api';
import { getSocket } from '../../lib/socket';

export function Navbar({ onMenu }: { onMenu: () => void }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [unread, setUnread] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);

  const loadUnread = async () => {
    try {
      const { data } = await api.get('/notifications');
      setUnread(data.data.unread ?? 0);
    } catch {
      /* ignore */
    }
  };

  useEffect(() => {
    loadUnread();
    const socket = getSocket();
    if (socket) {
      socket.on('notification:new', loadUnread);
      return () => {
        socket.off('notification:new', loadUnread);
      };
    }
  }, []);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-line bg-surface px-4 lg:px-6">
      <button onClick={onMenu} className="lg:hidden text-ink-soft" aria-label="Open menu">
        <Menu className="h-6 w-6" />
      </button>

      <div className="relative hidden max-w-md flex-1 sm:block">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
        <input
          placeholder="Search Doctors & Patient"
          className="input pl-10 bg-surface-2 border-transparent"
        />
      </div>

      <div className="ml-auto flex items-center gap-2.5">
        <ThemeToggle />

        <button
          onClick={() => navigate('/messages')}
          className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-surface text-ink-soft hover:text-ink"
          aria-label="Messages"
        >
          <Mail className="h-5 w-5" />
        </button>

        <button
          onClick={() => navigate('/notifications')}
          className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-surface text-ink-soft hover:text-ink"
          aria-label="Notifications"
        >
          <Bell className="h-5 w-5" />
          {unread > 0 && (
            <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-semibold text-white">
              {unread > 9 ? '9+' : unread}
            </span>
          )}
        </button>

        <div className="relative">
          <button
            onClick={() => setMenuOpen((v) => !v)}
            className="flex items-center gap-2 rounded-xl border border-line bg-surface py-1 pl-1 pr-2.5"
          >
            <ThemedAvatar name={user?.name ?? 'User'} />
            <div className="hidden text-left sm:block">
              <p className="text-sm font-semibold leading-tight text-ink">{user?.name}</p>
              <p className="text-xs capitalize text-ink-muted">{user?.role.toLowerCase().replace('_', ' ')}</p>
            </div>
            <ChevronDown className="h-4 w-4 text-ink-muted" />
          </button>

          {menuOpen && (
            <div className="absolute right-0 mt-2 w-48 overflow-hidden rounded-xl border border-line bg-surface shadow-card-lg">
              <button onClick={() => { setMenuOpen(false); navigate('/settings'); }} className="block w-full px-4 py-2.5 text-left text-sm text-ink-soft hover:bg-surface-2">
                Settings
              </button>
              <button onClick={handleLogout} className="block w-full px-4 py-2.5 text-left text-sm text-red-500 hover:bg-red-500/10">
                Log Out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
