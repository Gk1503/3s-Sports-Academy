/** Media URLs are all static files served from /public, so they are returned unchanged. */
export function mediaUrl(url) {
  return url || '';
}
