import { useEffect } from 'react';

/** Keeps the browser tab title in step with the current page, e.g. "Dashboard · InternTrack". */
export default function useDocumentTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} · InternTrack` : 'InternTrack';
  }, [title]);
}
