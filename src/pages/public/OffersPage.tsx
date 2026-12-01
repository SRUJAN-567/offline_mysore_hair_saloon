import { ArrowRight } from 'lucide-react';
import { MediaImage } from '../../components/MediaImage';
import { OfferCarousel } from '../../components/OfferCarousel';
import { useSalonData } from '../../hooks/useSalonData';
import { useAppStore } from '../../store/useAppStore';

export function OffersPage() {
  const { offers } = useSalonData();
  const navigate = useAppStore((s) => s.navigate);
  const activeOffers = offers.filter((o) => o.isActive);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-10">
      <div className="max-w-2xl">
        <p className="text-xs text-[var(--text-muted)] mb-1">Promotions &amp; Packages</p>
        <h1 className="text-3xl sm:text-4xl font-bold font-display mb-3">
          Active Studio Offers
        </h1>
        <p className="text-sm sm:text-base text-[var(--text-secondary)]">
          Limited seasonal pricing and curated service bundles updated directly by our Mysore studio desk.
        </p>
      </div>

      <OfferCarousel offers={offers} />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {activeOffers.map((offer) => (
          <article
            key={offer.id}
            className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] overflow-hidden flex flex-col justify-between"
          >
            <div>
              <div className="aspect-[16/9] overflow-hidden bg-[var(--bg-secondary)]">
                <MediaImage
                  src={offer.imageUrl}
                  alt={offer.title}
                  fallbackTitle={offer.title}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-5">
                <div className="flex items-center gap-2 text-xs text-[var(--text-muted)] mb-2">
                  <span className="font-mono font-semibold text-[#008A47] dark:text-[#00FF88]">
                    {offer.discountLabel || 'Special'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">Until {offer.validUntil}</span>
                </div>
                <h2 className="text-lg font-semibold font-display mb-2">{offer.title}</h2>
                <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                  {offer.description}
                </p>
              </div>
            </div>
            <div className="px-5 pb-5 pt-3 border-t border-[var(--border-color)]">
              <button
                type="button"
                onClick={() => navigate(offer.ctaLink || '/book')}
                className="inline-flex items-center gap-2 text-sm font-semibold text-[#008A47] dark:text-[#00FF88] hover:underline cursor-pointer"
              >
                <span>{offer.ctaText || 'Claim Offer'}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
