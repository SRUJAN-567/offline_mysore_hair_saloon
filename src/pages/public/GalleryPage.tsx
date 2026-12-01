import { useMemo, useState } from 'react';
import { MediaImage } from '../../components/MediaImage';
import { useSalonData } from '../../hooks/useSalonData';

export function GalleryPage() {
  const { gallery } = useSalonData();
  const [selectedCategory, setSelectedCategory] = useState('All');

  const activeItems = useMemo(() => gallery.filter((g) => g.isActive), [gallery]);
  const categories = useMemo(() => {
    const set = new Set<string>(['All']);
    activeItems.forEach((item) => set.add(item.category));
    return Array.from(set);
  }, [activeItems]);

  const visibleItems = useMemo(
    () =>
      selectedCategory === 'All'
        ? activeItems
        : activeItems.filter((item) => item.category === selectedCategory),
    [activeItems, selectedCategory]
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="max-w-2xl">
        <p className="text-xs text-[var(--text-muted)] mb-1">Inside OFFLINE Mysore</p>
        <h1 className="text-3xl sm:text-4xl font-bold font-display mb-3">Studio Vibe &amp; Space</h1>
        <p className="text-sm sm:text-base text-[var(--text-secondary)]">
          Basalt walls, warm directional task lights, and unhurried chairs in Saraswathipuram.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-color)] w-fit">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setSelectedCategory(cat)}
            className={`px-3.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              selectedCategory === cat
                ? 'bg-[#00FF88] text-[#0A0A0F] font-semibold'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {visibleItems.map((item) => (
          <figure
            key={item.id}
            className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] overflow-hidden"
          >
            <div className="aspect-[4/3] overflow-hidden bg-[var(--bg-secondary)]">
              <MediaImage
                src={item.imageUrl}
                alt={item.title}
                fallbackTitle={item.title}
                loading="lazy"
                className="w-full h-full object-cover"
              />
            </div>
            <figcaption className="p-5">
              <p className="text-xs text-[var(--text-muted)] mb-1">{item.category}</p>
              <h2 className="text-base font-semibold font-display mb-1">{item.title}</h2>
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">{item.caption}</p>
            </figcaption>
          </figure>
        ))}
      </div>
    </div>
  );
}
