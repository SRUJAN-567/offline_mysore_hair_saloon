import { Pencil, Plus, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import { MediaImage } from '../../components/MediaImage';
import { useSalonData } from '../../hooks/useSalonData';
import { deleteStylistAdmin, saveStylistAdmin } from '../../lib/firestoreApi';
import { STUDIO_ASSETS } from '../../lib/seedData';
import { useAppStore } from '../../store/useAppStore';
import { stylistInputSchema, type StylistItem } from '../../types/salon';

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function AdminStaff() {
  const { user, stylists } = useSalonData();
  const addToast = useAppStore((s) => s.addToast);

  const [editing, setEditing] = useState<StylistItem | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  const [name, setName] = useState('');
  const [roleTitle, setRoleTitle] = useState('');
  const [specialty, setSpecialty] = useState('');
  const [bio, setBio] = useState('');
  const [avatarUrl, setAvatarUrl] = useState<string>(STUDIO_ASSETS.teamPortrait);
  const [commissionPct, setCommissionPct] = useState('50');
  const [startTime, setStartTime] = useState('08:30');
  const [endTime, setEndTime] = useState('20:00');
  const [workDays, setWorkDays] = useState<number[]>([0, 1, 3, 4, 5, 6]);
  const [isActive, setIsActive] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const openNew = () => {
    setEditing(null);
    setName('');
    setRoleTitle('Senior Stylist');
    setSpecialty('Cuts & Texture');
    setBio('');
    setAvatarUrl(STUDIO_ASSETS.teamPortrait);
    setCommissionPct('50');
    setStartTime('08:30');
    setEndTime('20:00');
    setWorkDays([0, 1, 3, 4, 5, 6]);
    setIsActive(true);
    setErrorMsg('');
    setModalOpen(true);
  };

  const openEdit = (sty: StylistItem) => {
    setEditing(sty);
    setName(sty.name);
    setRoleTitle(sty.roleTitle);
    setSpecialty(sty.specialty);
    setBio(sty.bio);
    setAvatarUrl(sty.avatarUrl);
    setCommissionPct(String(sty.commissionPct));
    setStartTime(sty.startTime);
    setEndTime(sty.endTime);
    setWorkDays(sty.workDays);
    setIsActive(sty.isActive);
    setErrorMsg('');
    setModalOpen(true);
  };

  const toggleDay = (d: number) => {
    setWorkDays((prev) => (prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d].sort()));
  };

  const handleSave = async () => {
    if (!user) return;
    setErrorMsg('');
    const parsed = stylistInputSchema.safeParse({
      name,
      roleTitle,
      bio,
      avatarUrl,
      specialty,
      isActive,
      commissionPct: Number(commissionPct),
      workDays,
      startTime,
      endTime,
    });
    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message || 'Check stylist details.');
      return;
    }

    await saveStylistAdmin({
      actor: user,
      id: editing?.id,
      data: parsed.data,
    });
    addToast({
      title: editing ? 'Stylist updated' : 'Stylist added',
      description: parsed.data.name,
      variant: 'success',
    });
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold font-display">Stylists &amp; Schedules</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Configure team availability windows, working days, and commission rates.
          </p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#00FF88] text-[#0A0A0F] text-xs font-semibold cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Add Stylist</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {stylists.map((sty) => (
          <div
            key={sty.id}
            className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5 flex items-start gap-4"
          >
            <div className="w-16 h-16 rounded-xl overflow-hidden shrink-0 bg-[var(--bg-secondary)]">
              <MediaImage src={sty.avatarUrl} alt={sty.name} className="w-full h-full object-cover" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="text-base font-semibold font-display">{sty.name}</h2>
                  <p className="text-xs text-[#008A47] dark:text-[#00FF88]">{sty.roleTitle}</p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => openEdit(sty)}
                    className="p-1.5 rounded-lg border border-[var(--border-color)] hover:border-[#00FF88] cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => user && void deleteStylistAdmin(user, sty)}
                    className="p-1.5 rounded-lg border border-[#FF3B5C]/30 text-[#FF3B5C] cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              <p className="text-xs text-[var(--text-secondary)] mt-2 line-clamp-2">{sty.bio}</p>
              <div className="mt-3 pt-3 border-t border-[var(--border-color)] flex flex-wrap items-center gap-3 text-xs text-[var(--text-muted)] font-mono tabular-nums">
                <span>{sty.startTime}–{sty.endTime}</span>
                <span>·</span>
                <span>{sty.commissionPct}% comm.</span>
                <span>·</span>
                <span>{sty.workDays.map((d) => DAY_NAMES[d]).join(' ')}</span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="max-w-lg w-full max-h-[90vh] overflow-y-auto rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold font-display">
                {editing ? 'Edit Stylist' : 'Add Stylist'}
              </h2>
              <button type="button" onClick={() => setModalOpen(false)} className="p-1.5">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3 text-sm">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-[var(--text-secondary)] mb-1">Full Name</label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[var(--text-secondary)] mb-1">Role Title</label>
                  <input
                    type="text"
                    value={roleTitle}
                    onChange={(e) => setRoleTitle(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)]"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs text-[var(--text-secondary)] mb-1">Specialty</label>
                <input
                  type="text"
                  value={specialty}
                  onChange={(e) => setSpecialty(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)]"
                />
              </div>
              <div>
                <label className="block text-xs text-[var(--text-secondary)] mb-1">Bio</label>
                <textarea
                  rows={2}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)]"
                />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs text-[var(--text-secondary)] mb-1">Shift Start</label>
                  <input
                    type="time"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[var(--text-secondary)] mb-1">Shift End</label>
                  <input
                    type="time"
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[var(--text-secondary)] mb-1">Commission %</label>
                  <input
                    type="number"
                    value={commissionPct}
                    onChange={(e) => setCommissionPct(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] font-mono"
                  />
                </div>
              </div>
              <div>
                <p className="text-xs text-[var(--text-secondary)] mb-1.5">Working Days</p>
                <div className="flex flex-wrap gap-1.5">
                  {DAY_NAMES.map((label, idx) => (
                    <button
                      key={label}
                      type="button"
                      onClick={() => toggleDay(idx)}
                      className={`px-2.5 py-1 rounded-lg border text-xs cursor-pointer ${
                        workDays.includes(idx)
                          ? 'border-[#00FF88] bg-[#00FF88] text-[#0A0A0F] font-semibold'
                          : 'border-[var(--border-color)]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-xs text-[var(--text-secondary)] mb-1">Portrait Image Path / URL</label>
                <input
                  type="text"
                  value={avatarUrl}
                  onChange={(e) => setAvatarUrl(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] font-mono text-xs"
                />
              </div>
              <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                />
                <span>Available for bookings</span>
              </label>
            </div>
            {errorMsg && <p className="text-xs text-[#FF3B5C]">{errorMsg}</p>}
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-[var(--border-color)] text-xs cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleSave()}
                className="px-4 py-2 rounded-xl bg-[#00FF88] text-[#0A0A0F] text-xs font-semibold cursor-pointer"
              >
                Save Stylist
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
