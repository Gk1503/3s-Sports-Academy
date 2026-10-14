import { useEffect } from 'react';

const SITE_NAME = '3S Sports Cricket Academy';
const SITE_URL = (import.meta.env.VITE_SITE_URL || window.location.origin).replace(/\/$/, '');
const DEFAULT_IMAGE = '/media/brand/og-image.jpg';

function setMeta(attr, key, content) {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function setCanonical(href) {
  let el = document.head.querySelector('link[rel="canonical"]');
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', 'canonical');
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

/**
 * Per-page SEO and social metadata for the public site.
 * Pass noindex for private pages (portal, login) so they are never indexed.
 * Pass title: null for the site default title; omit it to leave the title unchanged.
 */
export function useSeo({ title, description, path, image = DEFAULT_IMAGE, noindex = false }) {
  useEffect(() => {
    // title === undefined leaves the current title alone (e.g. portal layout, whose pages set their own).
    const fullTitle = title ? `${title} | ${SITE_NAME}` : `${SITE_NAME} | Cricket Coaching & Training`;
    if (title !== undefined) document.title = fullTitle;
    setMeta('name', 'robots', noindex ? 'noindex, nofollow' : 'index, follow');
    if (noindex) return;
    const url = `${SITE_URL}${path ?? window.location.pathname}`;
    const img = image.startsWith('http') ? image : `${SITE_URL}${image}`;
    if (description) {
      setMeta('name', 'description', description);
      setMeta('property', 'og:description', description);
      setMeta('name', 'twitter:description', description);
    }
    setCanonical(url);
    setMeta('property', 'og:type', 'website');
    setMeta('property', 'og:site_name', SITE_NAME);
    setMeta('property', 'og:title', fullTitle);
    setMeta('property', 'og:url', url);
    setMeta('property', 'og:image', img);
    setMeta('name', 'twitter:card', 'summary_large_image');
    setMeta('name', 'twitter:title', fullTitle);
    setMeta('name', 'twitter:image', img);
  }, [title, description, path, image, noindex]);
}
