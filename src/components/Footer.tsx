import { LogIn, LogOut, Moon, ShieldCheck, Sun } from 'lucide-react';
import { useSalonData } from '../hooks/useSalonData';
import { useAppStore } from '../store/useAppStore';
import { PWAInstallButton } from './PWAInstallButton';

export function Footer() {
  const { settings, user, isAdmin, signInWithGoogle, logout } = useSalonData();
  const navigate = useAppStore((s) => s.navigate);
  const theme = useAppStore((s) => s.theme);
  const toggleTheme = useAppStore((s) => s.toggleTheme);

  return (
    <footer className="border-t border-[var(--border-color)] bg-[var(--bg-secondary)] pb-20 md:pb-10 pt-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 pb-10 border-b border-[var(--border-color)]">
          <div className="md:col-span-2">
            <h2 className="text-xl font-bold font-display mb-2">{settings.name}</h2>
            <p className="text-sm text-[var(--text-secondary)] max-w-md mb-4">
              {settings.tagline}
            </p>
            <p className="text-xs text-[var(--text-muted)]">
              {settings.address} · {settings.openTime}–{settings.closeTime} IST
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold mb-3">Studio</h3>
            <ul className="space-y-2 text-sm text-[var(--text-secondary)]">
              <li>
                <button type="button" onClick={() => navigate('/services')} className="hover:text-[var(--text-primary)] cursor-pointer">
                  Services &amp; Pricing
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('/offers')} className="hover:text-[var(--text-primary)] cursor-pointer">
                  Current Offers
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('/book')} className="hover:text-[var(--text-primary)] cursor-pointer">
                  Book Appointment
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('/appointments')} className="hover:text-[var(--text-primary)] cursor-pointer">
                  My Appointments
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('/location')} className="hover:text-[var(--text-primary)] cursor-pointer">
                  Visit Mysore Studio
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold mb-3">Preferences &amp; Access</h3>
            <div className="flex flex-col items-start gap-2.5">
              <button
                type="button"
                onClick={toggleTheme}
                className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-color)] bg-[var(--bg-card)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:border-[#00FF88]/60 transition-colors cursor-pointer"
              >
                {theme === 'dark' ? (
                  <>
                    <Sun className="w-3.5 h-3.5 text-[#FFB800]" aria-hidden="true" />
                    <span>Light Theme</span>
                  </>
                ) : (
                  <>
                    <Moon className="w-3.5 h-3.5 text-[var(--text-primary)]" aria-hidden="true" />
                    <span>Dark Theme</span>
                  </>
                )}
              </button>

              <PWAInstallButton compact />

              {user ? (
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => void logout()}
                    className="inline-flex items-center gap-1.5 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Sign Out ({user.displayName?.split(' ')[0] || 'Guest'})</span>
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => void signInWithGoogle()}
                  className="inline-flex items-center gap-1.5 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer pt-1"
                >
                  <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Guest Sign In</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => navigate('/admin/dashboard')}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#008A47] dark:text-[#00FF88] hover:underline cursor-pointer pt-1"
              >
                <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{isAdmin ? 'Open Admin Studio' : 'Studio Owner Console'}</span>
              </button>
            </div>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[var(--text-muted)]">
          <p>© {new Date().getFullYear()} {settings.name} Unisex Saloon · Mysore</p>
          <p>{settings.phone} · {settings.email}</p>
        </div>
      </div>
    </footer>
  );
}
