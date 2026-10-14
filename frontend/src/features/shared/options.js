import { useQuery } from '@tanstack/react-query';
import { get } from '../../services/api';
import { fullName } from '../../utils/format';

const opts = { staleTime: 5 * 60_000 };

export const useBatchOptions = (enabled = true) =>
  useQuery({ queryKey: ['/batches/options'], queryFn: async () => (await get('/batches/options')).data, enabled, ...opts });

export const useCoachOptions = (enabled = true) =>
  useQuery({ queryKey: ['/coaches/options'], queryFn: async () => (await get('/coaches/options')).data, enabled, ...opts });

export const useStudentOptions = (enabled = true) =>
  useQuery({
    queryKey: ['/students/options'],
    queryFn: async () => (await get('/students/options')).data.map((s) => ({ value: s._id, label: `${fullName(s)} (${s.studentCode})` })),
    enabled,
    ...opts,
  });

export const useProgramOptions = (enabled = true) =>
  useQuery({ queryKey: ['/programs', 'options'], queryFn: async () => (await get('/programs', { limit: 100, sort: 'order' })).data, enabled, ...opts });

export const useMetrics = () => useQuery({ queryKey: ['/performance/metrics'], queryFn: async () => (await get('/performance/metrics')).data, ...opts });

export const toOptions = (list = [], label = (x) => x.name || x.title) => list.map((x) => ({ value: x._id, label: label(x) }));
