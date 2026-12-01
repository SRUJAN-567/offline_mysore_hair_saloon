import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { useEffect, useState, type TouchEvent } from 'react';
import { useAppStore } from '../store/useAppStore';
import type { OfferItem } from '../types/salon';
import { MediaImage } from './MediaImage';

export function OfferCarousel({ offers }: { offers: OfferItem[] }) {
  const navigate = useAppStore((s) => s.navigate);
  const activeOffers = offers.filter((o) => o.isActive);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [touchStartX, setTouchStartX] = useState<number | null>(null);

  useEffect(() => {
    if (activeOffers.length <= 1 || paused) return;
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % activeOffers.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [activeOffers.length, paused]);

  if (activeOffers.length === 0) return null;
  const safeIdx = index % activeOffers.length;
  const current = activeOffers[safeIdx];

  const handleTouchStart = (e: TouchEvent) => {
    setTouchStartX(e.touches[0]?.clientX ?? null);
  };

  const handleTouchEnd = (e: TouchEvent) => {
    if (touchStartX === null) return;
    const delta = (e.changedTouches[0]?.clientX ?? touchStartX) - touchStartX;
    if (Math.abs(delta) > 40) {
      if (delta < 0) {
        setIndex((prev) => (prev + 1) % activeOffers.length);
      } else {
        setIndex((prev) => (prev - 1 + activeOffers.length) % activeOffers.length);
      }
    }
    setTouchStartX(null);
  };

  return (
    <div
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className="relative overflow-hidden rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)]"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-7 relative aspect-[16/9] lg:aspect-auto lg:min-h-[340px] overflow-hidden">
          <MediaImage
            src={current.imageUrl}
            alt={current.title}
            fallbackTitle={current.title}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/15 to-transparent lg:hidden" />
        </div>

        <div className="lg:col-span-5 p-6 sm:p-8 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 text-xs text-[var(--text-muted)] mb-3">
              <span className="font-mono font-semibold text-[#008A47] dark:text-[#00FF88]">
                {current.discountLabel || 'Studio Offer'}
              </span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                Valid until {current.validUntil}
              </span>
            </div>
            <h3 className="text-2xl sm:text-3xl font-bold font-display text-[var(--text-primary)] mb-3 text-balance">
              {current.title}
            </h3>
            <p className="text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed mb-6">
              {current.description}
            </p>
          </div>

          <div className="flex items-center justify-between gap-4 pt-4 border-t border-[var(--border-color)]">
            <button
              type="button"
              onClick={() => navigate(current.ctaLink || '/book')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#00FF88] text-[#0A0A0F] font-semibold text-sm hover:bg-[#00CC6A] transition-colors cursor-pointer"
            >
              <span>{current.ctaText || 'Claim Offer'}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>

            {activeOffers.length > 1 && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setIndex((prev) => (prev - 1 + activeOffers.length) % activeOffers.length)
                  }
                  aria-label="Previous offer"
                  className="p-2 rounded-lg border border-[var(--border-color)] hover:bg-[var(--bg-secondary)] transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="text-xs font-mono tabular-nums text-[var(--text-muted)] px-1">
                  {safeIdx + 1}/{activeOffers.length}
                </span>
                <button
                  type="button"
                  onClick={() => setIndex((prev) => (prev + 1) % activeOffers.length)}
                  aria-label="Next offer"
                  className="p-2 rounded-lg border border-[var(--border-color)] hover:bg-[var(--bg-secondary)] transition-colors cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
