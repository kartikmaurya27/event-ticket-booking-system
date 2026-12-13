import { Calendar, LogOut, ShieldCheck, Ticket, User as UserIcon } from 'lucide-react';
import { User } from '../types/api';

export type ActiveTab = 'events' | 'bookings' | 'admin';

interface NavbarProps {
  user: User;
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  onLogout: () => void;
}

export function Navbar({ user, activeTab, onSelectTab, onLogout }: NavbarProps) {
  const navItems: { id: ActiveTab; label: string; icon: typeof Calendar; adminOnly?: boolean }[] = [
    { id: 'events', label: 'Upcoming Events', icon: Calendar },
    { id: 'bookings', label: 'My Bookings', icon: Ticket },
    { id: 'admin', label: 'Admin Studio', icon: ShieldCheck, adminOnly: true },
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-brand-hover bg-brand text-white shadow-sm">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-surface text-brand shadow-sm">
            <Ticket className="h-5 w-5" />
          </div>
          <div>
            <span className="text-lg font-bold tracking-tight text-white">EventBook</span>
            <p className="text-xs text-white/75">Live Tickets &amp; Seat Reservations</p>
          </div>
        </div>

        <nav className="flex items-center gap-1 rounded-xl bg-brand-hover/80 p-1">
          {navItems
            .filter((item) => !item.adminOnly || user.role === 'admin')
            .map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  className={`flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition ${
                    active
                      ? 'bg-surface text-brand shadow-sm'
                      : 'text-white/80 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </button>
              );
            })}
        </nav>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 rounded-full border border-white/20 bg-brand-hover/70 px-3 py-1.5">
            <UserIcon className="h-4 w-4 text-white/80" />
            <span className="text-sm font-medium text-white">{user.name}</span>
            <span
              className={`rounded-full px-2 py-0.5 text-xs font-semibold uppercase tracking-wide ${
                user.role === 'admin'
                  ? 'bg-mint text-white'
                  : 'bg-white/20 text-white'
              }`}
            >
              {user.role}
            </span>
          </div>
          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/25 px-3 py-1.5 text-sm font-medium text-white transition hover:bg-brand-hover"
          >
            <LogOut className="h-4 w-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>
    </header>
  );
}
