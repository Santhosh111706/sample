import { Compass, Gauge, Lightning, Wind } from '@phosphor-icons/react';
import { motion, useReducedMotion } from 'motion/react';
import type { CurrentWeather, HourlyPoint, UnitSettings } from '../types/weather';
import { formatPressure, formatWind, getBeaufortScale, getCompassDirection } from '../utils/wmo';

interface WindPressureModuleProps {
  current: CurrentWeather;
  currentHour?: HourlyPoint;
  units: UnitSettings;
}

export function WindPressureModule({ current, currentHour, units }: WindPressureModuleProps) {
  const reduceMotion = useReducedMotion();
  const wind10 = formatWind(current.windSpeed, units.wind);
  const wind80 = formatWind(currentHour?.windSpeed80m ?? current.windSpeed * 1.15, units.wind);
  const wind120 = formatWind(currentHour?.windSpeed120m ?? current.windSpeed * 1.25, units.wind);
  const gusts = formatWind(current.windGusts, units.wind);
  const beaufort = getBeaufortScale(current.windSpeed);
  const msl = formatPressure(current.pressureMsl, units.pressure);
  const surfP = formatPressure(current.surfacePressure, units.pressure);

  // Normalized pressure needle angle (-120deg at 960hPa to +120deg at 1050hPa)
  const clampedP = Math.max(960, Math.min(1050, current.pressureMsl));
  const pressureAngle = ((clampedP - 960) / 90) * 240 - 120;

  return (
    <motion.section
      initial={reduceMotion ? false : { opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.45, ease: [0.23, 1, 0.32, 1] }}
      className="atmo-glass rounded-3xl p-5 sm:p-7 flex flex-col gap-5"
    >
      <div className="flex items-center gap-2.5">
        <span className="h-9 w-9 rounded-xl bg-sky-400/15 border border-sky-400/30 inline-flex items-center justify-center text-sky-300">
          <Compass size={18} weight="duotone" />
        </span>
        <div>
          <h2 className="font-display text-xl font-bold text-white tracking-tight">
            Boundary Wind Shear & Barometry
          </h2>
          <p className="text-xs text-slate-400">
            360° directional vector, multi-altitude wind shear, pressure & convective stability
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Animated Wind Compass */}
        <div className="atmo-glass-subtle rounded-2xl p-4 flex flex-col items-center justify-between gap-3">
          <div className="w-full flex items-center justify-between text-xs text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <Wind size={14} className="text-sky-400" />
              Wind Vector
            </span>
            <span className="font-mono text-sky-300">
              {getCompassDirection(current.windDirection)} ({Math.round(current.windDirection)}°)
            </span>
          </div>

          <div className="relative h-36 w-36 flex items-center justify-center">
            <svg viewBox="0 0 140 140" className="h-full w-full">
              <circle
                cx="70"
                cy="70"
                r="60"
                fill="rgba(7, 11, 20, 0.55)"
                stroke="rgba(148, 163, 184, 0.2)"
                strokeWidth="1.5"
              />
              <circle
                cx="70"
                cy="70"
                r="46"
                fill="none"
                stroke="rgba(148, 163, 184, 0.12)"
                strokeDasharray="3 4"
              />
              <text x="70" y="19" textAnchor="middle" fill="#38BDF8" fontSize="10" fontFamily="JetBrains Mono, monospace">
                N
              </text>
              <text x="123" y="74" textAnchor="middle" fill="#94A3B8" fontSize="10" fontFamily="JetBrains Mono, monospace">
                E
              </text>
              <text x="70" y="130" textAnchor="middle" fill="#94A3B8" fontSize="10" fontFamily="JetBrains Mono, monospace">
                S
              </text>
              <text x="17" y="74" textAnchor="middle" fill="#94A3B8" fontSize="10" fontFamily="JetBrains Mono, monospace">
                W
              </text>
            </svg>

            {/* Rotating Compass Arrow */}
            <motion.div
              animate={{ rotate: current.windDirection }}
              transition={
                reduceMotion
                  ? { duration: 0 }
                  : { type: 'spring', stiffness: 90, damping: 16 }
              }
              className="absolute inset-0 flex items-center justify-center pointer-events-none"
            >
              <svg viewBox="0 0 140 140" className="h-full w-full">
                <polygon points="70,22 76,46 70,40 64,46" fill="#38BDF8" />
                <line x1="70" y1="40" x2="70" y2="112" stroke="rgba(56,189,248,0.45)" strokeWidth="2" />
                <circle cx="70" cy="112" r="3" fill="#94A3B8" />
              </svg>
            </motion.div>

            <div className="relative z-10 text-center bg-slate-950/85 rounded-full px-3 py-1.5 border border-white/10">
              <div className="font-mono text-base font-bold text-white tabular-nums leading-none">
                {wind10.value}
              </div>
              <div className="text-[9px] font-mono text-slate-400 mt-0.5">{wind10.label}</div>
            </div>
          </div>

          <div className="w-full grid grid-cols-3 gap-2 text-center pt-1">
            <div className="rounded-lg bg-slate-950/50 py-1.5 px-2">
              <div className="text-[10px] text-slate-400">Gusts</div>
              <div className="font-mono text-xs font-semibold text-amber-300 tabular-nums">
                {gusts.value} {gusts.label}
              </div>
            </div>
            <div className="rounded-lg bg-slate-950/50 py-1.5 px-2">
              <div className="text-[10px] text-slate-400">80m Shear</div>
              <div className="font-mono text-xs font-semibold text-white tabular-nums">
                {wind80.value} {wind80.label}
              </div>
            </div>
            <div className="rounded-lg bg-slate-950/50 py-1.5 px-2">
              <div className="text-[10px] text-slate-400">120m Alt</div>
              <div className="font-mono text-xs font-semibold text-white tabular-nums">
                {wind120.value} {wind120.label}
              </div>
            </div>
          </div>
          <div className="text-[11px] font-mono text-slate-400">
            Beaufort Scale {beaufort.force} · {beaufort.label}
          </div>
        </div>

        {/* Barometer & Atmospheric Stability */}
        <div className="atmo-glass-subtle rounded-2xl p-4 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <Gauge size={14} className="text-sky-400" />
              Barometric Dial
            </span>
            <span className="font-mono text-slate-300">
              {current.pressureMsl >= 1020
                ? 'High Pressure'
                : current.pressureMsl <= 1005
                  ? 'Low System'
                  : 'Normal Ridge'}
            </span>
          </div>

          <div className="relative h-32 flex items-center justify-center">
            <svg viewBox="0 0 180 115" className="w-44 h-28">
              <path
                d="M 25 98 A 68 68 0 1 1 155 98"
                fill="none"
                stroke="rgba(148,163,184,0.18)"
                strokeWidth="10"
                strokeLinecap="round"
              />
              <path
                d="M 25 98 A 68 68 0 1 1 155 98"
                fill="none"
                stroke="url(#baroGrad)"
                strokeWidth="10"
                strokeLinecap="round"
                opacity="0.7"
              />
              <defs>
                <linearGradient id="baroGrad" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#818CF8" />
                  <stop offset="50%" stopColor="#38BDF8" />
                  <stop offset="100%" stopColor="#F59E0B" />
                </linearGradient>
              </defs>
              <g transform={`translate(90, 78) rotate(${pressureAngle})`}>
                <line x1="0" y1="0" x2="0" y2="-50" stroke="#F8FAFC" strokeWidth="2.5" strokeLinecap="round" />
                <circle cx="0" cy="0" r="4.5" fill="#38BDF8" />
              </g>
            </svg>
            <div className="absolute bottom-1 text-center">
              <div className="font-mono text-xl font-bold text-white tabular-nums">
                {msl.value} <span className="text-xs font-normal text-slate-400">{msl.label}</span>
              </div>
              <div className="text-[10px] font-mono text-slate-400">
                Surface {surfP.value} {surfP.label}
              </div>
            </div>
          </div>

          {/* Convective & Moisture Thermodynamics */}
          <div className="grid grid-cols-2 gap-2 pt-1 text-xs">
            <div className="rounded-lg bg-slate-950/50 p-2">
              <div className="text-[10px] text-slate-400 flex items-center gap-1">
                <Lightning size={11} className="text-indigo-300" />
                CAPE / Lifted Idx
              </div>
              <div className="font-mono text-xs font-semibold text-white tabular-nums mt-0.5">
                {Math.round(currentHour?.cape ?? 0)} J/kg · {(currentHour?.liftedIndex ?? 0).toFixed(1)}
              </div>
            </div>
            <div className="rounded-lg bg-slate-950/50 p-2">
              <div className="text-[10px] text-slate-400">VPD / CIN</div>
              <div className="font-mono text-xs font-semibold text-white tabular-nums mt-0.5">
                {(currentHour?.vapourPressureDeficit ?? 0).toFixed(2)} kPa · {Math.round(currentHour?.cin ?? 0)}
              </div>
            </div>
          </div>
        </div>
      </div>
    </motion.section>
  );
}
