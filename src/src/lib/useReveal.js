import { useEffect } from 'react';

// Adds .in to every .reveal when it scrolls into view. One-shot.
export default function useReveal(dep) {
  useEffect(() => {
    const els = document.querySelectorAll('.reveal:not(.in)');
    if (!('IntersectionObserver' in window)) {
      els.forEach((el) => el.classList.add('in'));
      return;
    }
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          // a tall card counts as soon as a good strip of it shows, or it would leave a hole beside the small ones
          if (e.isIntersecting && (e.intersectionRatio >= 0.12 || e.intersectionRect.height >= 64)) {
            e.target.classList.add('in');
            io.unobserve(e.target);
          }
        }),
      { threshold: [0.02, 0.05, 0.08, 0.12] },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [dep]);
}
