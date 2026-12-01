import { CheckCircle2, Power } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useSalonData } from '../../hooks/useSalonData';
import { updateBookingStatusAdmin, updateSalonSettingsAdmin } from '../../lib/firestoreApi';
import { useAppStore } from '../../store/useAppStore';
import { formatINR, formatSlotTime, getISTDateString } from '../../types/salon';

export function AdminDashboard() {
  const { user, settings, allBookings, services, stylists, auditLogs } = useSalonData();
  const navigate = useAppStore((s) => s.navigate);
  const addToast = useAppStore((s) => s.addToast);
  const [togglingOpen, setTogglingOpen] = useState(false);

  const todayStr = getISTDateString();

  const metrics = useMemo(() => {
    const todays = allBookings.filter((b) => b.dateStr === todayStr);
    const activeTodays = todays.filter(
      (b) => b.status !== 'CANCELLED' && b.status !== 'NO_SHOW'
    );
    const todayRevenuePaise = activeTodays.reduce((sum, b) => sum + b.pricePaise, 0);
    const totalRevenuePaise = allBookings
      .filter((b) => b.status === 'CONFIRMED' || b.status === 'COMPLETED')
      .reduce((sum, b) => sum + b.pricePaise, 0);
    const pendingCount = allBookings.filter((b) => b.status === 'PENDING').length;

    const activeStylistCount = Math.max(stylists.filter((s) => s.isActive).length, 1);
    const dailyCapacitySlots = activeStylistCount * 16;
    const occupancyPct = Math.min(
      100,
      Math.round((activeTodays.length / dailyCapacitySlots) * 100)
    );

    return {
      todayCount: todays.length,
      todayRevenuePaise,
      totalRevenuePaise,
      pendingCount,
      occupancyPct,
      activeServicesCount: services.filter((s) => s.isActive).length,
    };
  }, [allBookings, todayStr, stylists, services]);

  const handleToggleOpen = async () => {
    if (!user) return;
    setTogglingOpen(true);
    try {
      await updateSalonSettingsAdmin({
        actor: user,
        data: {
          name: settings.name,
          tagline: settings.tagline,
          address: settings.address,
          city: settings.city,
          phone: settings.phone,
          whatsapp: settings.whatsapp,
          email: settings.email,
          openTime: settings.openTime,
          closeTime: settings.closeTime,
          timezone: settings.timezone,
          isOpen: !settings.isOpen,
          holidays: settings.holidays,
          bookingLeadMins: settings.bookingLeadMins,
        },
      });
      addToast({
        title: !settings.isOpen ? 'Studio marked OPEN' : 'Studio marked CLOSED',
        description: 'Live status banner updated across all visitor screens.',
        variant: 'info',
      });
    } finally {
      setTogglingOpen(false);
    }
  };

  const recentQueue = allBookings.slice(0, 6);

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold font-display">Studio Overview</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Real-time bookings, studio occupancy, and operational controls for Mysore.
          </p>
        </div>

        <button
          type="button"
          disabled={togglingOpen}
          onClick={() => void handleToggleOpen()}
          className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            settings.isOpen
              ? 'border-[#00FF88]/50 bg-[#0D1A14] text-[#00FF88]'
              : 'border-[#FF3B5C]/50 bg-[#281018] text-[#FF3B5C]'
          }`}
        >
          <Power className="w-3.5 h-3.5" />
          <span>{settings.isOpen ? 'Studio Live: OPEN' : 'Studio Paused: CLOSED'}</span>
        </button>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5">
          <p className="text-xs text-[var(--text-muted)] mb-2">Today&apos;s Bookings</p>
          <p className="font-mono text-3xl font-bold tabular-nums">{metrics.todayCount}</p>
          <p className="text-xs text-[var(--text-secondary)] mt-2 tabular-nums">
            {metrics.pendingCount} awaiting confirmation
          </p>
        </div>

        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5">
          <p className="text-xs text-[var(--text-muted)] mb-2">Today&apos;s Scheduled Revenue</p>
          <p className="font-mono text-3xl font-bold tabular-nums text-[#008A47] dark:text-[#00FF88]">
            {formatINR(metrics.todayRevenuePaise)}
          </p>
          <p className="text-xs text-[var(--text-secondary)] mt-2 tabular-nums">
            Confirmed total: {formatINR(metrics.totalRevenuePaise)}
          </p>
        </div>

        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5">
          <p className="text-xs text-[var(--text-muted)] mb-2">Chair Occupancy Today</p>
          <p className="font-mono text-3xl font-bold tabular-nums">{metrics.occupancyPct}%</p>
          <p className="text-xs text-[var(--text-secondary)] mt-2">
            Across {stylists.filter((s) => s.isActive).length} active stylists
          </p>
        </div>

        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5">
          <p className="text-xs text-[var(--text-muted)] mb-2">Published Catalog</p>
          <p className="font-mono text-3xl font-bold tabular-nums">{metrics.activeServicesCount}</p>
          <p className="text-xs text-[var(--text-secondary)] mt-2">Active services on menu</p>
        </div>
      </div>

      {/* Bookings Queue + Recent Audit Logs */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] overflow-hidden">
          <div className="px-5 py-4 border-b border-[var(--border-color)] flex items-center justify-between">
            <h2 className="text-base font-semibold font-display">Live Appointment Queue</h2>
            <button
              type="button"
              onClick={() => navigate('/admin/bookings')}
              className="text-xs font-medium text-[#008A47] dark:text-[#00FF88] hover:underline cursor-pointer"
            >
              Manage all
            </button>
          </div>

          {recentQueue.length === 0 ? (
            <div className="p-8 text-center text-sm text-[var(--text-secondary)]">
              No appointments booked yet. Reservations from guests will appear here in real time.
            </div>
          ) : (
            <div className="divide-y divide-[var(--border-color)]">
              {recentQueue.map((b) => (
                <div
                  key={b.id}
                  className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
                      <span className="font-mono tabular-nums">{b.dateStr}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{formatSlotTime(b.slotStartIso)}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono font-semibold">{b.status}</span>
                    </div>
                    <p className="text-sm font-semibold truncate mt-0.5">
                      {b.customerName} — {b.serviceName}
                    </p>
                    <p className="text-xs text-[var(--text-secondary)]">
                      Stylist: {b.stylistName} · <span className="font-mono tabular-nums">{formatINR(b.pricePaise)}</span>
                    </p>
                  </div>

                  {b.status === 'PENDING' && user && (
                    <button
                      type="button"
                      onClick={() =>
                        void updateBookingStatusAdmin({
                          actor: user,
                          bookingId: b.id,
                          status: 'CONFIRMED',
                          customerName: b.customerName,
                        })
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#00FF88] text-[#0A0A0F] text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Confirm</span>
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="lg:col-span-5 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] overflow-hidden">
          <div className="px-5 py-4 border-b border-[var(--border-color)] flex items-center justify-between">
            <h2 className="text-base font-semibold font-display">Audit Trail</h2>
            <span className="text-xs text-[var(--text-muted)]">Immutable log</span>
          </div>

          {auditLogs.length === 0 ? (
            <div className="p-8 text-center text-sm text-[var(--text-secondary)]">
              Administrative changes will be recorded here automatically.
            </div>
          ) : (
            <div className="divide-y divide-[var(--border-color)] max-h-[360px] overflow-y-auto">
              {auditLogs.slice(0, 10).map((log) => (
                <div key={log.id} className="px-5 py-3 text-xs">
                  <p className="font-mono font-semibold text-[#008A47] dark:text-[#00FF88]">
                    {log.action}
                  </p>
                  <p className="text-[var(--text-primary)] mt-0.5">{log.summary}</p>
                  <p className="text-[var(--text-muted)] mt-0.5">{log.actorEmail}</p>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
