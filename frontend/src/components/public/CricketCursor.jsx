import { useEffect, useRef } from 'react';

const INTERACTIVE = 'a, button, [role="button"], summary, label[for], select, .lightbox *';
const TEXT_INPUT = 'input:not([type=checkbox]):not([type=radio]):not([type=submit]), textarea';

/** Cricket-ball cursor for mouse users: trails the pointer, spins as it moves, grows over links and pulses on click. */
export function CricketCursor() {
  const ref = useRef(null);

  useEffect(() => {
    const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches && navigator.maxTouchPoints === 0;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const el = ref.current;
    if (!fine || !el) return undefined;

    document.documentElement.classList.add('has-cricket-cursor');
    const pos = { x: -100, y: -100 };
    const target = { x: -100, y: -100 };
    let angle = 0;
    let raf = 0;

    const tick = () => {
      const ease = reduced ? 1 : 0.22;
      const dx = target.x - pos.x;
      const dy = target.y - pos.y;
      pos.x += dx * ease;
      pos.y += dy * ease;
      angle += (dx + dy) * 0.6;
      el.style.transform = `translate3d(${pos.x}px, ${pos.y}px, 0)`;
      el.firstElementChild.style.transform = `rotate(${angle}deg)`;
      raf = requestAnimationFrame(tick);
    };

    const onMove = (e) => {
      target.x = e.clientX;
      target.y = e.clientY;
      el.dataset.visible = 'true';
      const t = e.target instanceof Element ? e.target : null;
      el.dataset.state = t?.closest(TEXT_INPUT) ? 'text' : t?.closest(INTERACTIVE) ? 'link' : 'idle';
    };
    const onLeave = () => { el.dataset.visible = 'false'; };
    const onDown = () => { el.dataset.pressed = 'true'; };
    const onUp = () => { el.dataset.pressed = 'false'; };

    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerdown', onDown);
    window.addEventListener('pointerup', onUp);
    document.documentElement.addEventListener('pointerleave', onLeave);
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      document.documentElement.classList.remove('has-cricket-cursor');
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointerup', onUp);
      document.documentElement.removeEventListener('pointerleave', onLeave);
    };
  }, []);

  return (
    <div ref={ref} className="cricket-cursor" aria-hidden="true" data-visible="false" data-state="idle">
      <svg className="cricket-cursor__ball" viewBox="0 0 32 32" width="32" height="32">
        <defs>
          <radialGradient id="cc-ball" cx="35%" cy="30%" r="75%">
            <stop offset="0" stopColor="#f0524f" />
            <stop offset="0.6" stopColor="#c8161d" />
            <stop offset="1" stopColor="#7d0b10" />
          </radialGradient>
        </defs>
        <circle cx="16" cy="16" r="14" fill="url(#cc-ball)" stroke="#000" strokeOpacity=".35" />
        <path d="M5 8c6 4 6 12 0 16M27 8c-6 4-6 12 0 16" fill="none" stroke="#f5f1e6" strokeWidth="1.4" strokeLinecap="round" />
        <path d="M6.5 6.5c5 4 5 15 0 19M25.5 6.5c-5 4-5 15 0 19" fill="none" stroke="#f5f1e6" strokeWidth="1" strokeDasharray="1.6 2" strokeLinecap="round" />
      </svg>
    </div>
  );
}
