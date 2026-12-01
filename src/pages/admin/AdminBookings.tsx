import { flexRender, type SortingState } from '@tanstack/react-table';
import {
  getCoreRowModel,
  getFilteredRowModel,
  getSortedRowModel,
  legacyCreateColumnHelper,
  useLegacyTable,
  type LegacyColumnDef,
} from '@tanstack/react-table/legacy';
import { ArrowUpDown, Calendar, Columns3, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useSalonData } from '../../hooks/useSalonData';
import { rescheduleBookingAdmin, updateBookingStatusAdmin } from '../../lib/firestoreApi';
import { useAppStore } from '../../store/useAppStore';
import {
  BOOKING_STATUSES,
  formatINR,
  formatSlotTime,
  type BookingRecord,
  type BookingStatus,
} from '../../types/salon';

const columnHelper = legacyCreateColumnHelper<BookingRecord>();

export function AdminBookings() {
  const { user, allBookings, stylists } = useSalonData();
  const addToast = useAppStore((s) => s.addToast);

  const [globalFilter, setGlobalFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | BookingStatus>('ALL');
  const [stylistFilter, setStylistFilter] = useState('ALL');
  const [dateFilter, setDateFilter] = useState('');
  const [density, setDensity] = useState<'compact' | 'comfortable'>('compact');
  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnVisibility, setColumnVisibility] = useState<Record<string, boolean>>({});
  const [showColMenu, setShowColMenu] = useState(false);

  const [rescheduleTarget, setRescheduleTarget] = useState<BookingRecord | null>(null);
  const [resDate, setResDate] = useState('');
  const [resTime, setResTime] = useState('11:00');
  const [resStylistId, setResStylistId] = useState('');

  const filteredData = useMemo(() => {
    return allBookings.filter((b) => {
      if (statusFilter !== 'ALL' && b.status !== statusFilter) return false;
      if (stylistFilter !== 'ALL' && b.stylistId !== stylistFilter) return false;
      if (dateFilter && b.dateStr !== dateFilter) return false;
      return true;
    });
  }, [allBookings, statusFilter, stylistFilter, dateFilter]);

  const handleStatusChange = async (booking: BookingRecord, status: BookingStatus) => {
    if (!user) return;
    await updateBookingStatusAdmin({
      actor: user,
      bookingId: booking.id,
      status,
      customerName: booking.customerName,
    });
    addToast({
      title: `Booking ${status.toLowerCase()}`,
      description: `${booking.customerName} · ${booking.serviceName}`,
      variant: status === 'CANCELLED' || status === 'NO_SHOW' ? 'warning' : 'success',
    });
  };

  const columns = useMemo<LegacyColumnDef<BookingRecord, any>[]>(
    () => [
      columnHelper.accessor('dateStr', {
        header: 'Date & Time',
        cell: (info) => {
          const row = info.row.original;
          return (
            <div className="font-mono text-xs tabular-nums whitespace-nowrap">
              <div>{row.dateStr}</div>
              <div className="text-[var(--text-muted)]">{formatSlotTime(row.slotStartIso)}</div>
            </div>
          );
        },
      }),
      columnHelper.accessor('customerName', {
        header: 'Guest',
        cell: (info) => {
          const row = info.row.original;
          return (
            <div className="min-w-[140px]">
              <div className="font-medium text-sm">{row.customerName}</div>
              <div className="font-mono text-xs text-[var(--text-muted)]">{row.customerPhone}</div>
            </div>
          );
        },
      }),
      columnHelper.accessor('serviceName', {
        header: 'Service',
        cell: (info) => <span className="text-sm">{info.getValue()}</span>,
      }),
      columnHelper.accessor('stylistName', {
        header: 'Stylist',
        cell: (info) => <span className="text-sm whitespace-nowrap">{info.getValue()}</span>,
      }),
      columnHelper.accessor('pricePaise', {
        header: 'Amount',
        cell: (info) => (
          <span className="font-mono text-sm tabular-nums whitespace-nowrap">
            {formatINR(info.getValue())}
          </span>
        ),
      }),
      columnHelper.accessor('status', {
        header: 'Status',
        cell: (info) => {
          const status = info.getValue();
          const color =
            status === 'CONFIRMED' || status === 'COMPLETED'
              ? 'text-[#008A47] dark:text-[#00FF88]'
              : status === 'CANCELLED' || status === 'NO_SHOW'
                ? 'text-[#FF3B5C]'
                : 'text-[#FFB800]';
          return <span className={`font-mono text-xs font-semibold ${color}`}>{status}</span>;
        },
      }),
      columnHelper.display({
        id: 'actions',
        header: 'Actions',
        cell: (info) => {
          const b = info.row.original;
          return (
            <div className="flex items-center gap-1.5 whitespace-nowrap">
              {b.status === 'PENDING' && (
                <button
                  type="button"
                  onClick={() => void handleStatusChange(b, 'CONFIRMED')}
                  className="px-2.5 py-1 rounded-lg bg-[#00FF88] text-[#0A0A0F] text-xs font-semibold cursor-pointer"
                >
                  Confirm
                </button>
              )}
              {b.status === 'CONFIRMED' && (
                <button
                  type="button"
                  onClick={() => void handleStatusChange(b, 'COMPLETED')}
                  className="px-2.5 py-1 rounded-lg bg-[#00FF88] text-[#0A0A0F] text-xs font-semibold cursor-pointer"
                >
                  Complete
                </button>
              )}
              {(b.status === 'PENDING' || b.status === 'CONFIRMED') && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setRescheduleTarget(b);
                      setResDate(b.dateStr);
                      setResStylistId(b.stylistId);
                    }}
                    className="px-2.5 py-1 rounded-lg border border-[var(--border-color)] text-xs hover:border-[#00FF88] cursor-pointer"
                  >
                    Reschedule
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleStatusChange(b, 'CANCELLED')}
                    className="px-2.5 py-1 rounded-lg border border-[#FF3B5C]/40 text-[#FF3B5C] text-xs cursor-pointer"
                  >
                    Cancel
                  </button>
                </>
              )}
            </div>
          );
        },
      }),
    ],
    [user]
  );

  const table = useLegacyTable({
    data: filteredData,
    columns,
    state: { globalFilter, sorting, columnVisibility },
    onGlobalFilterChange: setGlobalFilter,
    onSortingChange: setSorting,
    onColumnVisibilityChange: setColumnVisibility,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  const handleRescheduleSubmit = async () => {
    if (!user || !rescheduleTarget || !resDate || !resTime) return;
    const sty = stylists.find((s) => s.id === resStylistId) || stylists[0];
    if (!sty) return;

    const slotStartIso = `${resDate}T${resTime}:00+05:30`;
    const durationMs =
      new Date(rescheduleTarget.slotEndIso).getTime() -
      new Date(rescheduleTarget.slotStartIso).getTime();
    const slotEndIso = new Date(new Date(slotStartIso).getTime() + Math.max(durationMs, 1800000)).toISOString();

    await rescheduleBookingAdmin({
      actor: user,
      bookingId: rescheduleTarget.id,
      dateStr: resDate,
      slotStartIso,
      slotEndIso,
      stylistId: sty.id,
      stylistName: sty.name,
    });
    addToast({ title: 'Appointment rescheduled', variant: 'success' });
    setRescheduleTarget(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold font-display">Bookings Ledger</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Filter, confirm, reschedule, or close appointments in real time.
          </p>
        </div>

        <div className="flex items-center gap-2 relative">
          <button
            type="button"
            onClick={() => setDensity((d) => (d === 'compact' ? 'comfortable' : 'compact'))}
            className="px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] text-xs font-medium cursor-pointer"
          >
            Density: {density === 'compact' ? 'Compact' : 'Relaxed'}
          </button>

          <button
            type="button"
            onClick={() => setShowColMenu((s) => !s)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] text-xs font-medium cursor-pointer"
          >
            <Columns3 className="w-3.5 h-3.5" />
            <span>Columns</span>
          </button>

          {showColMenu && (
            <div className="absolute right-0 top-11 z-30 w-44 rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] p-3 shadow-xl space-y-2">
              {table.getAllLeafColumns().map((col) => (
                <label key={col.id} className="flex items-center gap-2 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={col.getIsVisible()}
                    onChange={col.getToggleVisibilityHandler()}
                  />
                  <span className="capitalize">{col.id}</span>
                </label>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={globalFilter}
            onChange={(e) => setGlobalFilter(e.target.value)}
            placeholder="Search guest, phone, service..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] text-sm"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'ALL' | BookingStatus)}
          className="px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] text-sm"
        >
          <option value="ALL">All Statuses</option>
          {BOOKING_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>

        <select
          value={stylistFilter}
          onChange={(e) => setStylistFilter(e.target.value)}
          className="px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] text-sm"
        >
          <option value="ALL">All Stylists</option>
          {stylists.map((st) => (
            <option key={st.id} value={st.id}>
              {st.name}
            </option>
          ))}
        </select>

        <div className="relative flex items-center gap-2">
          <Calendar className="w-4 h-4 text-[var(--text-muted)] absolute left-3 pointer-events-none" />
          <input
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] text-sm font-mono"
          />
          {dateFilter && (
            <button
              type="button"
              onClick={() => setDateFilter('')}
              className="text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] shrink-0 cursor-pointer"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {/* TanStack Table v8 */}
      <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            {table.getHeaderGroups().map((hg) => (
              <tr key={hg.id} className="border-b border-[var(--border-color)] bg-[var(--bg-secondary)]">
                {hg.headers.map((header) => (
                  <th
                    key={header.id}
                    className="px-4 py-3 text-xs font-semibold text-[var(--text-muted)] whitespace-nowrap"
                  >
                    <button
                      type="button"
                      onClick={header.column.getToggleSortingHandler()}
                      className="inline-flex items-center gap-1 hover:text-[var(--text-primary)] cursor-pointer"
                    >
                      {flexRender(header.column.columnDef.header, header.getContext())}
                      {header.column.getCanSort() && <ArrowUpDown className="w-3 h-3 opacity-60" />}
                    </button>
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody className="divide-y divide-[var(--border-color)]">
            {table.getRowModel().rows.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="p-8 text-center text-sm text-[var(--text-secondary)]">
                  No bookings match your current filters.
                </td>
              </tr>
            ) : (
              table.getRowModel().rows.map((row) => (
                <tr key={row.id} className="hover:bg-[var(--bg-secondary)]/40 transition-colors">
                  {row.getVisibleCells().map((cell) => (
                    <td
                      key={cell.id}
                      className={`px-4 ${density === 'compact' ? 'py-2.5' : 'py-4'}`}
                    >
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Reschedule Modal */}
      {rescheduleTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="max-w-md w-full rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-6 space-y-4">
            <h2 className="text-lg font-bold font-display">Reschedule {rescheduleTarget.customerName}</h2>
            <div className="space-y-3">
              <div>
                <label className="block text-xs text-[var(--text-secondary)] mb-1">Date</label>
                <input
                  type="date"
                  value={resDate}
                  onChange={(e) => setResDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs text-[var(--text-secondary)] mb-1">Time (IST)</label>
                <input
                  type="time"
                  value={resTime}
                  onChange={(e) => setResTime(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs text-[var(--text-secondary)] mb-1">Stylist</label>
                <select
                  value={resStylistId}
                  onChange={(e) => setResStylistId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] text-sm"
                >
                  {stylists.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setRescheduleTarget(null)}
                className="px-4 py-2 rounded-xl border border-[var(--border-color)] text-xs cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleRescheduleSubmit()}
                className="px-4 py-2 rounded-xl bg-[#00FF88] text-[#0A0A0F] text-xs font-semibold cursor-pointer"
              >
                Save Slot
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
