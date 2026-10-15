import { useEffect, useRef, useState } from 'react';
import { usePrefersReducedMotion } from '../../hooks/useMotion';
import { Pause, Play } from 'lucide-react';
import { mediaUrl } from '../../services/api';

const MOBILE_QUERY = '(max-width: 767px)';

/**
 * Full-bleed background video with a poster-first strategy:
 * - the poster <img> paints immediately (it is the LCP element);
 * - the video source is attached after the browser is idle, sized for the viewport;
 * - reduced-motion and data-saver users only get the poster;
 * - playback failures fall back to the poster silently; a pause control is always offered.
 */
export function HeroVideo({ desktopSrc, mobileSrc, poster, mobilePoster, label = 'Background video' }) {
  const reduce = usePrefersReducedMotion();
  const ref = useRef(null);
  const [src, setSrc] = useState(null);
  const [playing, setPlaying] = useState(false);
  const [paused, setPaused] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (reduce || navigator.connection?.saveData) return undefined;
    const pick = () => setSrc(window.matchMedia(MOBILE_QUERY).matches ? mobileSrc || desktopSrc : desktopSrc);
    if ('requestIdleCallback' in window) {
      const id = window.requestIdleCallback(pick, { timeout: 1500 });
      return () => window.cancelIdleCallback(id);
    }
    const t = setTimeout(pick, 600);
    return () => clearTimeout(t);
  }, [reduce, desktopSrc, mobileSrc]);

  useEffect(() => {
    const v = ref.current;
    if (!v || !src) return;
    v.muted = true; // required for autoplay on every browser
    v.play().catch(() => setPaused(true)); // autoplay blocked: show the play control instead
  }, [src]);

  const toggle = () => {
    const v = ref.current;
    if (!v) return;
    if (v.paused) {
      v.play().then(() => setPaused(false)).catch(() => {});
    } else {
      v.pause();
      setPaused(true);
    }
  };

  const showVideo = src && !failed;
  // The toggle is rendered outside .hero-media: that layer sits at z-index -2 behind the overlay,
  // and a control inside it could not receive clicks.
  return (
    <>
    <div className="hero-media">
      <picture>
        {mobilePoster && <source media={MOBILE_QUERY} srcSet={mediaUrl(mobilePoster)} />}
        <img src={mediaUrl(poster)} alt="" fetchPriority="high" decoding="async" width="1600" height="900" />
      </picture>
      {showVideo && (
        <video
          ref={ref}
          className={playing ? 'is-playing' : ''}
          src={mediaUrl(src)}
          muted
          loop
          playsInline
          preload="auto"
          aria-hidden="true"
          tabIndex={-1}
          disablePictureInPicture
          onPlaying={() => setPlaying(true)}
          onError={() => setFailed(true)}
        />
      )}
    </div>
    {showVideo && (
      <button type="button" className="hero-media__toggle" onClick={toggle} aria-label={paused ? `Play ${label.toLowerCase()}` : `Pause ${label.toLowerCase()}`}>
        {paused ? <Play size={18} aria-hidden /> : <Pause size={18} aria-hidden />}
      </button>
    )}
    </>
  );
}

/** A framed, lazily loaded looping clip (loads only when scrolled near). */
export function VideoPanel({ src, poster, caption }) {
  const reduce = usePrefersReducedMotion();
  const wrap = useRef(null);
  const ref = useRef(null);
  const [near, setNear] = useState(false);
  const [paused, setPaused] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (reduce || navigator.connection?.saveData || !wrap.current) return undefined;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: '300px' });
    io.observe(wrap.current);
    return () => io.disconnect();
  }, [reduce]);

  useEffect(() => {
    if (near && ref.current) {
      ref.current.muted = true;
      ref.current.play().catch(() => setPaused(true));
    }
  }, [near]);

  const toggle = () => {
    const v = ref.current;
    if (!v) return;
    if (v.paused) v.play().then(() => setPaused(false)).catch(() => {});
    else {
      v.pause();
      setPaused(true);
    }
  };

  return (
    <figure ref={wrap} className="video-panel">
      {/* Torn-paper border: a backing layer roughened by an SVG filter, so the video itself stays sharp. */}
      <svg className="video-panel__defs" width="0" height="0" aria-hidden="true" focusable="false">
        <filter id="video-panel-torn" x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency="0.09" numOctaves="3" seed="7" result="noise" />
          <feDisplacementMap in="SourceGraphic" in2="noise" scale="12" xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </svg>
      <div className="video-panel__paper">
        <div className="video-panel__torn" aria-hidden="true" />
        <div className="video-panel__frame">
          {near && !failed ? (
            <video ref={ref} src={mediaUrl(src)} poster={mediaUrl(poster)} muted loop playsInline preload="metadata" onError={() => setFailed(true)} aria-describedby="video-panel-caption" />
          ) : (
            <img src={mediaUrl(poster)} alt="" loading="lazy" decoding="async" />
          )}
          {near && !failed && (
            <button type="button" className="hero-media__toggle" onClick={toggle} aria-label={paused ? 'Play video' : 'Pause video'}>
              {paused ? <Play size={18} aria-hidden /> : <Pause size={18} aria-hidden />}
            </button>
          )}
        </div>
      </div>
      {caption && <figcaption id="video-panel-caption">{caption}</figcaption>}
    </figure>
  );
}
