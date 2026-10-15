import { useEffect, useState } from 'react';
import { usePrefersReducedMotion } from '../../hooks/useMotion';
import { mediaUrl } from '../../services/api';
import { responsive } from '../../utils/media';

const INTERVAL_MS = 5000;
const MOBILE_QUERY = '(max-width: 767px)';

// The blurred fill is heavily blurred, so the small -thumb sibling is enough where one exists.
const blurSrc = (src) => mediaUrl(responsive(src).srcSet ? src.replace(/\.webp$/, '-thumb.webp') : src);

/**
 * Full-bleed hero background that cross-fades through still photos, one after another.
 * - photos are shown whole (object-fit: contain, never zoomed or cropped); a blurred copy fills any spare space;
 * - only the first photo loads up front (it is the LCP element; phones get `mobileFirst` if given). Each later photo
 *   is fetched one step ahead of the rotation, and the slideshow waits for it rather than fading to an empty slide;
 * - reduced-motion users get the first photo only.
 */
export function HeroSlideshow({ slides, mobileFirst }) {
  const reduce = usePrefersReducedMotion();
  const [index, setIndex] = useState(0);
  const [loaded, setLoaded] = useState(() => new Set());
  const auto = !reduce && slides.length > 1;
  const next = (index + 1) % slides.length;
  // Slides whose images are in the DOM: the current one, plus the next once the current has loaded.
  const mounted = new Set([index, ...loaded]);
  if (auto && loaded.has(index)) mounted.add(next);

  useEffect(() => {
    if (!auto || !loaded.has(next)) return undefined;
    const t = setTimeout(() => setIndex(next), INTERVAL_MS);
    return () => clearTimeout(t);
  }, [auto, next, loaded]);

  const markLoaded = (i) => setLoaded((s) => (s.has(i) ? s : new Set(s).add(i)));

  return (
    <div className="hero-media">
      {slides.map((src, i) => {
        const first = i === 0;
        const img = first ? { src: mediaUrl(src) } : responsive(src);
        return (
          <div
            key={src}
            className={`hero-slide ${i === index ? 'is-active' : ''}`}
            style={mounted.has(i) ? { '--slide-bg': `url("${blurSrc(src)}")`, ...(first && mobileFirst && { '--slide-bg-sm': `url("${mediaUrl(mobileFirst)}")` }) } : undefined}
            aria-hidden="true"
          >
            {mounted.has(i) && (
              <picture>
                {first && mobileFirst && <source media={MOBILE_QUERY} srcSet={mediaUrl(mobileFirst)} />}
                <img
                  {...img}
                  sizes={img.srcSet ? '100vw' : undefined}
                  alt=""
                  fetchPriority={first ? 'high' : undefined}
                  decoding="async"
                  onLoad={() => markLoaded(i)}
                  onError={() => markLoaded(i)} // a broken photo must not stall the rotation
                />
              </picture>
            )}
          </div>
        );
      })}
    </div>
  );
}
