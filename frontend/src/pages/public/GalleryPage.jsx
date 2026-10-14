import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Images, Play } from 'lucide-react';
import { get, mediaUrl } from '../../services/api';
import { useSeo } from '../../hooks/useSeo';
import { PageHero } from '../../components/public/Reveal';
import { Lightbox } from '../../components/public/Lightbox';
import { EmptyState, ErrorState, Skeleton } from '../../components/ui/Feedback';

export default function GalleryPage() {
  useSeo({ title: 'Gallery', description: 'Photos from 3S Sports Cricket Academy training sessions, teams, trophies and events.', path: '/gallery' });
  const [category, setCategory] = useState('all');
  const [index, setIndex] = useState(null);
  const cats = useQuery({ queryKey: ['gallery-cats'], queryFn: async () => (await get('/gallery/categories/public')).data, staleTime: 5 * 60_000 });
  const items = useQuery({ queryKey: ['gallery-public'], queryFn: async () => (await get('/gallery/public')).data, staleTime: 5 * 60_000 });

  const all = useMemo(() => items.data || [], [items.data]);
  const categories = useMemo(() => (cats.data || []).filter((c) => all.some((i) => i.category?._id === c._id)), [cats.data, all]);
  const visible = useMemo(() => (category === 'all' ? all : all.filter((i) => i.category?._id === category)), [all, category]);

  return (
    <>
      <PageHero eyebrow="Gallery" title="3S SPORTS Gallery" text="Explore our cricket academy, training sessions, teams, trophies and events." image="/media/site/cta-team.webp" />
      <section className="section">
        <div className="container">
          {categories.length > 0 && (
            <div className="gallery-filters" role="group" aria-label="Filter by category">
              <button type="button" className="chip" aria-pressed={category === 'all'} onClick={() => setCategory('all')}>All</button>
              {categories.map((c) => (
                <button key={c._id} type="button" className="chip" aria-pressed={category === c._id} onClick={() => setCategory(c._id)}>{c.name}</button>
              ))}
            </div>
          )}
          {items.isLoading && (
            <div className="gallery-grid">
              {Array.from({ length: 12 }).map((_, i) => <Skeleton key={i} height={160 + (i % 3) * 60} radius={12} style={{ marginBottom: 12 }} />)}
            </div>
          )}
          {items.isError && <ErrorState error={items.error} onRetry={items.refetch} />}
          {!items.isLoading && !items.isError && visible.length === 0 && <EmptyState icon={Images} title="No photos in this category yet" />}
          <div className="gallery-grid">
            {visible.map((g, i) => (
              <button key={g._id} type="button" className="gallery-item" onClick={() => setIndex(i)} aria-label={`Open ${g.kind === 'video' ? 'video' : 'photo'}: ${g.caption || g.category?.name || ''}`}>
                <img src={mediaUrl(g.media.thumbUrl || g.media.url)} alt="" loading="lazy" decoding="async" width={g.media.width ? 640 : undefined} height={g.media.width ? Math.round((640 * g.media.height) / g.media.width) : undefined} />
                {g.kind === 'video' && <span className="gallery-item__play" aria-hidden><span><Play size={24} fill="currentColor" /></span></span>}
                {g.caption && <span className="gallery-item__cap">{g.caption}</span>}
              </button>
            ))}
          </div>
        </div>
      </section>
      {index !== null && <Lightbox items={visible} index={index} onIndex={setIndex} onClose={() => setIndex(null)} />}
    </>
  );
}
