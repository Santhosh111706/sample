import {
  Cloud,
  CloudFog,
  CloudLightning,
  CloudMoon,
  CloudRain,
  CloudSnow,
  CloudSun,
  MoonStars,
  Sun,
} from '@phosphor-icons/react';
import { motion, useReducedMotion } from 'motion/react';
import { getWmoInfo } from '../utils/wmo';

interface WeatherGlyphProps {
  code: number;
  isDay?: boolean;
  size?: number;
  animated?: boolean;
  className?: string;
}

export function WeatherGlyph({
  code,
  isDay = true,
  size = 28,
  animated = false,
  className = '',
}: WeatherGlyphProps) {
  const reduceMotion = useReducedMotion();
  const info = getWmoInfo(code);
  const shouldAnimate = animated && !reduceMotion;

  const renderIcon = () => {
    switch (info.category) {
      case 'clear':
        return isDay ? (
          <Sun size={size} weight="duotone" className="text-amber-300" />
        ) : (
          <MoonStars size={size} weight="duotone" className="text-sky-200" />
        );
      case 'partly-cloudy':
        return isDay ? (
          <CloudSun size={size} weight="duotone" className="text-amber-200" />
        ) : (
          <CloudMoon size={size} weight="duotone" className="text-sky-200" />
        );
      case 'cloudy':
        return <Cloud size={size} weight="duotone" className="text-slate-300" />;
      case 'fog':
        return <CloudFog size={size} weight="duotone" className="text-slate-300" />;
      case 'drizzle':
      case 'rain':
      case 'freezing-rain':
        return <CloudRain size={size} weight="duotone" className="text-sky-400" />;
      case 'snow':
        return <CloudSnow size={size} weight="duotone" className="text-sky-100" />;
      case 'thunderstorm':
        return <CloudLightning size={size} weight="duotone" className="text-indigo-300" />;
      default:
        return <Cloud size={size} weight="duotone" className="text-slate-300" />;
    }
  };

  if (!shouldAnimate) {
    return <span className={`inline-flex items-center justify-center ${className}`}>{renderIcon()}</span>;
  }

  const animateProps =
    info.category === 'clear' && isDay
      ? { rotate: [0, 6, 0, -6, 0], scale: [1, 1.04, 1] }
      : info.category === 'thunderstorm'
        ? { scale: [1, 1.05, 1], opacity: [1, 0.85, 1] }
        : { y: [0, -3, 0] };

  return (
    <motion.span
      aria-hidden="true"
      className={`inline-flex items-center justify-center ${className}`}
      animate={animateProps}
      transition={{
        duration: info.category === 'thunderstorm' ? 2.6 : 5,
        repeat: Infinity,
        ease: 'easeInOut',
      }}
    >
      {renderIcon()}
    </motion.span>
  );
}
