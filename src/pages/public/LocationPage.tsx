import { Clock, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { useSalonData } from '../../hooks/useSalonData';
import { computeSalonLiveStatus } from '../../types/salon';

export function LocationPage() {
  const { settings } = useSalonData();
  const status = computeSalonLiveStatus(settings);
  const digits = settings.whatsapp.replace(/[^\d]/g, '');
  const waHref = `https://wa.me/${digits}?text=${encodeURIComponent(
    `Hi ${settings.name} Mysore, I'd like directions or walk-in availability.`
  )}`;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-10">
      <div className="max-w-2xl">
        <p className="text-xs text-[var(--text-muted)] mb-1">Find Us in Mysore</p>
        <h1 className="text-3xl sm:text-4xl font-bold font-display mb-3">
          Visit OFFLINE Saraswathipuram
        </h1>
        <p className="text-sm sm:text-base text-[var(--text-secondary)]">
          Steps away from Kukkarahalli Lake. Two-wheeler and car parking available along 12th Main Road.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <div className="lg:col-span-5 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-6 sm:p-8 flex flex-col justify-between space-y-6">
          <div className="space-y-5">
            <div>
              <p className="text-xs text-[var(--text-muted)] mb-1">Live Studio Desk</p>
              <p className="text-sm font-semibold">
                <span className={status.isCurrentlyOpen ? 'text-[#008A47] dark:text-[#00FF88]' : 'text-[#FF3B5C]'}>
                  {status.label}
                </span>{' '}
                · {status.detail}
              </p>
            </div>

            <div className="pt-4 border-t border-[var(--border-color)] space-y-3 text-sm">
              <div className="flex items-start gap-3">
                <MapPin className="w-4 h-4 text-[#008A47] dark:text-[#00FF88] mt-0.5 shrink-0" />
                <span>{settings.address}</span>
              </div>
              <div className="flex items-start gap-3">
                <Clock className="w-4 h-4 text-[#008A47] dark:text-[#00FF88] mt-0.5 shrink-0" />
                <div className="font-mono tabular-nums space-y-0.5">
                  <div>Wed – Mon · {settings.openTime} – {settings.closeTime} IST</div>
                  <div className="text-xs text-[#FF3B5C]">Tuesday · Closed</div>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Phone className="w-4 h-4 text-[#008A47] dark:text-[#00FF88] shrink-0" />
                <a href={`tel:${settings.phone}`} className="font-mono hover:underline">
                  {settings.phone}
                </a>
              </div>
              <div className="flex items-center gap-3">
                <Mail className="w-4 h-4 text-[#008A47] dark:text-[#00FF88] shrink-0" />
                <a href={`mailto:${settings.email}`} className="hover:underline">
                  {settings.email}
                </a>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-[var(--border-color)]">
            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#00FF88] text-[#0A0A0F] font-semibold text-sm hover:bg-[#00CC6A] transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              <span>WhatsApp Studio</span>
            </a>
            <a
              href="https://www.openstreetmap.org/?mlat=12.3025&mlon=76.6345#map=16/12.3025/76.6345"
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2.5 rounded-xl border border-[var(--border-color)] text-sm font-medium hover:border-[#00FF88]"
            >
              Open Map Directions
            </a>
          </div>
        </div>

        <div className="lg:col-span-7 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] overflow-hidden min-h-[340px]">
          <iframe
            title="OFFLINE Unisex Saloon Mysore Map"
            src="https://www.openstreetmap.org/export/embed.html?bbox=76.6265%2C12.2975%2C76.6425%2C12.3075&layer=mapnik&marker=12.3025%2C76.6345"
            className="w-full h-full min-h-[340px] border-0"
            loading="lazy"
          />
        </div>
      </div>
    </div>
  );
}
