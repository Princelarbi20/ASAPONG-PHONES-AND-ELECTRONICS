import React, { useEffect, useRef, useState } from 'react';

// Waits until the visitor scrolls near a section before loading it, so the first
// screen does not compete with requests for sections further down the page.
const LazySection = ({ minHeight = 420, children }) => {
  const ref = useRef(null);
  const [show, setShow] = useState(() => typeof IntersectionObserver === 'undefined');

  useEffect(() => {
    if (show || !ref.current) return undefined;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) setShow(true);
    }, { rootMargin: '600px 0px' });
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [show]);

  return show ? children : <div ref={ref} style={{ minHeight }} aria-hidden="true" />;
};

export default LazySection;
