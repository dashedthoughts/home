import { useEffect } from 'react';

// Set the tab title while a page is mounted; put the site default back on the way out.
export const DEFAULT_TITLE = 'ANURAAG DASH · home';
export function useTitle(title) {
  useEffect(() => {
    if (!title) return undefined;
    document.title = title;
    return () => { document.title = DEFAULT_TITLE; };
  }, [title]);
}
