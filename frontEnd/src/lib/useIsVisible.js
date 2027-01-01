import { useEffect, useRef, useState } from 'react';

// Tells a component whether it is on screen, so sliders can pause when nobody sees them.
export const useIsVisible = () => {
  const ref = useRef(null);
  const [isVisible, setIsVisible] = useState(() => typeof IntersectionObserver === 'undefined');

  useEffect(() => {
    if (!ref.current || typeof IntersectionObserver === 'undefined') return undefined;
    const observer = new IntersectionObserver(([entry]) => setIsVisible(entry.isIntersecting));
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);

  return [ref, isVisible];
};

// Index of the last slide whose image should be loaded: only the first one until the
// slider is on screen, then always one ahead. Images already loaded stay loaded.
export const useLastSlideToLoad = (currentIndex, isVisible) => {
  const wanted = isVisible ? currentIndex + 1 : 0;
  const [highest, setHighest] = useState(wanted);
  if (wanted > highest) setHighest(wanted);
  return Math.max(wanted, highest);
};
