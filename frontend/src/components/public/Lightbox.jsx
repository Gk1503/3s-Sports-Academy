import { useCallback, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { mediaUrl } from '../../services/api';

/** Full-screen media viewer with keyboard (←/→/Esc) and swipe navigation. */
export function Lightbox({ items, index, onClose, onIndex }) {
  const item = items[index];
  const touch = useRef(null);
  const closeRef = useRef(null);
  const prev = useCallback(() => onIndex((index - 1 + items.length) % items.length), [index, items.length, onIndex]);
  const next = useCallback(() => onIndex((index + 1) % items.length), [index, items.length, onIndex]);

  useEffect(() => {
    const previous = document.activeElement;
    closeRef.current?.focus();
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft') prev();
      if (e.key === 'ArrowRight') next();
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
      previous?.focus?.();
    };
  }, [onClose, prev, next]);

  if (!item) return null;
  return createPortal(
    <div
      className="lightbox"
      role="dialog"
      aria-modal="true"
      aria-label="Image viewer"
      onClick={(e) => e.target === e.currentTarget && onClose()}
      onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        if (touch.current === null) return;
        const dx = e.changedTouches[0].clientX - touch.current;
        if (Math.abs(dx) > 50) (dx > 0 ? prev : next)();
        touch.current = null;
      }}
    >
      <span className="lightbox__count tabular">{index + 1} / {items.length}</span>
      <button ref={closeRef} type="button" className="lightbox__close" onClick={onClose} aria-label="Close viewer"><X size={22} /></button>
      {items.length > 1 && (
        <>
          <button type="button" className="lightbox__btn lightbox__btn--prev" onClick={prev} aria-label="Previous image"><ChevronLeft size={26} /></button>
          <button type="button" className="lightbox__btn lightbox__btn--next" onClick={next} aria-label="Next image"><ChevronRight size={26} /></button>
        </>
      )}
      <figure className="lightbox__figure">
        {item.kind === 'video' ? (
          <video key={item._id} src={mediaUrl(item.media.url)} poster={mediaUrl(item.media.thumbUrl)} controls autoPlay playsInline />
        ) : (
          <img key={item._id} src={mediaUrl(item.media.url)} alt={item.caption || 'Academy photo'} />
        )}
        {item.caption && <figcaption>{item.caption}{item.category?.name ? ` · ${item.category.name}` : ''}</figcaption>}
      </figure>
    </div>,
    document.body,
  );
}
