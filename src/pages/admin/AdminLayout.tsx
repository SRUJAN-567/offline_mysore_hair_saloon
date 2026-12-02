import {
  BarChart3,
  CalendarClock,
  ExternalLink,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  Moon,
  Scissors,
  Settings,
  ShieldAlert,
  Sparkles,
  Sun,
  UserCog,
  Users,
  X,
} from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { AuthErrorBanner } from '../../components/AuthErrorBanner';
import { useSalonData } from '../../hooks/useSalonData';
import { useAppStore } from '../../store/useAppStore';
import { BOOTSTRAPPED_ADMIN_EMAIL } from '../../types/salon';

const ADMIN_NAV = [
  { label: 'Dashboard', href: '/admin/dashboard', icon: LayoutDashboard },
  { label: 'Bookings', href: '/admin/bookings', icon: CalendarClock },
  { label: 'Services', href: '/admin/services', icon: Scissors },
  { label: 'Offers', href: '/admin/offers', icon: Sparkles },
  { label: 'Customers', href: '/admin/customers', icon: Users },
  { label: 'Staff', href: '/admin/staff', icon: UserCog },
  { label: 'Analytics', href: '/admin/analytics', icon: BarChart3 },
  { label: 'Settings', href: '/admin/settings', icon: Settings },
];

export function AdminLayout({ children }: { children: ReactNode }) {
  const { user, authReady, isAdmin, allBookings, signInWithGoogle, logout } = useSalonData();
  const currentPath = useAppStore((s) => s.currentPath);
  const navigate = useAppStore((s) => s.navigate);
  const theme = useAppStore((s) => s.theme);
  const toggleTheme = useAppStore((s) => s.toggleTheme);

  const [sidebarOpen, setSidebarOpen] = useState(false);

  const cleanPath = currentPath.split('?')[0];
  const activeNav = ADMIN_NAV.find((n) => n.href === cleanPath) || ADMIN_NAV[0];
  const pendingCount = allBookings.filter((b) => b.status === 'PENDING').length;

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--bg-primary)] text-[var(--text-primary)]">
        <p className="text-sm text-[var(--text-secondary)]">Verifying studio session...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--bg-primary)] text-[var(--text-primary)] p-6">
        <div className="max-w-md w-full rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-8 space-y-5">
          <div>
            <p className="text-xs text-[var(--text-muted)] mb-1">OFFLINE Mysore</p>
            <h1 className="text-2xl font-bold font-display">Studio Owner Console</h1>
            <p className="text-sm text-[var(--text-secondary)] mt-2">
              Sign in with your authorized studio owner Google account to manage bookings, services, offers, and staff.
            </p>
          </div>
          <AuthErrorBanner inline />
          <button
            type="button"
            onClick={() => void signInWithGoogle()}
            className="w-full inline-flex items-center justify-center gap-2 py-3 px-5 rounded-xl bg-[#00FF88] text-[#0A0A0F] font-semibold text-sm hover:bg-[#00CC6A] transition-colors cursor-pointer"
          >
            <LogIn className="w-4 h-4" />
            <span>Sign In with Google</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('/')}
            className="w-full py-2.5 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            Back to Public Studio
          </button>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--bg-primary)] text-[var(--text-primary)] p-6">
        <div className="max-w-md w-full rounded-2xl border border-[#FF3B5C]/40 bg-[var(--bg-card)] p-8 space-y-4">
          <div className="flex items-center gap-2.5 text-[#FF3B5C]">
            <ShieldAlert className="w-5 h-5" />
            <h1 className="text-xl font-bold font-display">Admin Access Required</h1>
          </div>
          <p className="text-sm text-[var(--text-secondary)]">
            Signed in as <strong>{user.email}</strong>. This console is restricted to the studio owner ({BOOTSTRAPPED_ADMIN_EMAIL}).
          </p>
          <div className="flex items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="px-4 py-2 rounded-xl bg-[#00FF88] text-[#0A0A0F] text-xs font-semibold cursor-pointer"
            >
              Return to Public Site
            </button>
            <button
              type="button"
              onClick={() => void logout()}
              className="px-4 py-2 rounded-xl border border-[var(--border-color)] text-xs cursor-pointer"
            >
              Switch Account
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)] flex">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-black/60 lg:hidden"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 h-screen w-60 shrink-0 border-r border-[var(--border-color)] bg-[var(--bg-secondary)] flex flex-col justify-between transition-transform duration-200 lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div>
          <div className="h-16 px-5 border-b border-[var(--border-color)] flex items-center justify-between">
            <button
              type="button"
              onClick={() => navigate('/admin/dashboard')}
              className="font-display text-lg font-bold tracking-tight cursor-pointer"
            >
              OFFLINE Admin
            </button>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden p-1.5 rounded-lg hover:bg-[var(--bg-card)]"
              aria-label="Close sidebar"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <nav aria-label="Admin Navigation" className="p-3 space-y-1">
            {ADMIN_NAV.map((item) => {
              const Icon = item.icon;
              const active = cleanPath === item.href;
              return (
                <button
                  key={item.href}
                  type="button"
                  onClick={() => {
                    navigate(item.href);
                    setSidebarOpen(false);
                  }}
                  className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#00FF88] text-[#0A0A0F] font-semibold'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-card)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <span className="flex items-center gap-3 truncate">
                    <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.href === '/admin/bookings' && pendingCount > 0 && (
                    <span
                      className={`font-mono text-xs tabular-nums ${
                        active ? 'text-[#0A0A0F]' : 'text-[#FFB800]'
                      }`}
                    >
                      {pendingCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-[var(--border-color)] space-y-2.5">
          <div className="text-xs text-[var(--text-muted)] truncate">{user.email}</div>
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Public Site</span>
            </button>
            <button
              type="button"
              onClick={() => void logout()}
              className="inline-flex items-center gap-1.5 text-xs text-[#FF3B5C] hover:underline cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 px-4 sm:px-6 border-b border-[var(--border-color)] bg-[var(--bg-primary)]/90 backdrop-blur-md flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-[var(--border-color)]"
              aria-label="Open menu"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="text-sm text-[var(--text-muted)] truncate">
              <span>OFFLINE Admin</span>
              <span className="mx-2">/</span>
              <span className="text-[var(--text-primary)] font-semibold">{activeNav.label}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="p-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] hover:border-[#00FF88]/50 cursor-pointer"
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4 text-[#FFB800]" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
