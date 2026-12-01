import { Pencil, Plus, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import { MediaImage } from '../../components/MediaImage';
import { useSalonData } from '../../hooks/useSalonData';
import { deleteOfferAdmin, saveOfferAdmin } from '../../lib/firestoreApi';
import { STUDIO_ASSETS } from '../../lib/seedData';
import { useAppStore } from '../../store/useAppStore';
import { offerInputSchema, type OfferItem } from '../../types/salon';

export function AdminOffers() {
  const { user, offers } = useSalonData();
  const addToast = useAppStore((s) => s.addToast);

  const [editing, setEditing] = useState<OfferItem | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [discountLabel, setDiscountLabel] = useState('Save ₹500');
  const [imageUrl, setImageUrl] = useState<string>(STUDIO_ASSETS.combosPoster);
  const [ctaText, setCtaText] = useState('Book Offer');
  const [ctaLink, setCtaLink] = useState('/book');
  const [validFrom, setValidFrom] = useState('2026-01-01');
  const [validUntil, setValidUntil] = useState('2027-12-31');
  const [displayOrder, setDisplayOrder] = useState('1');
  const [isActive, setIsActive] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const openNew = () => {
    setEditing(null);
    setTitle('');
    setDescription('');
    setDiscountLabel('25% Off');
    setImageUrl(STUDIO_ASSETS.combosPoster);
    setCtaText('Claim Offer');
    setCtaLink('/book');
    setValidFrom('2026-01-01');
    setValidUntil('2027-12-31');
    setDisplayOrder(String(offers.length + 1));
    setIsActive(true);
    setErrorMsg('');
    setModalOpen(true);
  };

  const openEdit = (offer: OfferItem) => {
    setEditing(offer);
    setTitle(offer.title);
    setDescription(offer.description);
    setDiscountLabel(offer.discountLabel);
    setImageUrl(offer.imageUrl);
    setCtaText(offer.ctaText);
    setCtaLink(offer.ctaLink);
    setValidFrom(offer.validFrom);
    setValidUntil(offer.validUntil);
    setDisplayOrder(String(offer.displayOrder));
    setIsActive(offer.isActive);
    setErrorMsg('');
    setModalOpen(true);
  };

  const handleSave = async () => {
    if (!user) return;
    setErrorMsg('');
    const parsed = offerInputSchema.safeParse({
      title,
      description,
      discountLabel,
      imageUrl,
      ctaText,
      ctaLink,
      validFrom,
      validUntil,
      isActive,
      displayOrder: Number(displayOrder),
    });
    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message || 'Check offer fields.');
      return;
    }

    await saveOfferAdmin({
      actor: user,
      id: editing?.id,
      data: parsed.data,
    });
    addToast({
      title: editing ? 'Offer updated' : 'Offer published',
      description: parsed.data.title,
      variant: 'success',
    });
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold font-display">Promotions &amp; Offers</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Control active promotional banners in the homepage and offers carousel.
          </p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#00FF88] text-[#0A0A0F] text-xs font-semibold cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>New Offer</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {offers.map((offer) => (
          <div
            key={offer.id}
            className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] overflow-hidden flex flex-col justify-between"
          >
            <div>
              <div className="aspect-[16/9] overflow-hidden bg-[var(--bg-secondary)]">
                <MediaImage src={offer.imageUrl} alt={offer.title} className="w-full h-full object-cover" />
              </div>
              <div className="p-5">
                <div className="flex items-center justify-between text-xs text-[var(--text-muted)] mb-1.5">
                  <span className="font-mono text-[#008A47] dark:text-[#00FF88]">{offer.discountLabel}</span>
                  <span className={offer.isActive ? 'text-[#008A47] dark:text-[#00FF88]' : 'text-[#FF3B5C]'}>
                    {offer.isActive ? 'Live' : 'Paused'}
                  </span>
                </div>
                <h2 className="text-base font-semibold font-display mb-1">{offer.title}</h2>
                <p className="text-xs text-[var(--text-secondary)] line-clamp-2">{offer.description}</p>
              </div>
            </div>
            <div className="px-5 pb-4 pt-3 border-t border-[var(--border-color)] flex items-center justify-between text-xs">
              <span className="font-mono text-[var(--text-muted)]">Until {offer.validUntil}</span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => openEdit(offer)}
                  className="p-2 rounded-lg border border-[var(--border-color)] hover:border-[#00FF88] cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => user && void deleteOfferAdmin(user, offer)}
                  className="p-2 rounded-lg border border-[#FF3B5C]/30 text-[#FF3B5C] cursor-pointer"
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
                {editing ? 'Edit Offer' : 'Create Offer'}
              </h2>
              <button type="button" onClick={() => setModalOpen(false)} className="p-1.5">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3 text-sm">
              <div>
                <label className="block text-xs text-[var(--text-secondary)] mb-1">Headline</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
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
                  <label className="block text-xs text-[var(--text-secondary)] mb-1">Discount Label</label>
                  <input
                    type="text"
                    value={discountLabel}
                    onChange={(e) => setDiscountLabel(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[var(--text-secondary)] mb-1">Display Order</label>
                  <input
                    type="number"
                    value={displayOrder}
                    onChange={(e) => setDisplayOrder(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] font-mono"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-[var(--text-secondary)] mb-1">Valid From</label>
                  <input
                    type="date"
                    value={validFrom}
                    onChange={(e) => setValidFrom(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[var(--text-secondary)] mb-1">Valid Until</label>
                  <input
                    type="date"
                    value={validUntil}
                    onChange={(e) => setValidUntil(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] font-mono"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-[var(--text-secondary)] mb-1">CTA Text</label>
                  <input
                    type="text"
                    value={ctaText}
                    onChange={(e) => setCtaText(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[var(--text-secondary)] mb-1">CTA Route</label>
                  <input
                    type="text"
                    value={ctaLink}
                    onChange={(e) => setCtaLink(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] font-mono text-xs"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs text-[var(--text-secondary)] mb-1">Campaign Image Path / URL</label>
                <input
                  type="text"
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] font-mono text-xs"
                />
              </div>
              <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                />
                <span>Active in public carousel</span>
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
                Save Offer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
