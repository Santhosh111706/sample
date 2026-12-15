import { FlowerLotus, Leaf, Sparkle } from '@phosphor-icons/react';
import { motion, useReducedMotion } from 'motion/react';
import type { WeatherBundle } from '../types/weather';
import { getUsAqiCategory } from '../utils/wmo';

interface AirQualityModuleProps {
  airQuality: WeatherBundle['airQuality'];
}

export function AirQualityModule({ airQuality }: AirQualityModuleProps) {
  const reduceMotion = useReducedMotion();

  if (!airQuality) {
    return (
      <section className="atmo-glass rounded-3xl p-6 flex flex-col justify-center">
        <h3 className="font-display text-lg font-bold text-white">Air Quality & Aerosols</h3>
        <p className="text-sm text-slate-400 mt-1">
          Atmospheric composition telemetry is temporarily unavailable for this coordinate.
        </p>
      </section>
    );
  }

  const { current, hourly } = airQuality;
  const aqiCat = getUsAqiCategory(current.usAqi);
  const usAqi = current.usAqi ?? 0;
  const ringProgress = Math.min(1, usAqi / 300);
  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - ringProgress);

  const pollutants = [
    { label: 'PM 2.5', value: current.pm2_5, unit: 'µg/m³' },
    { label: 'PM 10', value: current.pm10, unit: 'µg/m³' },
    { label: 'Ozone (O₃)', value: current.ozone, unit: 'µg/m³' },
    { label: 'NO₂', value: current.nitrogenDioxide, unit: 'µg/m³' },
    { label: 'SO₂', value: current.sulphurDioxide, unit: 'µg/m³' },
    { label: 'CO', value: current.carbonMonoxide, unit: 'µg/m³' },
    { label: 'Dust', value: current.dust, unit: 'µg/m³' },
    { label: 'AOD (550nm)', value: current.aerosolOpticalDepth, unit: 'τ' },
  ];

  const pollenEntries = [
    { label: 'Grass', value: current.pollen.grass },
    { label: 'Birch', value: current.pollen.birch },
    { label: 'Alder', value: current.pollen.alder },
    { label: 'Olive', value: current.pollen.olive },
    { label: 'Mugwort', value: current.pollen.mugwort },
    { label: 'Ragweed', value: current.pollen.ragweed },
  ].filter((p) => p.value !== null);

  const aqi24 = hourly.slice(0, 24).map((h) => h.usAqi ?? 0);
  const max24 = Math.max(...aqi24, 50);

  return (
    <motion.section
      initial={reduceMotion ? false : { opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.45, ease: [0.23, 1, 0.32, 1] }}
      className="atmo-glass rounded-3xl p-5 sm:p-7 flex flex-col gap-5"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="h-9 w-9 rounded-xl bg-emerald-400/15 border border-emerald-400/30 inline-flex items-center justify-center text-emerald-300">
            <Leaf size={18} weight="duotone" />
          </span>
          <div>
            <h2 className="font-display text-xl font-bold text-white tracking-tight">
              Air Quality & Atmospheric Chemistry
            </h2>
            <p className="text-xs text-slate-400">
              CAMS global particulate, trace gases, aerosol optical depth, and pollen
            </p>
          </div>
        </div>
        {current.europeanAqi !== null && (
          <span className="rounded-xl bg-white/8 border border-white/10 px-2.5 py-1 text-xs font-mono text-slate-300 tabular-nums">
            EU AQI {Math.round(current.europeanAqi)}
          </span>
        )}
      </div>

      {/* Radial Gauge + Health Summary */}
      <div className="flex flex-col sm:flex-row items-center gap-5 atmo-glass-subtle rounded-2xl p-4">
        <div className="relative h-28 w-28 shrink-0 flex items-center justify-center">
          <svg viewBox="0 0 108 108" className="h-full w-full -rotate-90">
            <circle
              cx="54"
              cy="54"
              r={radius}
              fill="none"
              stroke="rgba(255,255,255,0.1)"
              strokeWidth="8"
            />
            <motion.circle
              cx="54"
              cy="54"
              r={radius}
              fill="none"
              stroke={aqiCat.colorHex}
              strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray={circumference}
              initial={reduceMotion ? false : { strokeDashoffset: circumference }}
              whileInView={{ strokeDashoffset: dashOffset }}
              viewport={{ once: true }}
              transition={{ duration: 0.7, ease: [0.23, 1, 0.32, 1] }}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="font-mono text-2xl font-bold text-white tabular-nums">
              {current.usAqi !== null ? Math.round(current.usAqi) : '--'}
            </span>
            <span className="text-[10px] font-mono uppercase text-slate-400">US AQI</span>
          </div>
        </div>

        <div className="flex-1 text-center sm:text-left">
          <div className="inline-flex items-center gap-2 mb-1">
            <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${aqiCat.bgClass} ${aqiCat.textClass}`}>
              {aqiCat.label}
            </span>
          </div>
          <p className="text-sm text-slate-200 leading-relaxed">{aqiCat.advice}</p>

          {/* 24h AQI Mini Trend */}
          {aqi24.length > 0 && (
            <div className="mt-3">
              <div className="flex items-center justify-between text-[10px] font-mono text-slate-400 mb-1">
                <span>24h AQI Trajectory</span>
                <span>Peak {Math.round(Math.max(...aqi24))}</span>
              </div>
              <div className="flex items-end gap-1 h-7">
                {aqi24.map((val, idx) => (
                  <div
                    key={idx}
                    style={{
                      height: `${Math.max(15, Math.round((val / max24) * 100))}%`,
                      background: getUsAqiCategory(val).colorHex,
                    }}
                    className="flex-1 rounded-t-sm opacity-75"
                    title={`+${idx}h: US AQI ${Math.round(val)}`}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Pollutants Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        {pollutants.map((p) => (
          <div key={p.label} className="rounded-xl bg-slate-950/45 border border-white/8 p-3">
            <div className="text-[11px] text-slate-400">{p.label}</div>
            <div className="font-mono text-base font-semibold text-white tabular-nums mt-0.5">
              {p.value !== null ? (p.value < 10 ? p.value.toFixed(2) : p.value.toFixed(1)) : '--'}{' '}
              <span className="text-[10px] font-normal text-slate-400">{p.unit}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Pollen / Allergen Readout */}
      <div className="rounded-2xl bg-slate-950/45 border border-white/8 p-3.5">
        <div className="flex items-center gap-2 text-xs font-medium text-slate-300 mb-2">
          <FlowerLotus size={15} className="text-amber-300" />
          <span>Aeroallergen & Pollen Concentration (grains/m³)</span>
        </div>
        {pollenEntries.length > 0 ? (
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
            {pollenEntries.map((p) => (
              <div key={p.label} className="rounded-lg bg-white/5 px-2.5 py-1.5 text-center">
                <div className="text-[10px] text-slate-400">{p.label}</div>
                <div className="font-mono text-xs font-semibold text-white tabular-nums">
                  {p.value?.toFixed(1)}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-slate-400 flex items-center gap-1.5">
            <Sparkle size={13} className="text-sky-400" />
            Seasonal pollen model coverage is active primarily across European stations; trace particulates shown above.
          </p>
        )}
      </div>
    </motion.section>
  );
}
