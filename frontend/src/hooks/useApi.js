import { useMutation, useQuery, useQueryClient, keepPreviousData } from '@tanstack/react-query';
import { toast } from 'sonner';
import { get } from '../services/api';

/** Query a list/object endpoint. Key includes params so filters cache independently. */
export function useApiQuery(url, params, options = {}) {
  return useQuery({
    queryKey: [url, params ?? null],
    queryFn: () => get(url, params),
    placeholderData: options.keepPrevious ? keepPreviousData : undefined,
    enabled: options.enabled ?? Boolean(url),
    ...options,
  });
}

/**
 * Mutation that shows toasts and invalidates related queries by URL prefix.
 * invalidate: array of URL prefixes, e.g. ['/students'].
 */
export function useApiMutation(fn, { invalidate = [], success, onSuccess, onError } = {}) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: async (data, vars) => {
      await Promise.all(
        invalidate.map((prefix) => qc.invalidateQueries({ predicate: (q) => typeof q.queryKey[0] === 'string' && q.queryKey[0].startsWith(prefix) })),
      );
      if (success) toast.success(typeof success === 'function' ? success(data, vars) : success);
      onSuccess?.(data, vars);
    },
    onError: (err, vars) => {
      toast.error(err.message || 'Something went wrong');
      onError?.(err, vars);
    },
  });
}
