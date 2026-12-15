import { Binoculars, Cloud, Lightning, Plant, Sun, ThermometerSimple } from '@phosphor-icons/react';
import { motion, useReducedMotion } from 'motion/react';
import type { HourlyPoint, UnitSettings, WeatherBundle } from '../types/weather';
import { formatTemp } from '../utils/wmo';

interface AtmosphericTelemetryBentoProps {
  data: WeatherBundle;
  units: UnitSettings;
}

export function AtmosphericTelemetryBento({ data, units }: AtmosphericTelemetryBentoProps) {
  const reduceMotion = useReducedMotion();
  const h: HourlyPoint | undefined = data.hourly[0];
  if (!h) return null;

  const cloudLayers = [
    { label: 'Low Stratus (0-2 km)', value: h.cloudCoverLow, color: 'bg-sky-400' },
    { label: 'Mid Altostratus (2-6 km)', value: h.cloudCoverMid, color: 'bg-indigo-400' },
    { label: 'High Cirrus (6+ km)', value: h.cloudCoverHigh, color: 'bg-slate-300' },
  ];

  // Computed Outdoor & Astronomy Indices from real open-source telemetry
  const stargazingScore = Math.max(
    0,
    Math.min(100, Math.round(100 - h.cloudCover * 0.75 - (h.visibility < 10000 ? 20 : 0)))
  );
  const runningScore = Math.max(
    0,
    Math.min(
      100,
      Math.round(
        100 -
          Math.abs(data.current.apparentTemperature - 15) * 2.1 -
          (data.current.precipitation > 0 ? 35 : 0) -
          Math.max(0, data.current.windSpeed - 25) * 1.2
      )
    )
  );
  const solarPvScore = Math.max(0, Math.min(100, Math.round((h.shortwaveRadiation / 900) * 100)));

  return (
    <motion.section
      initial={reduceMotion ? false : { opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.45, ease: [0.23, 1, 0.32, 1] }}
      className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
    >
      {/* Cloud Stratification & Ceiling */}
      <div className="atmo-glass rounded-3xl p-5 sm:p-6 flex flex-col justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <span className="h-8 w-8 rounded-xl bg-sky-400/15 border border-sky-400/30 inline-flex items-center justify-center text-sky-300">
            <Cloud size={17} weight="duotone" />
          </span>
          <div>
            <h3 className="font-display text-lg font-bold text-white">Cloud Stratification</h3>
            <p className="text-[11px] text-slate-400">Multi-altitude cloud deck breakdown</p>
          </div>
        </div>

        <div className="flex flex-col gap-3">
          {cloudLayers.map((layer) => (
            <div key={layer.label}>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-slate-300">{layer.label}</span>
                <span className="font-mono text-white tabular-nums">{Math.round(layer.value)}%</span>
              </div>
              <div className="h-2 rounded-full bg-slate-950/70 overflow-hidden">
                <motion.div
                  initial={reduceMotion ? false : { width: 0 }}
                  whileInView={{ width: `${Math.round(layer.value)}%` }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.5, ease: [0.23, 1, 0.32, 1] }}
                  className={`h-full rounded-full ${layer.color}`}
                />
              </div>
            </div>
          ))}
        </div>

        <div className="rounded-xl bg-slate-950/45 border border-white/8 p-3 flex items-center justify-between text-xs">
          <span className="text-slate-400">Total Sky Cover</span>
          <span className="font-mono font-semibold text-white tabular-nums">
            {Math.round(h.cloudCover)}% · 80m Temp {formatTemp(h.temperature80m, units.temp)}
          </span>
        </div>
      </div>

      {/* Solar Radiation & Boundary Energy */}
      <div className="atmo-glass rounded-3xl p-5 sm:p-6 flex flex-col justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <span className="h-8 w-8 rounded-xl bg-amber-400/15 border border-amber-400/30 inline-flex items-center justify-center text-amber-300">
            <Sun size={17} weight="duotone" />
          </span>
          <div>
            <h3 className="font-display text-lg font-bold text-white">Solar & Radiation Budget</h3>
            <p className="text-[11px] text-slate-400">Shortwave, direct beam, diffuse & DNI</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5 text-xs">
          <div className="rounded-xl bg-slate-950/45 border border-white/8 p-3">
            <div className="text-slate-400">Global Shortwave</div>
            <div className="font-mono text-base font-bold text-amber-300 tabular-nums mt-0.5">
              {Math.round(h.shortwaveRadiation)} <span className="text-[10px] text-slate-400">W/m²</span>
            </div>
          </div>
          <div className="rounded-xl bg-slate-950/45 border border-white/8 p-3">
            <div className="text-slate-400">Direct Normal (DNI)</div>
            <div className="font-mono text-base font-bold text-white tabular-nums mt-0.5">
              {Math.round(h.dni)} <span className="text-[10px] text-slate-400">W/m²</span>
            </div>
          </div>
          <div className="rounded-xl bg-slate-950/45 border border-white/8 p-3">
            <div className="text-slate-400">Diffuse Sky</div>
            <div className="font-mono text-base font-bold text-sky-300 tabular-nums mt-0.5">
              {Math.round(h.diffuseRadiation)} <span className="text-[10px] text-slate-400">W/m²</span>
            </div>
          </div>
          <div className="rounded-xl bg-slate-950/45 border border-white/8 p-3">
            <div className="text-slate-400">Clear-Sky UV Max</div>
            <div className="font-mono text-base font-bold text-white tabular-nums mt-0.5">
              {h.uvIndexClearSky.toFixed(1)}{' '}
              <span className="text-[10px] text-slate-400">({h.uvIndex.toFixed(1)} act)</span>
            </div>
          </div>
        </div>

        <div className="rounded-xl bg-slate-950/45 border border-white/8 p-3 flex items-center justify-between text-xs">
          <span className="text-slate-400 flex items-center gap-1.5">
            <Lightning size={13} className="text-amber-300" />
            Terrestrial Longwave
          </span>
          <span className="font-mono font-semibold text-white tabular-nums">
            {Math.round(h.terrestrialRadiation)} W/m²
          </span>
        </div>
      </div>

      {/* Soil Microclimate & Outdoor Activity Indices */}
      <div className="atmo-glass rounded-3xl p-5 sm:p-6 flex flex-col justify-between gap-4 md:col-span-2 lg:col-span-1">
        <div className="flex items-center gap-2.5">
          <span className="h-8 w-8 rounded-xl bg-emerald-400/15 border border-emerald-400/30 inline-flex items-center justify-center text-emerald-300">
            <Plant size={17} weight="duotone" />
          </span>
          <div>
            <h3 className="font-display text-lg font-bold text-white">Surface, Soil & Indices</h3>
            <p className="text-[11px] text-slate-400">Ground thermodynamics & activity readiness</p>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2 text-xs">
          <div className="rounded-xl bg-slate-950/45 border border-white/8 p-2.5">
            <div className="text-[10px] text-slate-400 flex items-center gap-1">
              <ThermometerSimple size={11} className="text-emerald-300" />
              Soil 0cm
            </div>
            <div className="font-mono text-sm font-bold text-white tabular-nums mt-0.5">
              {formatTemp(h.soilTemp0cm, units.temp)}
            </div>
          </div>
          <div className="rounded-xl bg-slate-950/45 border border-white/8 p-2.5">
            <div className="text-[10px] text-slate-400">Soil Moist</div>
            <div className="font-mono text-sm font-bold text-sky-300 tabular-nums mt-0.5">
              {(h.soilMoisture * 100).toFixed(0)}%
            </div>
          </div>
          <div className="rounded-xl bg-slate-950/45 border border-white/8 p-2.5">
            <div className="text-[10px] text-slate-400">ET0 Rate</div>
            <div className="font-mono text-sm font-bold text-white tabular-nums mt-0.5">
              {h.et0Evapotranspiration.toFixed(2)} mm
            </div>
          </div>
        </div>

        {/* Computed Activity Readiness */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between text-xs rounded-xl bg-slate-950/45 border border-white/8 px-3 py-2">
            <span className="text-slate-300 flex items-center gap-1.5">
              <Binoculars size={14} className="text-sky-300" />
              Stargazing & Sky Clarity
            </span>
            <span className="font-mono font-semibold text-sky-300 tabular-nums">{stargazingScore}/100</span>
          </div>
          <div className="flex items-center justify-between text-xs rounded-xl bg-slate-950/45 border border-white/8 px-3 py-2">
            <span className="text-slate-300">Outdoor Endurance Comfort</span>
            <span className="font-mono font-semibold text-emerald-300 tabular-nums">{runningScore}/100</span>
          </div>
          <div className="flex items-center justify-between text-xs rounded-xl bg-slate-950/45 border border-white/8 px-3 py-2">
            <span className="text-slate-300">Solar PV Generation Yield</span>
            <span className="font-mono font-semibold text-amber-300 tabular-nums">{solarPvScore}%</span>
          </div>
        </div>
      </div>
    </motion.section>
  );
}
