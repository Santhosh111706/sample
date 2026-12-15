import { useEffect, useState } from 'react';
import { useReducedMotion, useSpring } from 'motion/react';

interface AnimatedNumberProps {
  value: number;
  decimals?: number;
  suffix?: string;
  className?: string;
}

export function AnimatedNumber({
  value,
  decimals = 0,
  suffix = '',
  className = '',
}: AnimatedNumberProps) {
  const reduceMotion = useReducedMotion();
  const spring = useSpring(value, { stiffness: 120, damping: 22, mass: 0.8 });
  const [springDisplay, setSpringDisplay] = useState(() => value.toFixed(decimals));

  useEffect(() => {
    if (reduceMotion) return;
    spring.set(value);
  }, [value, reduceMotion, spring]);

  useEffect(() => {
    if (reduceMotion) return;
    const unsubscribe = spring.on('change', (latest) => {
      setSpringDisplay(latest.toFixed(decimals));
    });
    return unsubscribe;
  }, [spring, decimals, reduceMotion]);

  const display = reduceMotion ? value.toFixed(decimals) : springDisplay;

  return (
    <span className={`tabular-nums ${className}`}>
      {display}
      {suffix}
    </span>
  );
}
