import { useEffect } from 'react';

export function useDocumentTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} | 3S Sports Cricket Academy` : '3S Sports Cricket Academy';
  }, [title]);
}
