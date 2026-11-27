import { useEffect, useRef, useState } from 'react';

export default function AnimatedNumber({ value, decimals = 0, duration = 450 }) {
  const [displayValue, setDisplayValue] = useState(value ?? 0);
  const prevValueRef = useRef(0);

  useEffect(() => {
    if (value === null || value === undefined || Number.isNaN(Number(value))) {
      return;
    }

    const target = Number(value);
    const start = prevValueRef.current;
    prevValueRef.current = target;

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setDisplayValue(target);
      return;
    }

    let frameId;
    const startTime = performance.now();

    function step(now) {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / duration);
      // Cubic ease-out
      const eased = 1 - (1 - t) ** 3;
      const current = start + (target - start) * eased;
      setDisplayValue(current);

      if (t < 1) {
        frameId = requestAnimationFrame(step);
      } else {
        setDisplayValue(target);
      }
    }

    frameId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frameId);
  }, [value, duration]);

  if (value === null || value === undefined) {
    return <>—</>;
  }

  return <>{Number(displayValue).toFixed(decimals)}</>;
}
