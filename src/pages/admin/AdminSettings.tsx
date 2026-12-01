import { Plus, RefreshCw, Save, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useSalonData } from '../../hooks/useSalonData';
import { syncUploadedStudioCatalogAdmin, updateSalonSettingsAdmin } from '../../lib/firestoreApi';
import { useAppStore } from '../../store/useAppStore';
import { settingsInputSchema } from '../../types/salon';

export function AdminSettings() {
  const { user, settings } = useSalonData();
  const addToast = useAppStore((s) => s.addToast);

  const [name, setName] = useState(settings.name);
  const [tagline, setTagline] = useState(settings.tagline);
  const [address, setAddress] = useState(settings.address);
  const [city, setCity] = useState(settings.city);
  const [phone, setPhone] = useState(settings.phone);
  const [whatsapp, setWhatsapp] = useState(settings.whatsapp);
  const [email, setEmail] = useState(settings.email);
  const [openTime, setOpenTime] = useState(settings.openTime);
  const [closeTime, setCloseTime] = useState(settings.closeTime);
  const [bookingLeadMins, setBookingLeadMins] = useState(String(settings.bookingLeadMins));
  const [isOpen, setIsOpen] = useState(settings.isOpen);
  const [holidays, setHolidays] = useState<string[]>(settings.holidays);
  const [newHoliday, setNewHoliday] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setName(settings.name);
    setTagline(settings.tagline);
    setAddress(settings.address);
    setCity(settings.city);
    setPhone(settings.phone);
    setWhatsapp(settings.whatsapp);
    setEmail(settings.email);
    setOpenTime(settings.openTime);
    setCloseTime(settings.closeTime);
    setBookingLeadMins(String(settings.bookingLeadMins));
    setIsOpen(settings.isOpen);
    setHolidays(settings.holidays);
  }, [settings]);

  const addHoliday = () => {
    if (!newHoliday || holidays.includes(newHoliday)) return;
    setHolidays((prev) => [...prev, newHoliday].sort());
    setNewHoliday('');
  };

  const handleSave = async () => {
    if (!user) return;
    setErrorMsg('');
    const parsed = settingsInputSchema.safeParse({
      name,
      tagline,
      address,
      city,
      phone,
      whatsapp,
      email,
      openTime,
      closeTime,
      timezone: 'Asia/Kolkata',
      isOpen,
      holidays,
      bookingLeadMins: Number(bookingLeadMins),
    });

    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message || 'Check studio settings.');
      return;
    }

    setSaving(true);
    try {
      await updateSalonSettingsAdmin({
        actor: user,
        data: parsed.data,
      });
      addToast({
        title: 'Studio settings saved',
        description: 'Hours, contact info, and live banner updated.',
        variant: 'success',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold font-display">Studio Settings</h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Manage Mysore operating hours, holidays, booking rules, and public contact endpoints.
        </p>
      </div>

      <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-6 space-y-5 text-sm">
        <div className="flex items-center justify-between p-4 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-color)]">
          <div>
            <p className="font-semibold">Live Studio Open Switch</p>
            <p className="text-xs text-[var(--text-secondary)]">
              Overrides operating hours immediately on the public status banner.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setIsOpen((v) => !v)}
            className={`px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
              isOpen ? 'bg-[#00FF88] text-[#0A0A0F]' : 'bg-[#FF3B5C] text-white'
            }`}
          >
            {isOpen ? 'OPEN' : 'PAUSED'}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">Studio Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)]"
            />
          </div>
          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">City</label>
            <input
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)]"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs text-[var(--text-secondary)] mb-1">Tagline</label>
          <input
            type="text"
            value={tagline}
            onChange={(e) => setTagline(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)]"
          />
        </div>

        <div>
          <label className="block text-xs text-[var(--text-secondary)] mb-1">Street Address</label>
          <input
            type="text"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)]"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">Phone</label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] font-mono"
            />
          </div>
          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">WhatsApp Digits</label>
            <input
              type="text"
              value={whatsapp}
              onChange={(e) => setWhatsapp(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] font-mono"
            />
          </div>
          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">Open Time (IST)</label>
            <input
              type="time"
              value={openTime}
              onChange={(e) => setOpenTime(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] font-mono"
            />
          </div>
          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">Close Time (IST)</label>
            <input
              type="time"
              value={closeTime}
              onChange={(e) => setCloseTime(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] font-mono"
            />
          </div>
          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">Booking Lead (mins)</label>
            <input
              type="number"
              value={bookingLeadMins}
              onChange={(e) => setBookingLeadMins(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] font-mono"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs text-[var(--text-secondary)] mb-1.5">Studio Holidays</label>
          <div className="flex items-center gap-2 mb-2">
            <input
              type="date"
              value={newHoliday}
              onChange={(e) => setNewHoliday(e.target.value)}
              className="px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] font-mono text-xs"
            />
            <button
              type="button"
              onClick={addHoliday}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-[var(--border-color)] text-xs cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Holiday</span>
            </button>
          </div>
          {holidays.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {holidays.map((h) => (
                <span
                  key={h}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-[var(--border-color)] font-mono text-xs"
                >
                  {h}
                  <button
                    type="button"
                    onClick={() => setHolidays((prev) => prev.filter((x) => x !== h))}
                    className="text-[#FF3B5C] cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>

        {errorMsg && <p className="text-xs text-[#FF3B5C]">{errorMsg}</p>}

        <div className="pt-2 flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleSave()}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#00FF88] text-[#0A0A0F] text-xs font-semibold cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Saving...' : 'Save Studio Settings'}</span>
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={async () => {
              if (!user) return;
              setSaving(true);
              try {
                await syncUploadedStudioCatalogAdmin(user);
                addToast({
                  title: 'Studio catalog & photos synced',
                  description: 'Uploaded Mysore salon photos, Super Saver Combos, and hours are live.',
                  variant: 'success',
                });
              } finally {
                setSaving(false);
              }
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] text-xs font-semibold hover:border-[#00FF88] cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Sync Uploaded Photos &amp; Combos</span>
          </button>
        </div>
      </div>
    </div>
  );
}
