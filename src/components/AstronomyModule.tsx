import { useEffect, useState } from 'react';
import { MoonStars, SunHorizon } from '@phosphor-icons/react';
import { motion, useReducedMotion } from 'motion/react';
import type { AstronomyData, UnitSettings } from '../types/weather';
import { formatTimeInZone } from '../utils/wmo';

interface AstronomyModuleProps {
  astronomy: AstronomyData;
  timezone: string;
  units: UnitSettings;
}

export function AstronomyModule({ astronomy, timezone, units }: AstronomyModuleProps) {
  const reduceMotion = useReducedMotion();
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  // Compute progress along solar arc from sunrise to sunset (0..1)
  const sr = astronomy.sunrise?.getTime() ?? nowMs - 3600_000;
  const ss = astronomy.sunset?.getTime() ?? nowMs + 3600_000;
  const span = Math.max(1, ss - sr);
  const progress = Math.max(0, Math.min(1, (nowMs - sr) / span));
  const isAboveHorizon = astronomy.solarAltitudeDeg > 0;

  // Parabolic arc coordinates inside 280x110 SVG
  const arcStartX = 24;
  const arcEndX = 256;
  const horizonY = 86;
  const sunX = arcStartX + progress * (arcEndX - arcStartX);
  const sunY = horizonY - Math.sin(progress * Math.PI) * 62;

  // Moon phase SVG mask geometry
  const phase = astronomy.moonPhase;
  const isWaxing = phase < 0.5;
  const rxFactor = Math.abs(Math.cos(phase * 2 * Math.PI));

  return (
    <motion.section
      initial={reduceMotion ? false : { opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.45, ease: [0.23, 1, 0.32, 1] }}
      className="atmo-glass rounded-3xl p-5 sm:p-7 flex flex-col gap-5"
    >
      <div className="flex items-center gap-2.5">
        <span className="h-9 w-9 rounded-xl bg-amber-400/15 border border-amber-400/30 inline-flex items-center justify-center text-amber-300">
          <SunHorizon size={18} weight="duotone" />
        </span>
        <div>
          <h2 className="font-display text-xl font-bold text-white tracking-tight">
            Solar Ephemeris & Lunar Cycle
          </h2>
          <p className="text-xs text-slate-400">
            Real-time celestial altitude, twilight windows, golden hour, and lunar phase
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Solar Trajectory Arc */}
        <div className="atmo-glass-subtle rounded-2xl p-4 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-400">Solar Trajectory</span>
            <span className="font-mono text-amber-300 tabular-nums">
              Alt {astronomy.solarAltitudeDeg.toFixed(1)}° · Az {Math.round(astronomy.solarAzimuthDeg)}°
            </span>
          </div>

          <svg viewBox="0 0 280 110" className="w-full h-28">
            <defs>
              <linearGradient id="solarArcGrad" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#FB923C" />
                <stop offset="50%" stopColor="#FBBF24" />
                <stop offset="100%" stopColor="#F97316" />
              </linearGradient>
            </defs>

            {/* Horizon line */}
            <line
              x1="14"
              x2="266"
              y1={horizonY}
              y2={horizonY}
              stroke="rgba(148,163,184,0.28)"
              strokeDasharray="4 4"
            />

            {/* Solar parabola path */}
            <path
              d={`M ${arcStartX} ${horizonY} Q 140 -38 ${arcEndX} ${horizonY}`}
              fill="none"
              stroke="url(#solarArcGrad)"
              strokeWidth="2.5"
              opacity="0.7"
            />

            {/* Sun Marker */}
            {isAboveHorizon && (
              <>
                <circle cx={sunX} cy={sunY} r="12" fill="rgba(251, 191, 36, 0.22)" />
                <circle cx={sunX} cy={sunY} r="6" fill="#FBBF24" stroke="#FFFBEB" strokeWidth="1.5" />
              </>
            )}

            <text x={arcStartX} y="102" fill="#94A3B8" fontSize="10" fontFamily="JetBrains Mono, monospace">
              {astronomy.sunrise ? formatTimeInZone(astronomy.sunrise, timezone, units.timeFormat) : '--'}
            </text>
            <text x="140" y="102" textAnchor="middle" fill="#FDE68A" fontSize="10" fontFamily="JetBrains Mono, monospace">
              Noon {astronomy.solarNoon ? formatTimeInZone(astronomy.solarNoon, timezone, units.timeFormat) : '--'}
            </text>
            <text x={arcEndX} y="102" textAnchor="end" fill="#94A3B8" fontSize="10" fontFamily="JetBrains Mono, monospace">
              {astronomy.sunset ? formatTimeInZone(astronomy.sunset, timezone, units.timeFormat) : '--'}
            </text>
          </svg>

          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="rounded-lg bg-slate-950/50 p-2">
              <div className="text-[10px] text-slate-400">Dawn / Dusk</div>
              <div className="font-mono text-xs font-semibold text-white tabular-nums">
                {astronomy.dawn ? formatTimeInZone(astronomy.dawn, timezone, units.timeFormat) : '--'} /{' '}
                {astronomy.dusk ? formatTimeInZone(astronomy.dusk, timezone, units.timeFormat) : '--'}
              </div>
            </div>
            <div className="rounded-lg bg-slate-950/50 p-2">
              <div className="text-[10px] text-slate-400">Golden Hour</div>
              <div className="font-mono text-xs font-semibold text-amber-300 tabular-nums">
                {astronomy.goldenHourStart
                  ? formatTimeInZone(astronomy.goldenHourStart, timezone, units.timeFormat)
                  : '--'}
              </div>
            </div>
          </div>
        </div>

        {/* Lunar Phase & Times */}
        <div className="atmo-glass-subtle rounded-2xl p-4 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-1.5 text-slate-400">
              <MoonStars size={14} className="text-sky-300" />
              Lunar Telemetry
            </span>
            <span className="font-mono text-sky-300 tabular-nums">
              {Math.round(astronomy.moonFraction * 100)}% Lit
            </span>
          </div>

          <div className="flex items-center gap-4 py-2">
            {/* Accurate SVG Lunar Disc */}
            <svg viewBox="0 0 80 80" className="h-20 w-20 shrink-0">
              <circle cx="40" cy="40" r="32" fill="#0F172A" stroke="rgba(148,163,184,0.3)" strokeWidth="1.5" />
              <path
                d={
                  isWaxing
                    ? `M 40 8 A 32 32 0 0 1 40 72 A ${32 * rxFactor} 32 0 0 ${phase < 0.25 ? 0 : 1} 40 8`
                    : `M 40 8 A 32 32 0 0 0 40 72 A ${32 * rxFactor} 32 0 0 ${phase < 0.75 ? 1 : 0} 40 8`
                }
                fill="#E2E8F0"
              />
            </svg>

            <div>
              <div className="font-display text-lg font-bold text-white">{astronomy.moonPhaseName}</div>
              <div className="text-xs font-mono text-slate-400 mt-0.5">
                Lunar Age {astronomy.moonAgeDays} days
              </div>
              <div className="text-xs font-mono text-slate-300 mt-1">
                Altitude {astronomy.moonAltitudeDeg.toFixed(1)}°
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="rounded-lg bg-slate-950/50 p-2">
              <div className="text-[10px] text-slate-400">Moonrise</div>
              <div className="font-mono text-xs font-semibold text-white tabular-nums">
                {astronomy.moonrise ? formatTimeInZone(astronomy.moonrise, timezone, units.timeFormat) : 'No rise'}
              </div>
            </div>
            <div className="rounded-lg bg-slate-950/50 p-2">
              <div className="text-[10px] text-slate-400">Moonset</div>
              <div className="font-mono text-xs font-semibold text-white tabular-nums">
                {astronomy.moonset ? formatTimeInZone(astronomy.moonset, timezone, units.timeFormat) : 'No set'}
              </div>
            </div>
          </div>
        </div>
      </div>
    </motion.section>
  );
}
