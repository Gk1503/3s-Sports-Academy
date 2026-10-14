import { mediaUrl } from '../services/api';

// Static media folders where every image has a "-thumb.webp" sibling (see docs/MEDIA_INVENTORY.md):
// site/ and coaches/ thumbs are 800px wide (covers ~412px phones at 2x), gallery/ and uploaded thumbs are 640px.
const STATIC_WITH_THUMBS = /^\/media\/(site|coaches|gallery)\/[^/]+\.webp$/;
const thumbWidth = (url) => (/^\/media\/(site|coaches)\//.test(url) ? 800 : 640);

/**
 * src/srcSet props for an image: uses the stored thumbUrl (uploads) or the static -thumb sibling,
 * so phones download ~640px images instead of 1600px originals.
 */
export function responsive(url, thumbUrl) {
  if (!url) return {};
  const thumb = thumbUrl || (STATIC_WITH_THUMBS.test(url) && !url.endsWith('-thumb.webp') ? url.replace(/\.webp$/, '-thumb.webp') : null);
  if (!thumb) return { src: mediaUrl(url) };
  return { src: mediaUrl(url), srcSet: `${mediaUrl(thumb)} ${thumbWidth(url)}w, ${mediaUrl(url)} 1600w` };
}
