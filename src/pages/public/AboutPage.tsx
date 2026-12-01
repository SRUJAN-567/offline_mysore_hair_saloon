import { MediaImage } from '../../components/MediaImage';
import { useSalonData } from '../../hooks/useSalonData';
import { useAppStore } from '../../store/useAppStore';

export function AboutPage() {
  const { stylists } = useSalonData();
  const navigate = useAppStore((s) => s.navigate);
  const activeStylists = stylists.filter((s) => s.isActive);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-14">
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-4">
          <p className="text-xs text-[var(--text-muted)]">Our Story · Mysore</p>
          <h1 className="text-3xl sm:text-4xl font-bold font-display text-balance">
            Built to replace rushed salon chains with quiet, deliberate craft.
          </h1>
          <p className="text-base text-[var(--text-secondary)] leading-relaxed">
            OFFLINE started in Saraswathipuram with one principle: you leave your phone in your pocket for an hour, and our stylists focus completely on bone structure, hair health, and skin barrier balance. Every station is sanitized between sessions, and every product on our shelf is botanical and ammonia-free.
          </p>
        </div>

        <div className="lg:col-span-5 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-6 space-y-4">
          <h2 className="text-base font-semibold font-display">Studio Standards</h2>
          <ul className="space-y-3 text-sm text-[var(--text-secondary)]">
            <li>01. Medical-grade autoclave sterilization for every metal tool</li>
            <li>02. Zero surprise add-ons — published rates include consultation &amp; wash</li>
            <li>03. Gender-neutral pricing based strictly on hair length and craft time</li>
          </ul>
        </div>
      </section>

      <section className="space-y-6">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-xs text-[var(--text-muted)] mb-1">Creative Team</p>
            <h2 className="text-2xl sm:text-3xl font-bold font-display">Meet the Stylists</h2>
          </div>
          <button
            type="button"
            onClick={() => navigate('/book')}
            className="px-4 py-2 rounded-xl bg-[#00FF88] text-[#0A0A0F] text-xs font-semibold cursor-pointer"
          >
            Book a Specialist
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {activeStylists.map((sty) => (
            <article
              key={sty.id}
              className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] overflow-hidden flex flex-col justify-between"
            >
              <div>
                <div className="aspect-square overflow-hidden bg-[var(--bg-secondary)]">
                  <MediaImage
                    src={sty.avatarUrl}
                    alt={sty.name}
                    fallbackTitle={sty.name}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-5">
                  <p className="text-xs font-medium text-[#008A47] dark:text-[#00FF88] mb-1">
                    {sty.roleTitle}
                  </p>
                  <h3 className="text-lg font-semibold font-display mb-2">{sty.name}</h3>
                  <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                    {sty.bio}
                  </p>
                </div>
              </div>
              <div className="px-5 pb-4 pt-3 border-t border-[var(--border-color)] text-xs text-[var(--text-muted)]">
                Shift: <span className="font-mono tabular-nums">{sty.startTime}–{sty.endTime}</span>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
