import { useState, useEffect } from 'react';

/**
 * Custom hook to detect mobile screen real estate (< 768px)
 * Allows dynamic switching between Desktop Web and Mobile Phone interfaces.
 */
export function useIsMobile(breakpoint = 768): boolean {
  const [isMobile, setIsMobile] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.innerWidth < breakpoint;
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const mql = window.matchMedia(`(max-width: ${breakpoint - 1}px)`);
    const updateSize = () => {
      setIsMobile(window.innerWidth < breakpoint);
    };

    updateSize();
    mql.addEventListener('change', updateSize);
    window.addEventListener('resize', updateSize);

    return () => {
      mql.removeEventListener('change', updateSize);
      window.removeEventListener('resize', updateSize);
    };
  }, [breakpoint]);

  return isMobile;
}
