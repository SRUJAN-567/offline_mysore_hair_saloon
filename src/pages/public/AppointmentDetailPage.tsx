import { Calendar, Check, Clock, Copy, LogIn, MapPin, XCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import { useSalonData } from '../../hooks/useSalonData';
import { db } from '../../lib/firebase';
import { cancelOwnBookingAtomic } from '../../lib/firestoreApi';
import { useAppStore } from '../../store/useAppStore';
import {
  formatDateHuman,
  formatINR,
  formatSlotTime,
  type BookingRecord,
} from '../../types/salon';

export function AppointmentDetailPage({ token }: { token?: string }) {
  const { user, myBookings, settings, signInWithGoogle } = useSalonData();
  const navigate = useAppStore((s) => s.navigate);
  const addToast = useAppStore((s) => s.addToast);

  const [focusedBooking, setFocusedBooking] = useState<BookingRecord | null>(null);
  const [loadingToken, setLoadingToken] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!token) {
      setFocusedBooking(null);
      return;
    }
    const fromMine = myBookings.find((b) => b.token === token || b.id === token);
    if (fromMine) {
      setFocusedBooking(fromMine);
      return;
    }
    if (!user) return;
    setLoadingToken(true);
    getDoc(doc(db, 'bookings', token))
      .then((snap) => {
        if (snap.exists()) {
          setFocusedBooking({ id: snap.id, ...(snap.data() as Omit<BookingRecord, 'id'>) });
        } else {
          setFocusedBooking(null);
        }
      })
      .catch(() => setFocusedBooking(null))
      .finally(() => setLoadingToken(false));
  }, [token, myBookings, user]);

  const handleCopyLink = async (tok: string) => {
    const url = `${window.location.origin}/appointments/${tok}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handleCancel = async (tok: string) => {
    setCancelling(true);
    try {
      await cancelOwnBookingAtomic(tok);
      setConfirmCancel(false);
      addToast({
        title: 'Appointment cancelled',
        description: 'Your time slot has been released.',
        variant: 'info',
      });
    } catch (error) {
      addToast({
        title: 'Could not cancel booking',
        description: error instanceof Error ? error.message : 'Please call the studio desk.',
        variant: 'error',
      });
    } finally {
      setCancelling(false);
    }
  };

  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-4 sm:px-6 py-16 text-center">
        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-8 space-y-4">
          <h1 className="text-2xl font-bold font-display">Sign in to view your pass</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Appointment passes protect your contact details. Sign in with the Google account used to reserve your chair.
          </p>
          <button
            type="button"
            onClick={() => void signInWithGoogle()}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#00FF88] text-[#0A0A0F] font-semibold text-sm hover:bg-[#00CC6A] cursor-pointer"
          >
            <LogIn className="w-4 h-4" />
            <span>Continue with Google</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs text-[var(--text-muted)] mb-1">Digital Studio Pass</p>
          <h1 className="text-3xl font-bold font-display">
            {token ? 'Appointment Pass' : 'My Appointments'}
          </h1>
        </div>
        <button
          type="button"
          onClick={() => navigate('/book')}
          className="px-4 py-2.5 rounded-xl bg-[#00FF88] text-[#0A0A0F] font-semibold text-xs hover:bg-[#00CC6A] whitespace-nowrap shrink-0 cursor-pointer"
        >
          Book Another Slot
        </button>
      </div>

      {token && loadingToken && (
        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-8 text-sm text-[var(--text-secondary)]">
          Loading booking pass...
        </div>
      )}

      {token && !loadingToken && focusedBooking && (
        <section className="rounded-2xl border border-[#00FF88]/40 bg-[var(--bg-card)] p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[var(--border-color)]">
            <div>
              <p className="font-mono text-xs text-[var(--text-muted)] mb-1">
                PASS · {focusedBooking.token}
              </p>
              <h2 className="text-2xl font-bold font-display">{focusedBooking.serviceName}</h2>
              <p className="text-sm text-[var(--text-secondary)] mt-0.5">
                with {focusedBooking.stylistName}
              </p>
            </div>
            <div className="text-left sm:text-right">
              <span
                className={`text-xs font-mono font-semibold ${
                  focusedBooking.status === 'CONFIRMED' || focusedBooking.status === 'COMPLETED'
                    ? 'text-[#008A47] dark:text-[#00FF88]'
                    : focusedBooking.status === 'CANCELLED' || focusedBooking.status === 'NO_SHOW'
                      ? 'text-[#FF3B5C]'
                      : 'text-[#FFB800]'
                }`}
              >
                {focusedBooking.status}
              </span>
              <p className="font-mono text-xl font-bold tabular-nums mt-1">
                {formatINR(focusedBooking.pricePaise)}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
            <div>
              <p className="text-xs text-[var(--text-muted)] flex items-center gap-1.5 mb-1">
                <Calendar className="w-3.5 h-3.5" /> Date
              </p>
              <p className="font-medium">{formatDateHuman(focusedBooking.dateStr)}</p>
            </div>
            <div>
              <p className="text-xs text-[var(--text-muted)] flex items-center gap-1.5 mb-1">
                <Clock className="w-3.5 h-3.5" /> Time (IST)
              </p>
              <p className="font-mono tabular-nums">{formatSlotTime(focusedBooking.slotStartIso)}</p>
            </div>
            <div>
              <p className="text-xs text-[var(--text-muted)] flex items-center gap-1.5 mb-1">
                <MapPin className="w-3.5 h-3.5" /> Studio
              </p>
              <p className="font-medium truncate">{settings.address}</p>
            </div>
          </div>

          {focusedBooking.notes && (
            <p className="text-xs text-[var(--text-secondary)] pt-2 border-t border-[var(--border-color)]">
              Notes: {focusedBooking.notes}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[var(--border-color)]">
            <button
              type="button"
              onClick={() => void handleCopyLink(focusedBooking.token)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[var(--border-color)] text-xs font-medium hover:bg-[var(--bg-secondary)] cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-[#00FF88]" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Link Copied' : 'Copy Pass Link'}</span>
            </button>

            {(focusedBooking.status === 'PENDING' || focusedBooking.status === 'CONFIRMED') && (
              <div>
                {!confirmCancel ? (
                  <button
                    type="button"
                    onClick={() => setConfirmCancel(true)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#FF3B5C]/40 text-[#FF3B5C] text-xs font-semibold hover:bg-[#FF3B5C]/10 cursor-pointer"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    <span>Cancel Appointment</span>
                  </button>
                ) : (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={cancelling}
                      onClick={() => void handleCancel(focusedBooking.token)}
                      className="px-3.5 py-2 rounded-xl bg-[#FF3B5C] text-white text-xs font-semibold cursor-pointer"
                    >
                      {cancelling ? 'Cancelling...' : 'Confirm Cancel'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmCancel(false)}
                      className="px-3 py-2 rounded-xl border border-[var(--border-color)] text-xs cursor-pointer"
                    >
                      Keep
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </section>
      )}

      {/* User's All Appointments List */}
      <section className="space-y-4">
        <h2 className="text-lg font-semibold font-display">All Your Visits</h2>
        {myBookings.length === 0 ? (
          <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-8 text-center">
            <p className="text-sm text-[var(--text-secondary)] mb-4">
              You have no studio appointments yet.
            </p>
            <button
              type="button"
              onClick={() => navigate('/book')}
              className="px-5 py-2.5 rounded-xl bg-[#00FF88] text-[#0A0A0F] font-semibold text-xs cursor-pointer"
            >
              Reserve First Visit
            </button>
          </div>
        ) : (
          <div className="divide-y divide-[var(--border-color)] rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] overflow-hidden">
            {myBookings.map((b) => (
              <div
                key={b.id}
                className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[var(--bg-secondary)]/50 transition-colors"
              >
                <div>
                  <div className="flex items-center gap-2 text-xs text-[var(--text-muted)] mb-1">
                    <span className="font-mono">{formatDateHuman(b.dateStr)}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{formatSlotTime(b.slotStartIso)}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono font-semibold">{b.status}</span>
                  </div>
                  <p className="font-semibold font-display">{b.serviceName}</p>
                  <p className="text-xs text-[var(--text-secondary)]">Stylist: {b.stylistName}</p>
                </div>
                <div className="flex items-center gap-4">
                  <span className="font-mono font-semibold tabular-nums">{formatINR(b.pricePaise)}</span>
                  <button
                    type="button"
                    onClick={() => navigate(`/appointments/${b.token}`)}
                    className="px-3.5 py-2 rounded-lg border border-[var(--border-color)] text-xs font-medium hover:border-[#00FF88] cursor-pointer"
                  >
                    View Pass
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
