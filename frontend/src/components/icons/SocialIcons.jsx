// Simple stroke icons in the same visual style as lucide (brand icons are not shipped by lucide-react).
// All three share the same 18×18 rounded-square frame so they read as one equal-sized set.
const base = { width: 20, height: 20, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true };

export const InstagramIcon = (p) => (
  <svg {...base} {...p}><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r="0.6" fill="currentColor" /></svg>
);
export const YoutubeIcon = (p) => (
  <svg {...base} {...p}><rect x="3" y="3" width="18" height="18" rx="5" /><path d="M10 8.5v7l6-3.5z" fill="currentColor" /></svg>
);
export const FacebookIcon = (p) => (
  <svg {...base} {...p}><rect x="3" y="3" width="18" height="18" rx="5" /><path d="M16 7.5h-1.5A2.5 2.5 0 0 0 12 10v11M9.5 13h6" /></svg>
);
