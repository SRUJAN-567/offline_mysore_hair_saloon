import { Pencil, Plus, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import { MediaImage } from '../../components/MediaImage';
import { useSalonData } from '../../hooks/useSalonData';
import { deleteServiceAdmin, saveServiceAdmin } from '../../lib/firestoreApi';
import { STUDIO_ASSETS } from '../../lib/seedData';
import { useAppStore } from '../../store/useAppStore';
import {
  formatINR,
  SERVICE_CATEGORIES,
  serviceInputSchema,
  type ServiceCategory,
  type ServiceItem,
} from '../../types/salon';

export function AdminServices() {
  const { user, services, stylists } = useSalonData();
  const addToast = useAppStore((s) => s.addToast);

  const [editing, setEditing] = useState<ServiceItem | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<ServiceCategory>('HAIR');
  const [basePriceInr, setBasePriceInr] = useState('1200');
  const [offerPriceInr, setOfferPriceInr] = useState('');
  const [durationMins, setDurationMins] = useState('45');
  const [isActive, setIsActive] = useState(true);
  const [imageUrl, setImageUrl] = useState<string>(STUDIO_ASSETS.stylingFloor);
  const [stylistIds, setStylistIds] = useState<string[]>([]);
  const [errorMsg, setErrorMsg] = useState('');
  const [saving, setSaving] = useState(false);

  const openNew = () => {
    setEditing(null);
    setName('');
    setDescription('');
    setCategory('HAIR');
    setBasePriceInr('1200');
    setOfferPriceInr('');
    setDurationMins('45');
    setIsActive(true);
    setImageUrl(STUDIO_ASSETS.stylingFloor);
    setStylistIds(stylists.slice(0, 1).map((s) => s.id));
    setErrorMsg('');
    setModalOpen(true);
  };

  const openEdit = (svc: ServiceItem) => {
    setEditing(svc);
    setName(svc.name);
    setDescription(svc.description);
    setCategory(svc.category);
    setBasePriceInr(String(Math.round(svc.basePricePaise / 100)));
    setOfferPriceInr(svc.offerPricePaise != null ? String(Math.round(svc.offerPricePaise / 100)) : '');
    setDurationMins(String(svc.durationMins));
    setIsActive(svc.isActive);
    setImageUrl(svc.imageUrl || STUDIO_ASSETS.stylingFloor);
    setStylistIds(svc.stylistIds || []);
    setErrorMsg('');
    setModalOpen(true);
  };

  const toggleStylist = (id: string) => {
    setStylistIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleSave = async () => {
    if (!user) return;
    setErrorMsg('');
    const parsed = serviceInputSchema.safeParse({
      name,
      description,
      category,
      basePriceInr: Number(basePriceInr),
      offerPriceInr: offerPriceInr.trim() ? Number(offerPriceInr) : null,
      durationMins: Number(durationMins),
      isActive,
      imageUrl,
      stylistIds,
    });
    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message || 'Check service fields.');
      return;
    }

    setSaving(true);
    try {
      await saveServiceAdmin({
        actor: user,
        id: editing?.id,
        data: {
          name: parsed.data.name,
          description: parsed.data.description,
          category: parsed.data.category,
          basePricePaise: Math.round(parsed.data.basePriceInr * 100),
          offerPricePaise:
            parsed.data.offerPriceInr != null
              ? Math.round(parsed.data.offerPriceInr * 100)
              : null,
          durationMins: parsed.data.durationMins,
          isActive: parsed.data.isActive,
          imageUrl: parsed.data.imageUrl,
          stylistIds: parsed.data.stylistIds,
        },
      });
      addToast({
        title: editing ? 'Service updated' : 'Service published',
        description: parsed.data.name,
        variant: 'success',
      });
      setModalOpen(false);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save service.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (svc: ServiceItem) => {
    if (!user) return;
    await deleteServiceAdmin(user, svc);
    addToast({ title: 'Service deleted', description: svc.name, variant: 'info' });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold font-display">Services &amp; Pricing</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Changes sync immediately to the public service menu and booking wizard.
          </p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#00FF88] text-[#0A0A0F] text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Add Service</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {services.map((svc) => (
          <div
            key={svc.id}
            className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] overflow-hidden flex flex-col justify-between"
          >
            <div>
              <div className="aspect-[16/9] overflow-hidden bg-[var(--bg-secondary)]">
                <MediaImage src={svc.imageUrl} alt={svc.name} className="w-full h-full object-cover" />
              </div>
              <div className="p-5">
                <div className="flex items-center justify-between text-xs text-[var(--text-muted)] mb-1.5">
                  <span>
                    {svc.category} · <span className="font-mono tabular-nums">{svc.durationMins}m</span>
                  </span>
                  <span className={svc.isActive ? 'text-[#008A47] dark:text-[#00FF88]' : 'text-[#FF3B5C]'}>
                    {svc.isActive ? 'Active' : 'Hidden'}
                  </span>
                </div>
                <h2 className="text-base font-semibold font-display mb-1">{svc.name}</h2>
                <p className="text-xs text-[var(--text-secondary)] line-clamp-2">{svc.description}</p>
              </div>
            </div>

            <div className="px-5 pb-4 pt-3 border-t border-[var(--border-color)] flex items-center justify-between">
              <div className="flex items-baseline gap-2">
                <span className="font-mono font-semibold tabular-nums">
                  {formatINR(svc.offerPricePaise ?? svc.basePricePaise)}
                </span>
                {svc.offerPricePaise != null && svc.offerPricePaise < svc.basePricePaise && (
                  <span className="font-mono text-xs line-through text-[var(--text-muted)]">
                    {formatINR(svc.basePricePaise)}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => openEdit(svc)}
                  aria-label={`Edit ${svc.name}`}
                  className="p-2 rounded-lg border border-[var(--border-color)] hover:border-[#00FF88] cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => void handleDelete(svc)}
                  aria-label={`Delete ${svc.name}`}
                  className="p-2 rounded-lg border border-[#FF3B5C]/30 text-[#FF3B5C] hover:bg-[#FF3B5C]/10 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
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
                {editing ? 'Edit Service' : 'Create New Service'}
              </h2>
              <button type="button" onClick={() => setModalOpen(false)} className="p-1.5">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-sm">
              <div>
                <label className="block text-xs text-[var(--text-secondary)] mb-1">Service Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)]"
                />
              </div>
              <div>
                <label className="block text-xs text-[var(--text-secondary)] mb-1">Description</label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-[var(--text-secondary)] mb-1">Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as ServiceCategory)}
                    className="w-full px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)]"
                  >
                    {SERVICE_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-[var(--text-secondary)] mb-1">Duration (mins)</label>
                  <input
                    type="number"
                    value={durationMins}
                    onChange={(e) => setDurationMins(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] font-mono"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-[var(--text-secondary)] mb-1">Base Price (₹)</label>
                  <input
                    type="number"
                    value={basePriceInr}
                    onChange={(e) => setBasePriceInr(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[var(--text-secondary)] mb-1">Offer Price (₹, optional)</label>
                  <input
                    type="number"
                    value={offerPriceInr}
                    onChange={(e) => setOfferPriceInr(e.target.value)}
                    placeholder="Leave blank"
                    className="w-full px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] font-mono"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs text-[var(--text-secondary)] mb-1">Studio Image Path or URL</label>
                <input
                  type="text"
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] text-xs font-mono"
                />
              </div>
              <div>
                <p className="text-xs text-[var(--text-secondary)] mb-1.5">Assigned Stylists</p>
                <div className="flex flex-wrap gap-2">
                  {stylists.map((st) => (
                    <label
                      key={st.id}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[var(--border-color)] text-xs cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={stylistIds.includes(st.id)}
                        onChange={() => toggleStylist(st.id)}
                      />
                      <span>{st.name}</span>
                    </label>
                  ))}
                </div>
              </div>
              <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                />
                <span>Visible on public menu</span>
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
                disabled={saving}
                onClick={() => void handleSave()}
                className="px-4 py-2 rounded-xl bg-[#00FF88] text-[#0A0A0F] text-xs font-semibold cursor-pointer"
              >
                {saving ? 'Saving...' : 'Save Service'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
