import { useEffect, useRef } from 'react';

// Moves keyboard/screen-reader focus to the page heading whenever the page
// mounts (i.e. on route change), so users aren't stranded on stale focus.
export function useFocusHeading() {
  const headingRef = useRef(null);

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  return headingRef;
}
