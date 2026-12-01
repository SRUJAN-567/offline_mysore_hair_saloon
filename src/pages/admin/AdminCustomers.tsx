import { flexRender, type SortingState } from '@tanstack/react-table';
import {
  getCoreRowModel,
  getFilteredRowModel,
  getSortedRowModel,
  legacyCreateColumnHelper,
  useLegacyTable,
  type LegacyColumnDef,
} from '@tanstack/react-table/legacy';
import { Ban, CheckCircle2, Download, History, Search, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useSalonData } from '../../hooks/useSalonData';
import { toggleCustomerBanAdmin } from '../../lib/firestoreApi';
import { useAppStore } from '../../store/useAppStore';
import { formatINR, formatSlotTime, type CustomerProfile } from '../../types/salon';

interface CustomerRow extends CustomerProfile {
  bookingCount: number;
  totalSpentPaise: number;
}

const columnHelper = legacyCreateColumnHelper<CustomerRow>();

export function AdminCustomers() {
  const { user, allCustomers, allBookings } = useSalonData();
  const addToast = useAppStore((s) => s.addToast);

  const [globalFilter, setGlobalFilter] = useState('');
  const [sorting, setSorting] = useState<SortingState>([]);
  const [historyCustomer, setHistoryCustomer] = useState<CustomerRow | null>(null);
  const [banTarget, setBanTarget] = useState<CustomerRow | null>(null);
  const [banReason, setBanReason] = useState('Repeated no-shows');

  const rows: CustomerRow[] = useMemo(() => {
    return allCustomers.map((c) => {
      const custBookings = allBookings.filter((b) => b.userId === c.uid);
      const totalSpentPaise = custBookings
        .filter((b) => b.status === 'CONFIRMED' || b.status === 'COMPLETED')
        .reduce((sum, b) => sum + b.pricePaise, 0);
      return {
        ...c,
        bookingCount: custBookings.length,
        totalSpentPaise,
      };
    });
  }, [allCustomers, allBookings]);

  const handleToggleBan = async (customer: CustomerRow, nextBan: boolean, reason: string) => {
    if (!user) return;
    await toggleCustomerBanAdmin({
      actor: user,
      customer,
      isBanned: nextBan,
      banReason: reason,
    });
    addToast({
      title: nextBan ? `Banned ${customer.name}` : `Unbanned ${customer.name}`,
      description: nextBan ? 'Customer blocked in real time.' : 'Booking access restored.',
      variant: nextBan ? 'warning' : 'success',
    });
    setBanTarget(null);
  };

  const handleExportCSV = () => {
    const header = ['Name', 'Email', 'Phone', 'Bookings', 'TotalSpentINR', 'Status', 'BanReason'];
    const csvRows = rows.map((r) => [
      `"${r.name.replace(/"/g, '""')}"`,
      `"${r.email.replace(/"/g, '""')}"`,
      `"${(r.phone || '').replace(/"/g, '""')}"`,
      String(r.bookingCount),
      String(Math.round(r.totalSpentPaise / 100)),
      r.isBanned ? 'BANNED' : 'ACTIVE',
      `"${(r.banReason || '').replace(/"/g, '""')}"`,
    ]);
    const csv = [header.join(','), ...csvRows.map((c) => c.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'offline-mysore-customers.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const columns = useMemo<LegacyColumnDef<CustomerRow, any>[]>(
    () => [
      columnHelper.accessor('name', {
        header: 'Guest',
        cell: (info) => {
          const r = info.row.original;
          return (
            <div>
              <div className="font-semibold text-sm">{r.name}</div>
              <div className="text-xs text-[var(--text-muted)]">{r.email}</div>
            </div>
          );
        },
      }),
      columnHelper.accessor('phone', {
        header: 'Phone',
        cell: (info) => (
          <span className="font-mono text-xs tabular-nums">{info.getValue() || '—'}</span>
        ),
      }),
      columnHelper.accessor('bookingCount', {
        header: 'Visits',
        cell: (info) => (
          <span className="font-mono text-sm tabular-nums">{info.getValue()}</span>
        ),
      }),
      columnHelper.accessor('totalSpentPaise', {
        header: 'Lifetime Value',
        cell: (info) => (
          <span className="font-mono text-sm tabular-nums">{formatINR(info.getValue())}</span>
        ),
      }),
      columnHelper.accessor('isBanned', {
        header: 'Access',
        cell: (info) => {
          const banned = info.getValue();
          return (
            <span className={`font-mono text-xs font-semibold ${banned ? 'text-[#FF3B5C]' : 'text-[#008A47] dark:text-[#00FF88]'}`}>
              {banned ? 'BANNED' : 'ACTIVE'}
            </span>
          );
        },
      }),
      columnHelper.display({
        id: 'actions',
        header: 'Actions',
        cell: (info) => {
          const r = info.row.original;
          return (
            <div className="flex items-center gap-2 whitespace-nowrap">
              <button
                type="button"
                onClick={() => setHistoryCustomer(r)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[var(--border-color)] text-xs hover:border-[#00FF88] cursor-pointer"
              >
                <History className="w-3 h-3" />
                <span>History</span>
              </button>
              {r.isBanned ? (
                <button
                  type="button"
                  onClick={() => void handleToggleBan(r, false, '')}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#00FF88] text-[#0A0A0F] text-xs font-semibold cursor-pointer"
                >
                  <CheckCircle2 className="w-3 h-3" />
                  <span>Unban</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setBanTarget(r);
                    setBanReason('Repeated no-shows');
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#FF3B5C]/40 text-[#FF3B5C] text-xs font-semibold hover:bg-[#FF3B5C]/10 cursor-pointer"
                >
                  <Ban className="w-3 h-3" />
                  <span>Ban</span>
                </button>
              )}
            </div>
          );
        },
      }),
    ],
    [user]
  );

  const table = useLegacyTable({
    data: rows,
    columns,
    state: { globalFilter, sorting },
    onGlobalFilterChange: setGlobalFilter,
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  const historyBookings = useMemo(() => {
    if (!historyCustomer) return [];
    return allBookings.filter((b) => b.userId === historyCustomer.uid);
  }, [historyCustomer, allBookings]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold font-display">Customers &amp; Access Control</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Search guests, inspect visit history, export CSV, or toggle real-time studio bans.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportCSV}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] text-xs font-semibold hover:border-[#00FF88] whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="w-4 h-4" />
          <span>Export CSV</span>
        </button>
      </div>

      <div className="relative max-w-sm">
        <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          type="search"
          value={globalFilter}
          onChange={(e) => setGlobalFilter(e.target.value)}
          placeholder="Search name, email, phone..."
          className="w-full pl-9 pr-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] text-sm"
        />
      </div>

      <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            {table.getHeaderGroups().map((hg) => (
              <tr key={hg.id} className="border-b border-[var(--border-color)] bg-[var(--bg-secondary)]">
                {hg.headers.map((header) => (
                  <th key={header.id} className="px-4 py-3 text-xs font-semibold text-[var(--text-muted)]">
                    {flexRender(header.column.columnDef.header, header.getContext())}
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody className="divide-y divide-[var(--border-color)]">
            {table.getRowModel().rows.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="p-8 text-center text-sm text-[var(--text-secondary)]">
                  No customer profiles synced yet.
                </td>
              </tr>
            ) : (
              table.getRowModel().rows.map((row) => (
                <tr key={row.id} className="hover:bg-[var(--bg-secondary)]/40">
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id} className="px-4 py-3">
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Ban Confirmation Modal */}
      {banTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="max-w-md w-full rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-6 space-y-4">
            <h2 className="text-lg font-bold font-display text-[#FF3B5C]">
              Ban {banTarget.name}?
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              If online, they will receive an instant notification and be blocked from creating new reservations.
            </p>
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">Reason</label>
              <input
                type="text"
                value={banReason}
                onChange={(e) => setBanReason(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] text-sm"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setBanTarget(null)}
                className="px-4 py-2 rounded-xl border border-[var(--border-color)] text-xs cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleToggleBan(banTarget, true, banReason)}
                className="px-4 py-2 rounded-xl bg-[#FF3B5C] text-white text-xs font-semibold cursor-pointer"
              >
                Confirm Ban
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Customer History Drawer */}
      {historyCustomer && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-md bg-[var(--bg-card)] border-l border-[var(--border-color)] h-full p-6 overflow-y-auto space-y-5">
            <div className="flex items-center justify-between border-b border-[var(--border-color)] pb-4">
              <div>
                <h2 className="text-lg font-bold font-display">{historyCustomer.name}</h2>
                <p className="text-xs text-[var(--text-muted)]">{historyCustomer.email}</p>
              </div>
              <button type="button" onClick={() => setHistoryCustomer(null)} className="p-1.5">
                <X className="w-4 h-4" />
              </button>
            </div>

            {historyBookings.length === 0 ? (
              <p className="text-sm text-[var(--text-secondary)]">No bookings recorded yet.</p>
            ) : (
              <div className="space-y-3">
                {historyBookings.map((b) => (
                  <div
                    key={b.id}
                    className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] p-4 text-xs space-y-1"
                  >
                    <div className="flex justify-between font-mono">
                      <span>{b.dateStr} · {formatSlotTime(b.slotStartIso)}</span>
                      <span className="font-semibold">{b.status}</span>
                    </div>
                    <p className="text-sm font-semibold">{b.serviceName}</p>
                    <p className="text-[var(--text-secondary)]">
                      Stylist: {b.stylistName} · {formatINR(b.pricePaise)}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
