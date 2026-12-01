import { CalendarCheck, Home, MapPin, Scissors, Sparkles, UserRound } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';

export function Navbar() {
  const currentPath = useAppStore((s) => s.currentPath);
  const navigate = useAppStore((s) => s.navigate);
  const cleanPath = currentPath.split('?')[0];

  const navLinks = [
    { label: 'Services', href: '/services' },
    { label: 'Offers', href: '/offers' },
    { label: 'Gallery', href: '/gallery' },
    { label: 'Location', href: '/location' },
    { label: 'About', href: '/about' },
  ];

  const mobileTabs = [
    { label: 'Home', href: '/', icon: Home },
    { label: 'Services', href: '/services', icon: Scissors },
    { label: 'Book', href: '/book', icon: CalendarCheck },
    { label: 'Offers', href: '/offers', icon: Sparkles },
    { label: 'Visits', href: '/appointments', icon: UserRound },
  ];

  return (
    <>
      <header className="md:sticky md:top-0 z-40 border-b border-[var(--border-color)] bg-[var(--bg-primary)]/90 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-element brand wordmark */}
          <button
            type="button"
            onClick={() => navigate('/')}
            className="text-xl font-bold tracking-tight font-display text-[var(--text-primary)] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#00FF88]"
          >
            OFFLINE
          </button>

          {/* Zone 2: 5 concise single-line nav links */}
          <nav
            aria-label="Primary Navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[var(--text-secondary)]"
          >
            {navLinks.map((link) => {
              const active = cleanPath === link.href;
              return (
                <button
                  key={link.href}
                  type="button"
                  onClick={() => navigate(link.href)}
                  className={`relative py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer hover:text-[var(--text-primary)] ${
                    active ? 'text-[var(--text-primary)] font-semibold' : ''
                  }`}
                >
                  {link.label}
                  {active && (
                    <span className="absolute left-0 right-0 -bottom-0.5 h-0.5 bg-[#008A47] dark:bg-[#00FF88]" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single primary CTA */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => navigate('/book')}
              className="px-4 py-2 rounded-xl bg-[#00FF88] text-[#0A0A0F] font-semibold text-sm hover:bg-[#00CC6A] active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer"
            >
              Book Now
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Bottom Tab Bar (Thumb Zone) */}
      <nav
        aria-label="Mobile Navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-14 border-t border-[var(--border-color)] bg-[var(--bg-primary)]/95 backdrop-blur-md grid grid-cols-5 items-center"
      >
        {mobileTabs.map((tab) => {
          const Icon = tab.icon;
          const active =
            tab.href === '/'
              ? cleanPath === '/'
              : cleanPath === tab.href || cleanPath.startsWith(`${tab.href}/`);
          return (
            <button
              key={tab.href}
              type="button"
              onClick={() => navigate(tab.href)}
              className={`flex flex-col items-center justify-center h-full min-h-[44px] text-[11px] font-medium transition-colors ${
                active
                  ? 'text-[#008A47] dark:text-[#00FF88]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Icon className="w-5 h-5 mb-0.5" aria-hidden="true" />
              <span className="truncate">{tab.label}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
}

export { MapPin };
