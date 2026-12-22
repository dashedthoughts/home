import { useEffect, useState } from 'react';

export default function useMedia(query) {
  const [on, setOn] = useState(() => typeof matchMedia !== 'undefined' && matchMedia(query).matches);
  useEffect(() => {
    const m = matchMedia(query), see = () => setOn(m.matches);
    see();
    m.addEventListener('change', see);
    return () => m.removeEventListener('change', see);
  }, [query]);
  return on;
}
