import { ArrowRight, Calendar, Clock, MapPin, Sparkles } from 'lucide-react';
import { MediaImage } from '../../components/MediaImage';
import { OfferCarousel } from '../../components/OfferCarousel';
import { useSalonData } from '../../hooks/useSalonData';
import { STUDIO_ASSETS } from '../../lib/seedData';
import { useAppStore } from '../../store/useAppStore';
import { computeSalonLiveStatus, formatINR } from '../../types/salon';

const CATEGORY_LABEL: Record<string, string> = {
  HAIR: 'Hair',
  SKIN: 'Skin',
  NAILS: 'Nails',
  MASSAGE: 'Massage',
  PACKAGES: 'Packages',
};

const TESTIMONIALS = [
  {
    name: 'Siddharth Urs',
    role: 'Architect, Jayalakshmipuram',
    quote: 'Booked a 45-minute precision cut before a site presentation. Zero waiting, calm acoustics, and the texture held for six weeks.',
  },
  {
    name: 'Nandini Hegde',
    role: 'Product Designer, Gokulam',
    quote: 'The Gua Sha barrier facial and head spa feel like an hour outside Mysore traffic. Transparent pricing and instant slot tokens.',
  },
  {
    name: 'Vikramaditya Joshi',
    role: 'Founder, Kuvempunagar',
    quote: 'Finally a unisex studio in Mysore where fades, skin care, and BIAB nails are treated with the same architectural precision.',
  },
];

export function HomePage() {
  const { settings, services, offers, stylists } = useSalonData();
  const navigate = useAppStore((s) => s.navigate);
  const updateBookingDraft = useAppStore((s) => s.updateBookingDraft);

  const activeServices = services.filter((s) => s.isActive);
  const featuredServices = activeServices.slice(0, 6);
  const liveStatus = computeSalonLiveStatus(settings);

  const handleBookService = (serviceId: string) => {
    updateBookingDraft({ serviceId, step: 2, stylistId: '', slotStartIso: '' });
    navigate('/book');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-16 sm:space-y-24">
      {/* 1. Split Hero + 4-Column Studio Snapshot Row */}
      <section className="space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-between py-2">
            <div>
              <p className="text-xs font-medium tracking-wide text-[var(--text-muted)] mb-4">
                Saraswathipuram, Mysore · Unisex Hair, Skin &amp; Nails
              </p>
              <h1
                className="font-display font-bold tracking-tight text-[var(--text-primary)] text-balance mb-5"
                style={{ fontSize: 'clamp(2.35rem, 4.2vw, 3.85rem)', lineHeight: 1.06 }}
              >
                Unplug from the noise. Step into sharp craft.
              </h1>
              <p className="text-base sm:text-lg text-[var(--text-secondary)] max-w-xl leading-relaxed mb-8">
                {settings.tagline} Reserve your chair in four quick steps with transparent studio pricing and real-time stylist availability.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => navigate('/book')}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#00FF88] text-[#0A0A0F] font-semibold text-sm hover:bg-[#00CC6A] active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Book Appointment</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => navigate('/services')}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] text-[var(--text-primary)] font-medium text-sm hover:border-[#00FF88]/50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Explore Services</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative h-full min-h-[280px] sm:min-h-[380px] rounded-2xl overflow-hidden border border-[var(--border-color)]">
              <MediaImage
                src={STUDIO_ASSETS.heroSalon}
                alt="Offline The Unisex Salon reception and L'Oréal Professionnel display in Mysore"
                fallbackTitle="OFFLINE The Unisex Salon"
                loading="eager"
                className="w-full h-full lg:h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent pointer-events-none" />
              <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between text-xs text-[#FFF8F0]">
                <span className="font-medium">
                  {liveStatus.label} · Wed–Mon {settings.openTime}–{settings.closeTime} IST
                </span>
                <span className="font-mono opacity-85">Tue Closed</span>
              </div>
            </div>
          </div>
        </div>

        {/* 4-column Snapshot Strip below Hero Split */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 pt-2">
          <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] p-4">
            <div className="flex items-center gap-2 text-xs text-[var(--text-muted)] mb-1">
              <Clock className="w-3.5 h-3.5 text-[#008A47] dark:text-[#00FF88]" aria-hidden="true" />
              <span>Wed–Mon · Tue Closed</span>
            </div>
            <p className="font-mono text-base font-semibold tabular-nums">
              {settings.openTime} – {settings.closeTime}
            </p>
          </div>

          <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] p-4">
            <div className="flex items-center gap-2 text-xs text-[var(--text-muted)] mb-1">
              <Sparkles className="w-3.5 h-3.5 text-[#008A47] dark:text-[#00FF88]" aria-hidden="true" />
              <span>Active Menu</span>
            </div>
            <p className="font-mono text-base font-semibold tabular-nums">
              {activeServices.length} Services · {stylists.filter((s) => s.isActive).length} Stylists
            </p>
          </div>

          <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] p-4">
            <div className="flex items-center gap-2 text-xs text-[var(--text-muted)] mb-1">
              <Calendar className="w-3.5 h-3.5 text-[#008A47] dark:text-[#00FF88]" aria-hidden="true" />
              <span>Booking Confirmation</span>
            </div>
            <p className="font-mono text-base font-semibold">Instant Digital Pass</p>
          </div>

          <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] p-4">
            <div className="flex items-center gap-2 text-xs text-[var(--text-muted)] mb-1">
              <MapPin className="w-3.5 h-3.5 text-[#008A47] dark:text-[#00FF88]" aria-hidden="true" />
              <span>Location</span>
            </div>
            <p className="font-medium text-sm truncate">Saraswathipuram, Mysore</p>
          </div>
        </div>
      </section>

      {/* 2. Active Offers Carousel */}
      <section className="space-y-6">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-xs text-[var(--text-muted)] mb-1">Seasonal Campaigns</p>
            <h2 className="text-2xl sm:text-3xl font-bold font-display">Active Studio Offers</h2>
          </div>
          <button
            type="button"
            onClick={() => navigate('/offers')}
            className="text-sm font-medium text-[#008A47] dark:text-[#00FF88] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            View all offers
          </button>
        </div>
        <OfferCarousel offers={offers} />
      </section>

      {/* 3. Featured Services Grid */}
      <section className="space-y-6">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-xs text-[var(--text-muted)] mb-1">Curated Service Menu</p>
            <h2 className="text-2xl sm:text-3xl font-bold font-display">Signature Treatments</h2>
          </div>
          <button
            type="button"
            onClick={() => navigate('/services')}
            className="text-sm font-medium text-[#008A47] dark:text-[#00FF88] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            Full menu ({activeServices.length})
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {featuredServices.map((service) => {
            const hasDiscount =
              service.offerPricePaise != null && service.offerPricePaise < service.basePricePaise;
            return (
              <article
                key={service.id}
                className="group rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] overflow-hidden flex flex-col justify-between transition-transform duration-200 hover:-translate-y-0.5"
              >
                <div>
                  <div className="aspect-[4/3] overflow-hidden bg-[var(--bg-secondary)]">
                    <MediaImage
                      src={service.imageUrl}
                      alt={service.name}
                      fallbackTitle={service.name}
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  </div>
                  <div className="p-5">
                    <div className="flex items-center gap-2 text-xs text-[var(--text-muted)] mb-2">
                      <span>{CATEGORY_LABEL[service.category] || service.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{service.durationMins} min</span>
                    </div>
                    <h3 className="text-lg font-semibold font-display text-[var(--text-primary)] mb-2">
                      {service.name}
                    </h3>
                    <p className="text-sm text-[var(--text-secondary)] line-clamp-2 leading-relaxed">
                      {service.description}
                    </p>
                  </div>
                </div>

                <div className="px-5 pb-5 pt-3 border-t border-[var(--border-color)] flex items-center justify-between gap-3">
                  <div className="flex items-baseline gap-2">
                    <span className="font-mono text-base font-semibold tabular-nums text-[var(--text-primary)]">
                      {formatINR(hasDiscount ? service.offerPricePaise! : service.basePricePaise)}
                    </span>
                    {hasDiscount && (
                      <span className="font-mono text-xs line-through tabular-nums text-[var(--text-muted)]">
                        {formatINR(service.basePricePaise)}
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleBookService(service.id)}
                    className="px-4 py-2 rounded-lg bg-[var(--bg-secondary)] hover:bg-[#00FF88] hover:text-[#0A0A0F] text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Book
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* 4. Mysore Studio Proof & Client Notes */}
      <section className="space-y-6">
        <div className="max-w-2xl">
          <p className="text-xs text-[var(--text-muted)] mb-1">Client Perspectives</p>
          <h2 className="text-2xl sm:text-3xl font-bold font-display text-balance">
            Built for Mysore regulars who care about time and detail
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {TESTIMONIALS.map((item) => (
            <blockquote
              key={item.name}
              className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-6 flex flex-col justify-between"
            >
              <p className="text-sm text-[var(--text-secondary)] leading-relaxed mb-6">
                &ldquo;{item.quote}&rdquo;
              </p>
              <footer className="pt-4 border-t border-[var(--border-color)]">
                <p className="text-sm font-semibold text-[var(--text-primary)]">{item.name}</p>
                <p className="text-xs text-[var(--text-muted)] mt-0.5">{item.role}</p>
              </footer>
            </blockquote>
          ))}
        </div>
      </section>
    </div>
  );
}
