import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';

/** Keeps list filters, search, sort and page in the URL so views are shareable and survive refresh. */
export function useListParams(defaults = {}) {
  const [sp, setSp] = useSearchParams();
  const params = useMemo(() => {
    const out = { page: 1, limit: 20, ...defaults };
    for (const [k, v] of sp.entries()) out[k] = k === 'page' || k === 'limit' ? Number(v) || out[k] : v;
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sp]);
  const set = useCallback(
    (patch, { resetPage = true } = {}) => {
      setSp(
        (prev) => {
          const next = new URLSearchParams(prev);
          for (const [k, v] of Object.entries(patch)) {
            if (v === '' || v === undefined || v === null || v === 'all') next.delete(k);
            else next.set(k, String(v));
          }
          if (resetPage && !('page' in patch)) next.delete('page');
          return next;
        },
        { replace: true },
      );
    },
    [setSp],
  );
  return [params, set];
}
