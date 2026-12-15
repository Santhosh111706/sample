import { useMemo, useState } from 'react';
import { ChartLineUp, Drop, Waves } from '@phosphor-icons/react';
import { motion, useReducedMotion } from 'motion/react';
import type { FloodData, MarineData, ModelSeries, UnitSettings } from '../types/weather';
import { convertTempValue, formatPrecip, formatTemp, formatWind, getCompassDirection } from '../utils/wmo';

interface MultiModelMarineModuleProps {
  models: ModelSeries[];
  marine: MarineData;
  flood: FloodData;
  units: UnitSettings;
}

type EnsembleMetric = 'temperature' | 'precipitation' | 'windSpeed';

export function MultiModelMarineModule({
  models,
  marine,
  flood,
  units,
}: MultiModelMarineModuleProps) {
  const reduceMotion = useReducedMotion();
  const [metric, setMetric] = useState<EnsembleMetric>('temperature');

  const chartW = 760;
  const chartH = 210;
  const padX = 30;
  const padY = 24;
  const innerW = chartW - padX * 2;
  const innerH = chartH - padY * 2;

  const { minLabel, maxLabel, paths } = useMemo(() => {
    if (models.length === 0) {
      return { minLabel: '--', maxLabel: '--', paths: [] as Array<{ model: ModelSeries; d: string; latest: string }> };
    }

    const allVals: number[] = [];
    for (const m of models) {
      for (const h of m.hourly) {
        const raw = h[metric];
        if (raw !== null) {
          allVals.push(metric === 'temperature' ? convertTempValue(raw, units.temp) : raw);
        }
      }
    }

    const rawMin = allVals.length > 0 ? Math.min(...allVals) : 0;
    const rawMax = allVals.length > 0 ? Math.max(...allVals) : 10;
    const minV = metric === 'temperature' ? Math.floor(rawMin - 1) : 0;
    const maxV = Math.ceil(rawMax + (metric === 'temperature' ? 1 : 2));
    const range = Math.max(1, maxV - minV);

    const computedPaths = models.map((model) => {
      const len = model.hourly.length;
      const pts: Array<{ x: number; y: number }> = [];
      for (let i = 0; i < len; i++) {
        const raw = model.hourly[i][metric];
        if (raw === null) continue;
        const val = metric === 'temperature' ? convertTempValue(raw, units.temp) : raw;
        const x = padX + (len > 1 ? (i / (len - 1)) * innerW : innerW / 2);
        const y = padY + innerH - ((val - minV) / range) * innerH;
        pts.push({ x, y });
      }
      const d = pts
        .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
        .join(' ');

      const peakRaw = Math.max(
        ...model.hourly.map((h) => h[metric] ?? -Infinity)
      );
      let latest = '--';
      if (Number.isFinite(peakRaw)) {
        if (metric === 'temperature') latest = formatTemp(peakRaw, units.temp);
        else if (metric === 'precipitation') {
          const p = formatPrecip(peakRaw, units.precip);
          latest = `${p.value} ${p.label}/h`;
        } else {
          const w = formatWind(peakRaw, units.wind);
          latest = `${w.value} ${w.label}`;
        }
      }
      return { model, d, latest };
    });

    let minLbl = `${minV}`;
    let maxLbl = `${maxV}`;
    if (metric === 'temperature') {
      minLbl = `${minV}°${units.temp}`;
      maxLbl = `${maxV}°${units.temp}`;
    } else if (metric === 'precipitation') {
      minLbl = `0 ${units.precip}`;
      maxLbl = `${formatPrecip(maxV, units.precip).value} ${units.precip}`;
    } else {
      minLbl = `0 ${formatWind(0, units.wind).label}`;
      maxLbl = `${formatWind(maxV, units.wind).value} ${formatWind(maxV, units.wind).label}`;
    }

    return { minLabel: minLbl, maxLabel: maxLbl, paths: computedPaths };
  }, [models, metric, units.temp, units.precip, units.wind, innerH, innerW]);

  return (
    <motion.section
      initial={reduceMotion ? false : { opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.45, ease: [0.23, 1, 0.32, 1] }}
      className="grid grid-cols-1 lg:grid-cols-12 gap-6"
    >
      {/* Multi-Model NWP Ensemble Comparison */}
      <div className="lg:col-span-8 atmo-glass rounded-3xl p-5 sm:p-7 flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="h-9 w-9 rounded-xl bg-sky-400/15 border border-sky-400/30 inline-flex items-center justify-center text-sky-300">
              <ChartLineUp size={18} weight="duotone" />
            </span>
            <div>
              <h2 className="font-display text-xl font-bold text-white tracking-tight">
                Multi-Model NWP Consensus (48h)
              </h2>
              <p className="text-xs text-slate-400">
                Compare ECMWF IFS, NOAA GFS, DWD ICON, CMC GEM, and Open-Meteo Blend
              </p>
            </div>
          </div>

          <div className="inline-flex rounded-xl bg-slate-950/60 border border-white/10 p-1">
            {(
              [
                { id: 'temperature', label: 'Temp' },
                { id: 'precipitation', label: 'Precip' },
                { id: 'windSpeed', label: 'Wind' },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setMetric(item.id)}
                className={`px-3 py-1 rounded-lg text-xs font-medium transition cursor-pointer ${
                  metric === item.id
                    ? 'bg-sky-400/20 text-sky-300 border border-sky-400/30'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-2xl bg-slate-950/45 border border-white/8 p-2">
          <svg viewBox={`0 0 ${chartW} ${chartH}`} className="w-full h-48 sm:h-52">
            {[0, 0.5, 1].map((t) => {
              const y = padY + t * innerH;
              return (
                <line
                  key={t}
                  x1={padX}
                  x2={chartW - padX}
                  y1={y}
                  y2={y}
                  stroke="rgba(148,163,184,0.12)"
                  strokeDasharray="4 4"
                />
              );
            })}
            <text x={padX} y={padY - 7} fill="#94A3B8" fontSize="11" fontFamily="JetBrains Mono, monospace">
              {maxLabel}
            </text>
            <text x={padX} y={chartH - 6} fill="#94A3B8" fontSize="11" fontFamily="JetBrains Mono, monospace">
              {minLabel}
            </text>

            {paths.map(({ model, d }) => (
              <path
                key={model.id}
                d={d}
                fill="none"
                stroke={model.color}
                strokeWidth="2.2"
                strokeLinecap="round"
                opacity="0.9"
              />
            ))}
          </svg>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
          {paths.map(({ model, latest }) => (
            <div key={model.id} className="rounded-xl bg-slate-950/45 border border-white/8 p-2.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-white">
                <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ background: model.color }} />
                <span className="truncate">{model.label}</span>
              </div>
              <div className="text-[10px] text-slate-400 truncate mt-0.5">{model.provider}</div>
              <div className="font-mono text-xs text-sky-300 mt-1 tabular-nums">Peak {latest}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Marine & Hydrology Column */}
      <div className="lg:col-span-4 flex flex-col gap-6">
        {/* Marine / Ocean */}
        <div className="atmo-glass rounded-3xl p-5 flex-1 flex flex-col justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="h-8 w-8 rounded-xl bg-cyan-400/15 border border-cyan-400/30 inline-flex items-center justify-center text-cyan-300">
              <Waves size={17} weight="duotone" />
            </span>
            <div>
              <h3 className="font-display text-lg font-bold text-white">Marine & Swell</h3>
              <p className="text-[11px] text-slate-400">Coastal wave & ocean current grid</p>
            </div>
          </div>

          {marine.available && marine.current ? (
            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="rounded-xl bg-slate-950/45 border border-white/8 p-3">
                <div className="text-slate-400">Wave Height</div>
                <div className="font-mono text-base font-bold text-white tabular-nums mt-0.5">
                  {marine.current.waveHeight?.toFixed(2) ?? '--'} m
                </div>
                <div className="text-[10px] text-slate-400">
                  {marine.current.waveDirection !== null
                    ? `${getCompassDirection(marine.current.waveDirection)} · ${marine.current.wavePeriod?.toFixed(1) ?? '--'}s`
                    : ''}
                </div>
              </div>
              <div className="rounded-xl bg-slate-950/45 border border-white/8 p-3">
                <div className="text-slate-400">Sea Surface Temp</div>
                <div className="font-mono text-base font-bold text-cyan-300 tabular-nums mt-0.5">
                  {marine.current.seaSurfaceTemperature !== null
                    ? formatTemp(marine.current.seaSurfaceTemperature, units.temp)
                    : '--'}
                </div>
                <div className="text-[10px] text-slate-400">
                  Swell {marine.current.swellWaveHeight?.toFixed(2) ?? '--'} m
                </div>
              </div>
              <div className="rounded-xl bg-slate-950/45 border border-white/8 p-3 col-span-2 flex items-center justify-between">
                <span className="text-slate-400">Ocean Current</span>
                <span className="font-mono text-xs font-semibold text-white tabular-nums">
                  {marine.current.oceanCurrentVelocity?.toFixed(2) ?? '--'} m/s{' '}
                  {marine.current.oceanCurrentDirection !== null
                    ? getCompassDirection(marine.current.oceanCurrentDirection)
                    : ''}
                </span>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl bg-slate-950/45 border border-white/8 p-4 text-xs text-slate-400">
              Inland coordinate detected. Marine wave, swell, and SST telemetry activates automatically for coastal and oceanic coordinates.
            </div>
          )}
        </div>

        {/* Hydrology / Flood Discharge */}
        <div className="atmo-glass rounded-3xl p-5 flex-1 flex flex-col justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="h-8 w-8 rounded-xl bg-sky-400/15 border border-sky-400/30 inline-flex items-center justify-center text-sky-300">
              <Drop size={17} weight="duotone" />
            </span>
            <div>
              <h3 className="font-display text-lg font-bold text-white">Hydrology & River Flow</h3>
              <p className="text-[11px] text-slate-400">GloFAS open-source basin discharge</p>
            </div>
          </div>

          {flood.available ? (
            <div className="grid grid-cols-3 gap-2 text-xs">
              <div className="rounded-xl bg-slate-950/45 border border-white/8 p-2.5">
                <div className="text-[10px] text-slate-400">Current Flow</div>
                <div className="font-mono text-sm font-bold text-white tabular-nums mt-0.5">
                  {flood.latestDischarge?.toFixed(1) ?? '--'}
                </div>
                <div className="text-[10px] text-slate-400">m³/s</div>
              </div>
              <div className="rounded-xl bg-slate-950/45 border border-white/8 p-2.5">
                <div className="text-[10px] text-slate-400">Mean</div>
                <div className="font-mono text-sm font-bold text-sky-300 tabular-nums mt-0.5">
                  {flood.meanDischarge?.toFixed(1) ?? '--'}
                </div>
                <div className="text-[10px] text-slate-400">m³/s</div>
              </div>
              <div className="rounded-xl bg-slate-950/45 border border-white/8 p-2.5">
                <div className="text-[10px] text-slate-400">Peak Est</div>
                <div className="font-mono text-sm font-bold text-amber-300 tabular-nums mt-0.5">
                  {flood.maxDischarge?.toFixed(1) ?? '--'}
                </div>
                <div className="text-[10px] text-slate-400">m³/s</div>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl bg-slate-950/45 border border-white/8 p-4 text-xs text-slate-400">
              No major GloFAS river basin grid cell overlaps this coordinate.
            </div>
          )}
        </div>
      </div>
    </motion.section>
  );
}
