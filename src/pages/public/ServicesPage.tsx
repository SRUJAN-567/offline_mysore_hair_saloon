import { Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { MediaImage } from '../../components/MediaImage';
import { useSalonData } from '../../hooks/useSalonData';
import { useAppStore } from '../../store/useAppStore';
import { formatINR, SERVICE_CATEGORIES, type ServiceCategory } from '../../types/salon';

const LABELS: Record<'ALL' | ServiceCategory, string> = {
  ALL: 'All Services',
  HAIR: 'Hair',
  SKIN: 'Skin',
  NAILS: 'Nails',
  MASSAGE: 'Massage',
  PACKAGES: 'Packages',
};

export function ServicesPage() {
  const { services, stylists } = useSalonData();
  const navigate = useAppStore((s) => s.navigate);
  const updateBookingDraft = useAppStore((s) => s.updateBookingDraft);

  const [category, setCategory] = useState<'ALL' | ServiceCategory>('ALL');
  const [search, setSearch] = useState('');

  const stylistNameMap = useMemo(() => {
    const map = new Map<string, string>();
    stylists.forEach((s) => map.set(s.id, s.name));
    return map;
  }, [stylists]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return services.filter((svc) => {
      if (!svc.isActive) return false;
      if (category !== 'ALL' && svc.category !== category) return false;
      if (!q) return true;
      return (
        svc.name.toLowerCase().includes(q) ||
        svc.description.toLowerCase().includes(q) ||
        svc.category.toLowerCase().includes(q)
      );
    });
  }, [services, category, search]);

  const handleBook = (serviceId: string) => {
    updateBookingDraft({ serviceId, stylistId: '', slotStartIso: '', step: 2 });
    navigate('/book');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="max-w-2xl">
        <p className="text-xs text-[var(--text-muted)] mb-1">OFFLINE Service Menu</p>
        <h1 className="text-3xl sm:text-4xl font-bold font-display mb-3">
          Services &amp; Studio Pricing
        </h1>
        <p className="text-sm sm:text-base text-[var(--text-secondary)]">
          All rates update live from our Mysore desk and include consultation, washes, and finishing care.
        </p>
      </div>

      {/* Interactive Filter Tabs + Search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div
          role="tablist"
          aria-label="Service categories"
          className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-color)]"
        >
          {(['ALL', ...SERVICE_CATEGORIES] as const).map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                role="tab"
                aria-selected={active}
                type="button"
                onClick={() => setCategory(cat)}
                className={`px-3.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#00FF88] text-[#0A0A0F] font-semibold'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {LABELS[cat]}
              </button>
            );
          })}
        </div>

        <div className="relative w-full md:w-72">
          <Search
            className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search cuts, facials, BIAB..."
            aria-label="Search services"
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[#00FF88]"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-12 text-center">
          <p className="text-base font-semibold mb-2">No matching services found</p>
          <p className="text-sm text-[var(--text-secondary)] mb-5">
            Try clearing your search term or switching back to All Services.
          </p>
          <button
            type="button"
            onClick={() => {
              setCategory('ALL');
              setSearch('');
            }}
            className="px-4 py-2 rounded-xl bg-[#00FF88] text-[#0A0A0F] text-sm font-semibold cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((svc) => {
            const hasDiscount =
              svc.offerPricePaise != null && svc.offerPricePaise < svc.basePricePaise;
            const assignedNames = svc.stylistIds
              .map((id) => stylistNameMap.get(id))
              .filter(Boolean)
              .join(' · ');

            return (
              <article
                key={svc.id}
                className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <div className="aspect-[4/3] overflow-hidden bg-[var(--bg-secondary)]">
                    <MediaImage
                      src={svc.imageUrl}
                      alt={svc.name}
                      fallbackTitle={svc.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-5">
                    <div className="flex items-center gap-2 text-xs text-[var(--text-muted)] mb-2">
                      <span>{LABELS[svc.category]}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{svc.durationMins} min</span>
                    </div>
                    <h2 className="text-lg font-semibold font-display mb-2">{svc.name}</h2>
                    <p className="text-sm text-[var(--text-secondary)] leading-relaxed mb-3">
                      {svc.description}
                    </p>
                    {assignedNames && (
                      <p className="text-xs text-[var(--text-muted)]">
                        Stylists: {assignedNames}
                      </p>
                    )}
                  </div>
                </div>

                <div className="px-5 pb-5 pt-3 border-t border-[var(--border-color)] flex items-center justify-between gap-3">
                  <div className="flex items-baseline gap-2">
                    <span className="font-mono text-lg font-semibold tabular-nums">
                      {formatINR(hasDiscount ? svc.offerPricePaise! : svc.basePricePaise)}
                    </span>
                    {hasDiscount && (
                      <span className="font-mono text-xs line-through tabular-nums text-[var(--text-muted)]">
                        {formatINR(svc.basePricePaise)}
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleBook(svc.id)}
                    className="px-4 py-2 rounded-xl bg-[#00FF88] text-[#0A0A0F] font-semibold text-xs hover:bg-[#00CC6A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Book Service
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
