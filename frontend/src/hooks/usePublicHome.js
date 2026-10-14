import { useQuery } from '@tanstack/react-query';
import { get } from '../services/api';

/** Shared homepage/site content — fetched once and reused across public pages. */
export function usePublicHome() {
  return useQuery({ queryKey: ['public-home'], queryFn: async () => (await get('/public/home')).data, staleTime: 5 * 60_000 });
}
