import { homeData } from '../data/siteData';

const RESULT = { data: homeData, isLoading: false, isError: false, error: null, refetch: () => {} };

/** Site content comes from static data bundled with the frontend (no backend). */
export function usePublicHome() {
  return RESULT;
}
