import { useMemo } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useSalonData } from '../../hooks/useSalonData';
import { formatINR, getISTDateString } from '../../types/salon';

export function AdminAnalytics() {
  const { allBookings, services, stylists } = useSalonData();

  // 7-day Revenue & Bookings Trend
  const dailyTrend = useMemo(() => {
    const days: { date: string; revenueInr: number; bookings: number }[] = [];
    const now = new Date();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now.getTime() - i * 86400000);
      const dStr = getISTDateString(d);
      const matching = allBookings.filter(
        (b) => b.dateStr === dStr && b.status !== 'CANCELLED' && b.status !== 'NO_SHOW'
      );
      days.push({
        date: dStr.slice(5),
        revenueInr: Math.round(matching.reduce((s, b) => s + b.pricePaise, 0) / 100),
        bookings: matching.length,
      });
    }
    return days;
  }, [allBookings]);

  // Service Category Popularity
  const categoryBreakdown = useMemo(() => {
    const serviceCategoryMap = new Map<string, string>();
    services.forEach((s) => serviceCategoryMap.set(s.id, s.category));

    const counts: Record<string, { category: string; bookings: number; revenueInr: number }> = {
      HAIR: { category: 'Hair', bookings: 0, revenueInr: 0 },
      SKIN: { category: 'Skin', bookings: 0, revenueInr: 0 },
      NAILS: { category: 'Nails', bookings: 0, revenueInr: 0 },
      MASSAGE: { category: 'Massage', bookings: 0, revenueInr: 0 },
      PACKAGES: { category: 'Packages', bookings: 0, revenueInr: 0 },
    };

    allBookings
      .filter((b) => b.status !== 'CANCELLED')
      .forEach((b) => {
        const cat = serviceCategoryMap.get(b.serviceId) || 'HAIR';
        if (counts[cat]) {
          counts[cat].bookings += 1;
          counts[cat].revenueInr += Math.round(b.pricePaise / 100);
        }
      });

    return Object.values(counts);
  }, [allBookings, services]);

  // Stylist Commission Summary
  const stylistSummary = useMemo(() => {
    return stylists.map((st) => {
      const stBookings = allBookings.filter(
        (b) => b.stylistId === st.id && (b.status === 'CONFIRMED' || b.status === 'COMPLETED')
      );
      const grossPaise = stBookings.reduce((s, b) => s + b.pricePaise, 0);
      const payoutPaise = Math.round((grossPaise * st.commissionPct) / 100);
      return {
        id: st.id,
        name: st.name,
        bookings: stBookings.length,
        grossPaise,
        commissionPct: st.commissionPct,
        payoutPaise,
      };
    });
  }, [stylists, allBookings]);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold font-display">Studio Analytics</h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Revenue trajectory, service demand, and stylist payout ledger from live bookings.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-6">
          <h2 className="text-base font-semibold font-display mb-4">7-Day Revenue Trend (₹)</h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={dailyTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.18)" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="revenueInr"
                  stroke="#00FF88"
                  fill="rgba(0,255,136,0.18)"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-6">
          <h2 className="text-base font-semibold font-display mb-4">Bookings by Category</h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryBreakdown}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.18)" />
                <XAxis dataKey="category" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="bookings" fill="#00FF88" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] overflow-x-auto">
        <div className="px-5 py-4 border-b border-[var(--border-color)]">
          <h2 className="text-base font-semibold font-display">Stylist Commission Breakdown</h2>
        </div>
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[var(--border-color)] bg-[var(--bg-secondary)] text-xs text-[var(--text-muted)]">
              <th className="px-5 py-3">Stylist</th>
              <th className="px-5 py-3">Confirmed / Completed</th>
              <th className="px-5 py-3">Gross Revenue</th>
              <th className="px-5 py-3">Rate</th>
              <th className="px-5 py-3">Stylist Payout</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-color)] text-sm">
            {stylistSummary.map((st) => (
              <tr key={st.id}>
                <td className="px-5 py-3 font-medium">{st.name}</td>
                <td className="px-5 py-3 font-mono tabular-nums">{st.bookings}</td>
                <td className="px-5 py-3 font-mono tabular-nums">{formatINR(st.grossPaise)}</td>
                <td className="px-5 py-3 font-mono tabular-nums">{st.commissionPct}%</td>
                <td className="px-5 py-3 font-mono tabular-nums text-[#008A47] dark:text-[#00FF88]">
                  {formatINR(st.payoutPaise)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
