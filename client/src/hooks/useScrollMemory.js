import { useLayoutEffect, useRef } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';

/** Scroll position per history entry. Only numbers, kept until the page is reloaded. */
const positions = new Map();

/**
 * Back and Forward return to the place where the person was. The browser tries that itself, but too early: the
 * content is still loading and the page is too short to scroll. `ready` tells when the content is on the page.
 */
export default function useScrollMemory(ready) {
  const { key } = useLocation();
  const target = useRef(useNavigationType() === 'POP' ? positions.get(key) : undefined);

  useLayoutEffect(() => {
    const remember = () => positions.set(key, window.scrollY);
    window.addEventListener('scroll', remember, { passive: true });
    return () => window.removeEventListener('scroll', remember);
  }, [key]);

  useLayoutEffect(() => {
    if (!ready || target.current === undefined) return;
    window.scrollTo(0, target.current);
    target.current = undefined;
  }, [ready]);
}
