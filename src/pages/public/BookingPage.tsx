import { ArrowLeft, ArrowRight, Ban, Calendar, Check, Clock, LogIn, UserCheck } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { AuthErrorBanner } from '../../components/AuthErrorBanner';
import { MediaImage } from '../../components/MediaImage';
import { useSalonData } from '../../hooks/useSalonData';
import { createBookingAtomic } from '../../lib/firestoreApi';
import { useAppStore } from '../../store/useAppStore';
import {
  bookingInputSchema,
  formatDateHuman,
  formatINR,
  formatSlotTime,
  getISTDateString,
  parseHHMMToMinutes,
} from '../../types/salon';

function triggerHaptic() {
  try {
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      navigator.vibrate(12);
    }
  } catch {
    // Ignore unsupported devices
  }
}

export function BookingPage() {
  const {
    services,
    stylists,
    settings,
    bookedSlots,
    user,
    customerProfile,
    signInWithGoogle,
  } = useSalonData();

  const currentPath = useAppStore((s) => s.currentPath);
  const navigate = useAppStore((s) => s.navigate);
  const bookingDraft = useAppStore((s) => s.bookingDraft);
  const updateBookingDraft = useAppStore((s) => s.updateBookingDraft);
  const resetBookingDraft = useAppStore((s) => s.resetBookingDraft);
  const addToast = useAppStore((s) => s.addToast);

  const [customerName, setCustomerName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  // Support deep link ?service=...
  useEffect(() => {
    const queryPart = currentPath.split('?')[1];
    if (queryPart) {
      const params = new URLSearchParams(queryPart);
      const svcParam = params.get('service');
      if (svcParam && services.some((s) => s.id === svcParam)) {
        updateBookingDraft({ serviceId: svcParam, step: 2 });
      }
    }
  }, [currentPath, services, updateBookingDraft]);

  useEffect(() => {
    if (user?.displayName && !customerName) {
      setCustomerName(user.displayName);
    }
    if (customerProfile?.phone && !bookingDraft.customerPhone) {
      updateBookingDraft({ customerPhone: customerProfile.phone });
    }
  }, [user, customerProfile, customerName, bookingDraft.customerPhone, updateBookingDraft]);

  const activeServices = useMemo(() => services.filter((s) => s.isActive), [services]);
  const selectedService = useMemo(
    () => activeServices.find((s) => s.id === bookingDraft.serviceId) || null,
    [activeServices, bookingDraft.serviceId]
  );

  const eligibleStylists = useMemo(() => {
    const active = stylists.filter((st) => st.isActive);
    if (!selectedService || selectedService.stylistIds.length === 0) return active;
    const filtered = active.filter((st) => selectedService.stylistIds.includes(st.id));
    return filtered.length > 0 ? filtered : active;
  }, [stylists, selectedService]);

  const selectedStylist = useMemo(
    () => eligibleStylists.find((st) => st.id === bookingDraft.stylistId) || null,
    [eligibleStylists, bookingDraft.stylistId]
  );

  // Next 10 dates in IST
  const upcomingDates = useMemo(() => {
    const dates: string[] = [];
    const now = new Date();
    for (let i = 0; i < 10; i++) {
      const d = new Date(now.getTime() + i * 86400000);
      dates.push(getISTDateString(d));
    }
    return dates;
  }, []);

  const selectedDateStr = bookingDraft.dateStr || upcomingDates[0];

  // Generate 30-min candidate slots for selected date & stylist
  const candidateSlots = useMemo(() => {
    if (!selectedService || !selectedStylist || !selectedDateStr) return [];
    if (settings.holidays.includes(selectedDateStr)) return [];

    const [y, m, day] = selectedDateStr.split('-').map(Number);
    const utcDay = new Date(Date.UTC(y, (m || 1) - 1, day || 1)).getUTCDay();
    if (utcDay === 2 || !selectedStylist.workDays.includes(utcDay)) return [];

    const openM = Math.max(
      parseHHMMToMinutes(settings.openTime),
      parseHHMMToMinutes(selectedStylist.startTime)
    );
    const closeM = Math.min(
      parseHHMMToMinutes(settings.closeTime),
      parseHHMMToMinutes(selectedStylist.endTime)
    );
    const duration = selectedService.durationMins;
    const nowMs = Date.now();
    const minLeadMs = settings.bookingLeadMins * 60 * 1000;

    const stylistBooked = bookedSlots.filter(
      (b) =>
        b.stylistId === selectedStylist.id &&
        b.dateStr === selectedDateStr &&
        b.status !== 'CANCELLED' &&
        b.status !== 'NO_SHOW'
    );

    const slots: { startIso: string; endIso: string; available: boolean }[] = [];
    for (let startMin = openM; startMin + duration <= closeM; startMin += 30) {
      const hh = String(Math.floor(startMin / 60)).padStart(2, '0');
      const mm = String(startMin % 60).padStart(2, '0');
      const startIso = `${selectedDateStr}T${hh}:${mm}:00+05:30`;
      const startMs = new Date(startIso).getTime();
      const endMs = startMs + duration * 60 * 1000;
      const endIso = new Date(endMs).toISOString();

      const inPast = startMs < nowMs + minLeadMs;
      const overlaps = stylistBooked.some((b) => {
        const bStart = new Date(b.slotStartIso).getTime();
        const bEnd = new Date(b.slotEndIso).getTime();
        return startMs < bEnd && endMs > bStart;
      });

      slots.push({
        startIso,
        endIso,
        available: !inPast && !overlaps,
      });
    }
    return slots;
  }, [selectedService, selectedStylist, selectedDateStr, settings, bookedSlots]);

  const effectivePricePaise = selectedService
    ? selectedService.offerPricePaise != null &&
      selectedService.offerPricePaise < selectedService.basePricePaise
      ? selectedService.offerPricePaise
      : selectedService.basePricePaise
    : 0;

  const step = Math.min(Math.max(bookingDraft.step || 1, 1), 4);
  const goToStep = (nextStep: number) => {
    triggerHaptic();
    setFormError('');
    updateBookingDraft({ step: nextStep });
  };

  const handleConfirmBooking = async () => {
    setFormError('');
    if (customerProfile?.isBanned) {
      setFormError('Your account is currently restricted from making new bookings.');
      return;
    }

    let activeUser = user;
    if (!activeUser) {
      activeUser = await signInWithGoogle();
      if (!activeUser) return;
    }

    if (!selectedService || !selectedStylist) {
      setFormError('Please select a service and stylist.');
      return;
    }

    const slotObj = candidateSlots.find((s) => s.startIso === bookingDraft.slotStartIso);
    if (!slotObj || !slotObj.available) {
      setFormError('The chosen slot is no longer available. Please pick another time.');
      return;
    }

    const parsed = bookingInputSchema.safeParse({
      customerName: customerName || activeUser.displayName || 'Guest',
      customerPhone: bookingDraft.customerPhone,
      serviceId: selectedService.id,
      stylistId: selectedStylist.id,
      dateStr: selectedDateStr,
      slotStartIso: slotObj.startIso,
      notes: bookingDraft.notes,
    });

    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message || 'Please check your booking details.');
      return;
    }

    setSubmitting(true);
    try {
      const token = await createBookingAtomic({
        user: activeUser,
        customerName: parsed.data.customerName,
        customerPhone: parsed.data.customerPhone,
        service: selectedService,
        stylist: selectedStylist,
        dateStr: selectedDateStr,
        slotStartIso: slotObj.startIso,
        slotEndIso: slotObj.endIso,
        notes: parsed.data.notes,
      });
      triggerHaptic();
      resetBookingDraft();
      addToast({
        title: 'Appointment Reserved',
        description: `Pass ${token} is confirmed for review.`,
        variant: 'success',
      });
      navigate(`/appointments/${token}`);
    } catch (error) {
      let friendly = error instanceof Error ? error.message : 'Unable to create booking.';
      try {
        const parsedErr = JSON.parse(friendly) as { error?: string };
        if (parsedErr?.error) {
          friendly = parsedErr.error;
        }
      } catch {
        // Use plain message
      }
      setFormError(friendly);
    } finally {
      setSubmitting(false);
    }
  };

  const stepLabels = ['Service', 'Stylist', 'Slot', 'Confirm'];

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div>
        <p className="text-xs text-[var(--text-muted)] mb-1">4-Step Studio Reservation</p>
        <h1 className="text-3xl sm:text-4xl font-bold font-display">Book Your Chair</h1>
      </div>

      {/* Progress Bar */}
      <div className="space-y-3">
        <div className="grid grid-cols-4 gap-2">
          {stepLabels.map((label, idx) => {
            const num = idx + 1;
            const active = step === num;
            const done = step > num;
            return (
              <button
                key={label}
                type="button"
                disabled={num > step}
                onClick={() => num <= step && goToStep(num)}
                className={`text-left p-3 rounded-xl border transition-colors ${
                  active
                    ? 'border-[#00FF88] bg-[var(--bg-card)]'
                    : done
                      ? 'border-[var(--border-color)] bg-[var(--bg-card)] cursor-pointer'
                      : 'border-[var(--border-color)] bg-[var(--bg-secondary)] opacity-55'
                }`}
              >
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="font-mono tabular-nums text-[var(--text-muted)]">0{num}</span>
                  {done && <Check className="w-3.5 h-3.5 text-[#008A47] dark:text-[#00FF88]" />}
                </div>
                <p className="text-xs sm:text-sm font-semibold truncate">{label}</p>
              </button>
            );
          })}
        </div>
        <div className="h-1 w-full rounded-full bg-[var(--bg-secondary)] overflow-hidden">
          <div
            className="h-full bg-[#00FF88] transition-all duration-300"
            style={{ width: `${(step / 4) * 100}%` }}
          />
        </div>
      </div>

      {customerProfile?.isBanned && (
        <div className="rounded-2xl border border-[#FF3B5C]/40 bg-[#281018] p-5 text-[#FFF8F0] flex items-center gap-3">
          <Ban className="w-5 h-5 text-[#FF3B5C] shrink-0" aria-hidden="true" />
          <p className="text-sm">
            Your account is currently banned from booking new slots. Contact {settings.phone} for support.
          </p>
        </div>
      )}

      {/* Step 1: Select Service */}
      {step === 1 && (
        <div className="space-y-5">
          <h2 className="text-xl font-semibold font-display">01. Select a Service</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {activeServices.map((svc) => {
              const selected = bookingDraft.serviceId === svc.id;
              const hasDiscount =
                svc.offerPricePaise != null && svc.offerPricePaise < svc.basePricePaise;
              return (
                <button
                  key={svc.id}
                  type="button"
                  onClick={() => {
                    updateBookingDraft({
                      serviceId: svc.id,
                      stylistId: '',
                      slotStartIso: '',
                      step: 2,
                    });
                    triggerHaptic();
                  }}
                  className={`text-left rounded-2xl border p-5 transition-all cursor-pointer flex items-start justify-between gap-4 ${
                    selected
                      ? 'border-[#00FF88] bg-[var(--bg-card)]'
                      : 'border-[var(--border-color)] bg-[var(--bg-card)] hover:border-[#00FF88]/50'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-xs text-[var(--text-muted)] mb-1">
                      {svc.category} · <span className="font-mono tabular-nums">{svc.durationMins} min</span>
                    </p>
                    <p className="text-base font-semibold font-display mb-1">{svc.name}</p>
                    <p className="text-xs text-[var(--text-secondary)] line-clamp-2">
                      {svc.description}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-mono text-base font-semibold tabular-nums">
                      {formatINR(hasDiscount ? svc.offerPricePaise! : svc.basePricePaise)}
                    </p>
                    {hasDiscount && (
                      <p className="font-mono text-xs line-through tabular-nums text-[var(--text-muted)]">
                        {formatINR(svc.basePricePaise)}
                      </p>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Step 2: Select Stylist */}
      {step === 2 && (
        <div className="space-y-5">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-xl font-semibold font-display">02. Choose Your Stylist</h2>
            <button
              type="button"
              onClick={() => goToStep(1)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Change service</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {eligibleStylists.map((sty) => {
              const selected = bookingDraft.stylistId === sty.id;
              return (
                <button
                  key={sty.id}
                  type="button"
                  onClick={() => {
                    updateBookingDraft({ stylistId: sty.id, slotStartIso: '', step: 3 });
                    triggerHaptic();
                  }}
                  className={`text-left rounded-2xl border p-4 flex items-center gap-4 transition-all cursor-pointer ${
                    selected
                      ? 'border-[#00FF88] bg-[var(--bg-card)]'
                      : 'border-[var(--border-color)] bg-[var(--bg-card)] hover:border-[#00FF88]/50'
                  }`}
                >
                  <div className="w-16 h-16 rounded-xl overflow-hidden shrink-0 bg-[var(--bg-secondary)]">
                    <MediaImage
                      src={sty.avatarUrl}
                      alt={sty.name}
                      fallbackTitle={sty.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="text-base font-semibold font-display">{sty.name}</p>
                    <p className="text-xs text-[#008A47] dark:text-[#00FF88] mb-1">
                      {sty.roleTitle}
                    </p>
                    <p className="text-xs text-[var(--text-secondary)] line-clamp-2">
                      {sty.specialty}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Step 3: Select Date & Time */}
      {step === 3 && (
        <div className="space-y-6">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-xl font-semibold font-display">03. Pick Date &amp; Time (IST)</h2>
            <button
              type="button"
              onClick={() => goToStep(2)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Change stylist</span>
            </button>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-2">
            {upcomingDates.map((dStr) => {
              const active = selectedDateStr === dStr;
              return (
                <button
                  key={dStr}
                  type="button"
                  onClick={() => {
                    updateBookingDraft({ dateStr: dStr, slotStartIso: '' });
                    triggerHaptic();
                  }}
                  className={`px-4 py-2.5 rounded-xl border text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    active
                      ? 'border-[#00FF88] bg-[#00FF88] text-[#0A0A0F] font-semibold'
                      : 'border-[var(--border-color)] bg-[var(--bg-card)] text-[var(--text-primary)] hover:border-[#00FF88]/50'
                  }`}
                >
                  {formatDateHuman(dStr)}
                </button>
              );
            })}
          </div>

          {candidateSlots.length === 0 ? (
            <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-8 text-center">
              <p className="text-sm font-semibold mb-1">
                {(() => {
                  const [yy, mm, dd] = selectedDateStr.split('-').map(Number);
                  return new Date(Date.UTC(yy, (mm || 1) - 1, dd || 1)).getUTCDay() === 2
                    ? 'Closed on Tuesdays'
                    : 'No slots available on this date';
                })()}
              </p>
              <p className="text-xs text-[var(--text-secondary)]">
                Offline The Unisex Salon is open Wednesday to Monday ({settings.openTime} – {settings.closeTime} IST) and closed every Tuesday. Please pick another day.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2.5">
              {candidateSlots.map((slot) => {
                const selected = bookingDraft.slotStartIso === slot.startIso;
                return (
                  <button
                    key={slot.startIso}
                    type="button"
                    disabled={!slot.available}
                    onClick={() => {
                      updateBookingDraft({
                        dateStr: selectedDateStr,
                        slotStartIso: slot.startIso,
                        step: 4,
                      });
                      triggerHaptic();
                    }}
                    className={`py-2.5 px-3 rounded-xl border font-mono text-xs tabular-nums transition-all ${
                      !slot.available
                        ? 'border-[var(--border-color)] bg-[var(--bg-secondary)] text-[var(--text-muted)] line-through opacity-45 cursor-not-allowed'
                        : selected
                          ? 'border-[#00FF88] bg-[#00FF88] text-[#0A0A0F] font-semibold cursor-pointer'
                          : 'border-[var(--border-color)] bg-[var(--bg-card)] hover:border-[#00FF88] cursor-pointer'
                    }`}
                  >
                    {formatSlotTime(slot.startIso)}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Step 4: Review & Confirm */}
      {step === 4 && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-semibold font-display">04. Guest Details &amp; Confirm</h2>
              <button
                type="button"
                onClick={() => goToStep(3)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Change slot</span>
              </button>
            </div>

            {!user && (
              <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold">Verify with Google to lock your slot</p>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Required once so you can view, share, or cancel your appointment pass securely.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void signInWithGoogle()}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#00FF88] text-[#0A0A0F] text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>Continue with Google</span>
                </button>
              </div>
            )}

            <AuthErrorBanner inline />

            {user && (
              <div className="flex items-center gap-2 text-xs text-[#008A47] dark:text-[#00FF88]">
                <UserCheck className="w-4 h-4" />
                <span>
                  Signed in as{' '}
                  {user.email ||
                    user.providerData?.find((p) => p.email)?.email ||
                    user.displayName ||
                    'Google Guest'}
                </span>
              </div>
            )}

            <div className="space-y-4">
              <div>
                <label htmlFor="bk-name" className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                  Full Name
                </label>
                <input
                  id="bk-name"
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Your full name"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] text-sm focus:outline-none focus:border-[#00FF88]"
                />
              </div>

              <div>
                <label htmlFor="bk-phone" className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                  Mobile / WhatsApp Number
                </label>
                <input
                  id="bk-phone"
                  type="tel"
                  value={bookingDraft.customerPhone}
                  onChange={(e) => updateBookingDraft({ customerPhone: e.target.value })}
                  placeholder="+91 98450 00000"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] text-sm font-mono focus:outline-none focus:border-[#00FF88]"
                />
              </div>

              <div>
                <label htmlFor="bk-notes" className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                  Styling Notes (Optional)
                </label>
                <textarea
                  id="bk-notes"
                  rows={3}
                  maxLength={300}
                  value={bookingDraft.notes}
                  onChange={(e) => updateBookingDraft({ notes: e.target.value })}
                  placeholder="Reference length, scalp sensitivity, or quiet chair preference..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] text-sm focus:outline-none focus:border-[#00FF88]"
                />
              </div>
            </div>

            {formError && (
              <p role="alert" className="text-xs font-medium text-[#FF3B5C]">
                {formError}
              </p>
            )}

            <button
              type="button"
              disabled={submitting || Boolean(customerProfile?.isBanned)}
              onClick={() => void handleConfirmBooking()}
              className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded-xl bg-[#00FF88] text-[#0A0A0F] font-semibold text-sm hover:bg-[#00CC6A] disabled:opacity-50 transition-colors cursor-pointer"
            >
              <span>{submitting ? 'Reserving Slot...' : user ? 'Confirm Appointment' : 'Sign In & Confirm Slot'}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <aside className="lg:col-span-5 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-6 space-y-4">
            <h3 className="text-sm font-semibold text-[var(--text-muted)]">Booking Summary</h3>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between gap-4">
                <span className="text-[var(--text-secondary)]">Service</span>
                <span className="font-semibold text-right">{selectedService?.name || '—'}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-[var(--text-secondary)]">Stylist</span>
                <span className="font-semibold text-right">{selectedStylist?.name || '—'}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-[var(--text-secondary)] flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5" /> Date
                </span>
                <span className="font-mono tabular-nums">{formatDateHuman(selectedDateStr)}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-[var(--text-secondary)] flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5" /> Time
                </span>
                <span className="font-mono tabular-nums">
                  {bookingDraft.slotStartIso ? formatSlotTime(bookingDraft.slotStartIso) : '—'}
                </span>
              </div>
            </div>

            <div className="pt-4 border-t border-[var(--border-color)] flex items-baseline justify-between">
              <span className="text-sm text-[var(--text-secondary)]">Pay at Studio</span>
              <span className="font-mono text-2xl font-bold tabular-nums text-[#008A47] dark:text-[#00FF88]">
                {formatINR(effectivePricePaise)}
              </span>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
