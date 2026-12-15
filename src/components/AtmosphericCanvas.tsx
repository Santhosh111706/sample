import { useEffect, useRef } from 'react';
import { useReducedMotion } from 'motion/react';
import { getWmoInfo } from '../utils/wmo';

interface AtmosphericCanvasProps {
  weatherCode: number;
  isDay: boolean;
  cloudCover: number;
  windSpeed: number;
  solarAltitudeDeg: number;
}

interface Star {
  x: number;
  y: number;
  r: number;
  phase: number;
  speed: number;
}

interface Drop {
  x: number;
  y: number;
  len: number;
  speed: number;
  opacity: number;
  depth: number;
}

interface Flake {
  x: number;
  y: number;
  r: number;
  speed: number;
  driftPhase: number;
  opacity: number;
}

interface CloudPuff {
  x: number;
  y: number;
  rx: number;
  ry: number;
  speed: number;
  opacity: number;
}

export function AtmosphericCanvas({
  weatherCode,
  isDay,
  cloudCover,
  windSpeed,
  solarAltitudeDeg,
}: AtmosphericCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reduceMotion = useReducedMotion();
  const info = getWmoInfo(weatherCode);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let width = window.innerWidth;
    let height = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const stars: Star[] = Array.from({ length: 110 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height * 0.68,
      r: 0.6 + Math.random() * 1.4,
      phase: Math.random() * Math.PI * 2,
      speed: 0.008 + Math.random() * 0.02,
    }));

    const isRain =
      info.category === 'rain' ||
      info.category === 'drizzle' ||
      info.category === 'freezing-rain' ||
      info.category === 'thunderstorm';
    const isHeavyRain = weatherCode === 65 || weatherCode === 82 || info.category === 'thunderstorm';
    const isSnow = info.category === 'snow';
    const isFog = info.category === 'fog';
    const isStorm = info.category === 'thunderstorm';

    const dropCount = isHeavyRain ? 140 : isRain ? 80 : 0;
    const drops: Drop[] = Array.from({ length: dropCount }, () => {
      const depth = 0.4 + Math.random() * 0.6;
      return {
        x: Math.random() * (width + 200) - 100,
        y: Math.random() * height,
        len: (10 + Math.random() * 16) * depth,
        speed: (10 + Math.random() * 10) * depth,
        opacity: (0.12 + Math.random() * 0.25) * depth,
        depth,
      };
    });

    const flakeCount = isSnow ? 85 : 0;
    const flakes: Flake[] = Array.from({ length: flakeCount }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 1.2 + Math.random() * 2.8,
      speed: 0.6 + Math.random() * 1.4,
      driftPhase: Math.random() * Math.PI * 2,
      opacity: 0.25 + Math.random() * 0.55,
    }));

    const cloudCount = Math.max(3, Math.round((cloudCover / 100) * 10));
    const clouds: CloudPuff[] = Array.from({ length: cloudCount }, (_, idx) => ({
      x: (idx / cloudCount) * width + Math.random() * 120,
      y: height * (0.08 + Math.random() * 0.38),
      rx: 180 + Math.random() * 240,
      ry: 70 + Math.random() * 90,
      speed: 0.12 + (windSpeed / 140) * 0.45 + Math.random() * 0.12,
      opacity: isFog ? 0.14 : 0.03 + (cloudCover / 100) * 0.07,
    }));

    let lightningAlpha = 0;
    let nextLightningAt = performance.now() + 3500 + Math.random() * 6500;

    const getPalette = (): [string, string, string] => {
      if (isStorm) return ['#070914', '#0F1528', '#111827'];
      if (isFog) return ['#0B1220', '#162033', '#0D1321'];
      if (!isDay) {
        return cloudCover > 65
          ? ['#060A13', '#0D1526', '#090E1A']
          : ['#040711', '#0B1630', '#081020'];
      }
      // Daytime sky hues modulated by cloud cover and solar elevation
      const goldenFactor = solarAltitudeDeg >= -4 && solarAltitudeDeg <= 14;
      if (goldenFactor && cloudCover < 60) {
        return ['#0B152B', '#172544', '#1A1C33'];
      }
      if (cloudCover > 75 || isRain) {
        return ['#0A1322', '#132136', '#090F1B'];
      }
      return ['#081529', '#0E2444', '#070E1D'];
    };

    const [topColor, midColor, botColor] = getPalette();

    const drawFrame = (now: number) => {
      const skyGrad = ctx.createLinearGradient(0, 0, 0, height);
      skyGrad.addColorStop(0, topColor);
      skyGrad.addColorStop(0.52, midColor);
      skyGrad.addColorStop(1, botColor);
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, width, height);

      // Ambient solar or lunar halo
      const haloX = width * (isDay ? 0.76 : 0.78);
      const haloY = height * (isDay ? 0.18 : 0.22);
      const haloGrad = ctx.createRadialGradient(haloX, haloY, 12, haloX, haloY, Math.max(width, height) * 0.55);
      if (isStorm) {
        haloGrad.addColorStop(0, 'rgba(99, 102, 241, 0.14)');
        haloGrad.addColorStop(1, 'rgba(7, 11, 20, 0)');
      } else if (isDay) {
        const sunOpacity = cloudCover > 75 ? 0.14 : 0.26;
        const warmTint = solarAltitudeDeg < 15 ? `rgba(251, 146, 60, ${sunOpacity})` : `rgba(56, 189, 248, ${sunOpacity})`;
        haloGrad.addColorStop(0, warmTint);
        haloGrad.addColorStop(0.45, 'rgba(14, 165, 233, 0.08)');
        haloGrad.addColorStop(1, 'rgba(7, 11, 20, 0)');
      } else {
        haloGrad.addColorStop(0, 'rgba(148, 163, 184, 0.14)');
        haloGrad.addColorStop(0.4, 'rgba(56, 189, 248, 0.05)');
        haloGrad.addColorStop(1, 'rgba(4, 7, 17, 0)');
      }
      ctx.fillStyle = haloGrad;
      ctx.fillRect(0, 0, width, height);

      // Stars at night when sky is not totally overcast
      if (!isDay && cloudCover < 88) {
        const cloudAttenuation = Math.max(0.15, 1 - cloudCover / 100);
        for (const s of stars) {
          if (!reduceMotion) s.phase += s.speed;
          const alpha = (0.28 + 0.55 * (0.5 + 0.5 * Math.sin(s.phase))) * cloudAttenuation;
          ctx.fillStyle = `rgba(226, 232, 240, ${alpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Soft volumetric clouds
      for (const c of clouds) {
        if (!reduceMotion) {
          c.x += c.speed;
          if (c.x - c.rx > width + 80) c.x = -c.rx - 80;
        }
        const cGrad = ctx.createRadialGradient(c.x, c.y, 10, c.x, c.y, c.rx);
        cGrad.addColorStop(0, `rgba(148, 163, 184, ${c.opacity})`);
        cGrad.addColorStop(1, 'rgba(148, 163, 184, 0)');
        ctx.save();
        ctx.translate(c.x, c.y);
        ctx.scale(1, c.ry / c.rx);
        ctx.translate(-c.x, -c.y);
        ctx.fillStyle = cGrad;
        ctx.beginPath();
        ctx.arc(c.x, c.y, c.rx, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Wind-tilted rainfall
      if (drops.length > 0 && !reduceMotion) {
        const windDrift = Math.min(7, Math.max(-7, windSpeed * 0.12));
        ctx.lineCap = 'round';
        for (const d of drops) {
          d.y += d.speed;
          d.x += windDrift * d.depth;
          if (d.y > height + 20) {
            d.y = -20;
            d.x = Math.random() * (width + 200) - 100;
          }
          ctx.strokeStyle = `rgba(186, 230, 253, ${d.opacity})`;
          ctx.lineWidth = 0.8 + d.depth * 0.6;
          ctx.beginPath();
          ctx.moveTo(d.x, d.y);
          ctx.lineTo(d.x - windDrift * 0.8, d.y - d.len);
          ctx.stroke();
        }
      }

      // Snowfall
      if (flakes.length > 0 && !reduceMotion) {
        const windDrift = Math.min(2.2, windSpeed * 0.04);
        for (const f of flakes) {
          f.driftPhase += 0.025;
          f.y += f.speed;
          f.x += windDrift + Math.sin(f.driftPhase) * 0.6;
          if (f.y > height + 10) {
            f.y = -10;
            f.x = Math.random() * width;
          }
          if (f.x > width + 10) f.x = -10;
          ctx.fillStyle = `rgba(241, 245, 249, ${f.opacity})`;
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Subtle thunderstorm sheet flash
      if (isStorm && !reduceMotion) {
        if (now >= nextLightningAt) {
          lightningAlpha = 0.22;
          nextLightningAt = now + 4000 + Math.random() * 8000;
        }
        if (lightningAlpha > 0.005) {
          ctx.fillStyle = `rgba(224, 242, 254, ${lightningAlpha})`;
          ctx.fillRect(0, 0, width, height);
          lightningAlpha *= 0.86;
        }
      }

      if (!reduceMotion) {
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };

    window.addEventListener('resize', resize);
    rafId = window.requestAnimationFrame(drawFrame);

    return () => {
      window.removeEventListener('resize', resize);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [weatherCode, isDay, cloudCover, windSpeed, solarAltitudeDeg, info.category, reduceMotion]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 -z-10 pointer-events-none"
    />
  );
}
