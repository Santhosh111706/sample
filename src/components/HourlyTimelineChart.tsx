import { useMemo, useRef, useState } from 'react';
import {
  CaretLeft,
  CaretRight,
  Cloud,
  Drop,
  Lightning,
  Plant,
  Sun,
  Thermometer,
  Wind,
} from '@phosphor-icons/react';
import { motion, useReducedMotion } from 'motion/react';
import type { HourlyPoint, UnitSettings } from '../types/weather';
import {
  convertTempValue,
  formatHourShort,
  formatPrecip,
  formatTemp,
  formatWind,
  getCompassDirection,
  getWmoInfo,
} from '../utils/wmo';
import { WeatherGlyph } from './WeatherGlyph';

type MetricTab = 'temp' | 'precip' | 'wind' | 'solar' | 'atmosphere' | 'soil';

interface HourlyTimelineChartProps {
  hourly: HourlyPoint[];
  units: UnitSettings;
}

const METRIC_TABS: Array<{ id: MetricTab; label: string; icon: typeof Thermometer }> = [
  { id: 'temp', label: 'Temperature', icon: Thermometer },
  { id: 'precip', label: 'Precipitation', icon: Drop },
  { id: 'wind', label: 'Wind Profile', icon: Wind },
  { id: 'solar', label: 'Solar & UV', icon: Sun },
  { id: 'atmosphere', label: 'Clouds & CAPE', icon: Cloud },
  { id: 'soil', label: 'Soil & ET0', icon: Plant },
];

function buildSmoothPath(points: Array<{ x: number; y: number }>): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i];
    const p1 = points[i + 1];
    const cx = ((p0.x + p1.x) / 2).toFixed(1);
    d += ` C ${cx} ${p0.y.toFixed(1)}, ${cx} ${p1.y.toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
  }
  return d;
}

export function HourlyTimelineChart({ hourly, units }: HourlyTimelineChartProps) {
  const reduceMotion = useReducedMotion();
  const [activeTab, setActiveTab] = useState<MetricTab>('temp');
  const [horizonHours, setHorizonHours] = useState<24 | 48 | 72>(48);
  const [selectedIdx, setSelectedIdx] = useState(0);
  const stripRef = useRef<HTMLDivElement>(null);

  const slice = useMemo(() => hourly.slice(0, horizonHours), [hourly, horizonHours]);
  const activePoint = slice[selectedIdx] ?? slice[0];

  const chartW = 920;
  const chartH = 210;
  const padX = 24;
  const padY = 26;
  const innerW = chartW - padX * 2;
  const innerH = chartH - padY * 2;

  const series = useMemo(() => {
    if (slice.length === 0) return null;

    const getX = (i: number) =>
      padX + (slice.length > 1 ? (i / (slice.length - 1)) * innerW : innerW / 2);

    if (activeTab === 'temp') {
      const vals = slice.flatMap((h) => [
        convertTempValue(h.temperature, units.temp),
        convertTempValue(h.apparentTemperature, units.temp),
        convertTempValue(h.dewPoint, units.temp),
      ]);
      const minV = Math.floor(Math.min(...vals) - 2);
      const maxV = Math.ceil(Math.max(...vals) + 2);
      const range = Math.max(1, maxV - minV);
      const toY = (v: number) => padY + innerH - ((v - minV) / range) * innerH;

      const primaryPts = slice.map((h, i) => ({
        x: getX(i),
        y: toY(convertTempValue(h.temperature, units.temp)),
      }));
      const secondaryPts = slice.map((h, i) => ({
        x: getX(i),
        y: toY(convertTempValue(h.apparentTemperature, units.temp)),
      }));
      const tertiaryPts = slice.map((h, i) => ({
        x: getX(i),
        y: toY(convertTempValue(h.dewPoint, units.temp)),
      }));

      return {
        minLabel: `${minV}°`,
        maxLabel: `${maxV}°`,
        primaryColor: '#38BDF8',
        secondaryColor: '#F59E0B',
        tertiaryColor: '#34D399',
        primaryLabel: 'Air Temp',
        secondaryLabel: 'Feels Like',
        tertiaryLabel: 'Dew Point',
        primaryPts,
        secondaryPts,
        tertiaryPts,
        bars: null as number[] | null,
      };
    }

    if (activeTab === 'precip') {
      const maxRain = Math.max(...slice.map((h) => h.precipitation), 2);
      const primaryPts = slice.map((h, i) => ({
        x: getX(i),
        y: padY + innerH - (h.precipProbability / 100) * innerH,
      }));
      const bars = slice.map((h) => (h.precipitation / maxRain) * innerH);
      return {
        minLabel: '0%',
        maxLabel: '100%',
        primaryColor: '#38BDF8',
        secondaryColor: '#60A5FA',
        tertiaryColor: null as string | null,
        primaryLabel: 'Probability (%)',
        secondaryLabel: `Volume (max ${formatPrecip(maxRain, units.precip).value} ${formatPrecip(maxRain, units.precip).label})`,
        tertiaryLabel: null as string | null,
        primaryPts,
        secondaryPts: [] as Array<{ x: number; y: number }>,
        tertiaryPts: [] as Array<{ x: number; y: number }>,
        bars,
      };
    }

    if (activeTab === 'wind') {
      const maxW = Math.max(...slice.map((h) => Math.max(h.windGusts10m, h.windSpeed120m)), 20);
      const toY = (v: number) => padY + innerH - (v / maxW) * innerH;
      const primaryPts = slice.map((h, i) => ({ x: getX(i), y: toY(h.windSpeed10m) }));
      const secondaryPts = slice.map((h, i) => ({ x: getX(i), y: toY(h.windGusts10m) }));
      const tertiaryPts = slice.map((h, i) => ({ x: getX(i), y: toY(h.windSpeed80m) }));
      const maxDisp = formatWind(maxW, units.wind);
      return {
        minLabel: `0 ${maxDisp.label}`,
        maxLabel: `${maxDisp.value} ${maxDisp.label}`,
        primaryColor: '#38BDF8',
        secondaryColor: '#FB7185',
        tertiaryColor: '#A78BFA',
        primaryLabel: 'Surface 10m',
        secondaryLabel: 'Gusts',
        tertiaryLabel: 'Altitude 80m',
        primaryPts,
        secondaryPts,
        tertiaryPts,
        bars: null,
      };
    }

    if (activeTab === 'solar') {
      const maxRad = Math.max(...slice.map((h) => h.shortwaveRadiation), 200);
      const primaryPts = slice.map((h, i) => ({
        x: getX(i),
        y: padY + innerH - (h.shortwaveRadiation / maxRad) * innerH,
      }));
      const secondaryPts = slice.map((h, i) => ({
        x: getX(i),
        y: padY + innerH - (h.directRadiation / maxRad) * innerH,
      }));
      const tertiaryPts = slice.map((h, i) => ({
        x: getX(i),
        y: padY + innerH - (Math.min(12, h.uvIndex) / 12) * innerH,
      }));
      return {
        minLabel: '0 W/m²',
        maxLabel: `${Math.round(maxRad)} W/m²`,
        primaryColor: '#FBBF24',
        secondaryColor: '#FB923C',
        tertiaryColor: '#E879F9',
        primaryLabel: 'Global Solar',
        secondaryLabel: 'Direct Beam',
        tertiaryLabel: 'UV Index (0-12)',
        primaryPts,
        secondaryPts,
        tertiaryPts,
        bars: null,
      };
    }

    if (activeTab === 'atmosphere') {
      const maxCape = Math.max(...slice.map((h) => h.cape), 500);
      const primaryPts = slice.map((h, i) => ({
        x: getX(i),
        y: padY + innerH - (h.cloudCover / 100) * innerH,
      }));
      const secondaryPts = slice.map((h, i) => ({
        x: getX(i),
        y: padY + innerH - (h.cape / maxCape) * innerH,
      }));
      return {
        minLabel: '0%',
        maxLabel: '100% Cloud',
        primaryColor: '#94A3B8',
        secondaryColor: '#818CF8',
        tertiaryColor: null,
        primaryLabel: 'Total Cloud Cover',
        secondaryLabel: `CAPE (max ${Math.round(maxCape)} J/kg)`,
        tertiaryLabel: null,
        primaryPts,
        secondaryPts,
        tertiaryPts: [],
        bars: null,
      };
    }

    // soil & ET0
    const soilTemps = slice.flatMap((h) => [
      convertTempValue(h.soilTemp0cm, units.temp),
      convertTempValue(h.soilTemp6cm, units.temp),
    ]);
    const minS = Math.floor(Math.min(...soilTemps) - 2);
    const maxS = Math.ceil(Math.max(...soilTemps) + 2);
    const rangeS = Math.max(1, maxS - minS);
    const toY = (v: number) => padY + innerH - ((v - minS) / rangeS) * innerH;
    const primaryPts = slice.map((h, i) => ({
      x: getX(i),
      y: toY(convertTempValue(h.soilTemp0cm, units.temp)),
    }));
    const secondaryPts = slice.map((h, i) => ({
      x: getX(i),
      y: toY(convertTempValue(h.soilTemp6cm, units.temp)),
    }));
    return {
      minLabel: `${minS}°`,
      maxLabel: `${maxS}°`,
      primaryColor: '#34D399',
      secondaryColor: '#F59E0B',
      tertiaryColor: null,
      primaryLabel: 'Soil 0 cm',
      secondaryLabel: 'Soil 6 cm',
      tertiaryLabel: null,
      primaryPts,
      secondaryPts,
      tertiaryPts: [],
      bars: null,
    };
  }, [slice, activeTab, units.temp, units.wind, units.precip, innerH, innerW]);

  const scrollRibbon = (dir: -1 | 1) => {
    stripRef.current?.scrollBy({ left: dir * 340, behavior: 'smooth' });
  };

  if (!series || !activePoint) return null;

  const primaryPath = buildSmoothPath(series.primaryPts);
  const secondaryPath = buildSmoothPath(series.secondaryPts);
  const tertiaryPath = buildSmoothPath(series.tertiaryPts);
  const areaPath =
    series.primaryPts.length > 1
      ? `${primaryPath} L ${series.primaryPts[series.primaryPts.length - 1].x.toFixed(1)} ${(padY + innerH).toFixed(1)} L ${series.primaryPts[0].x.toFixed(1)} ${(padY + innerH).toFixed(1)} Z`
      : '';

  const selectedPt = series.primaryPts[selectedIdx] ?? series.primaryPts[0];

  return (
    <motion.section
      initial={reduceMotion ? false : { opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.45, ease: [0.23, 1, 0.32, 1] }}
      className="atmo-glass rounded-3xl p-5 sm:p-7"
    >
      {/* Header & Layer Switcher */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 mb-5">
        <div>
          <h2 className="font-display text-xl sm:text-2xl font-bold text-white tracking-tight">
            Hourly Atmospheric Evolution
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
            Select any telemetry layer or scrub the timeline to inspect boundary-layer conditions.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Horizon toggle */}
          <div className="inline-flex rounded-xl bg-slate-950/60 border border-white/10 p-1">
            {([24, 48, 72] as const).map((h) => (
              <button
                key={h}
                type="button"
                onClick={() => {
                  setHorizonHours(h);
                  if (selectedIdx >= h) setSelectedIdx(h - 1);
                }}
                className={`px-2.5 py-1 rounded-lg text-xs font-mono transition cursor-pointer ${
                  horizonHours === h
                    ? 'bg-sky-400/20 text-sky-300 border border-sky-400/30'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {h}h
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Metric Tabs with shared-element layoutId indicator */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-2 mb-4">
        {METRIC_TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`relative shrink-0 inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs sm:text-sm font-medium transition cursor-pointer ${
                isActive ? 'text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {isActive && (
                <motion.span
                  layoutId="hourly-metric-pill"
                  transition={{ type: 'spring', stiffness: 360, damping: 30 }}
                  className="absolute inset-0 rounded-xl bg-sky-400/18 border border-sky-400/35"
                />
              )}
              <Icon size={16} weight={isActive ? 'duotone' : 'regular'} className="relative z-10 text-sky-300" />
              <span className="relative z-10">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Active Hour Readout Banner */}
      <div className="atmo-glass-subtle rounded-2xl p-3.5 sm:p-4 mb-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <WeatherGlyph code={activePoint.weatherCode} isDay={activePoint.isDay} size={34} />
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-sm font-semibold text-white">
                {formatHourShort(activePoint.time, units.timeFormat)}
              </span>
              <span className="text-xs text-slate-400">
                {activePoint.time.slice(0, 10)} · {getWmoInfo(activePoint.weatherCode).label}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-mono text-slate-300 mt-1 tabular-nums">
              <span>Temp {formatTemp(activePoint.temperature, units.temp)}</span>
              <span>Feels {formatTemp(activePoint.apparentTemperature, units.temp)}</span>
              <span>Precip {activePoint.precipProbability}% ({formatPrecip(activePoint.precipitation, units.precip).value} {formatPrecip(activePoint.precipitation, units.precip).label})</span>
              <span>
                Wind {formatWind(activePoint.windSpeed10m, units.wind).value} {formatWind(activePoint.windSpeed10m, units.wind).label}{' '}
                {getCompassDirection(activePoint.windDirection10m)}
              </span>
              <span className="inline-flex items-center gap-1">
                <Lightning size={12} className="text-indigo-300" />
                CAPE {Math.round(activePoint.cape)} J/kg
              </span>
              <span>Solar {Math.round(activePoint.shortwaveRadiation)} W/m²</span>
            </div>
          </div>
        </div>

        {/* Legend */}
        <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono text-slate-300">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full" style={{ background: series.primaryColor }} />
            {series.primaryLabel}
          </span>
          {series.secondaryLabel && (
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full" style={{ background: series.secondaryColor }} />
              {series.secondaryLabel}
            </span>
          )}
          {series.tertiaryLabel && series.tertiaryColor && (
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full" style={{ background: series.tertiaryColor }} />
              {series.tertiaryLabel}
            </span>
          )}
        </div>
      </div>

      {/* Interactive SVG Chart */}
      <div className="relative w-full overflow-hidden rounded-2xl bg-slate-950/45 border border-white/8 p-2">
        <svg
          viewBox={`0 0 ${chartW} ${chartH}`}
          className="w-full h-48 sm:h-56 select-none touch-pan-y"
          onMouseMove={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const relX = ((e.clientX - rect.left) / rect.width) * chartW;
            const norm = Math.max(0, Math.min(1, (relX - padX) / innerW));
            const idx = Math.round(norm * (slice.length - 1));
            setSelectedIdx(idx);
          }}
        >
          <defs>
            <linearGradient id="atmoAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={series.primaryColor} stopOpacity="0.32" />
              <stop offset="100%" stopColor={series.primaryColor} stopOpacity="0.01" />
            </linearGradient>
          </defs>

          {/* Horizontal reference grid */}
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

          {/* Axis min/max labels */}
          <text x={padX} y={padY - 8} fill="#94A3B8" fontSize="11" fontFamily="JetBrains Mono, monospace">
            {series.maxLabel}
          </text>
          <text x={padX} y={chartH - 6} fill="#94A3B8" fontSize="11" fontFamily="JetBrains Mono, monospace">
            {series.minLabel}
          </text>

          {/* Precip volume bars if precip tab */}
          {series.bars &&
            series.bars.map((barH, i) => {
              const x = series.primaryPts[i].x;
              const barW = Math.max(4, innerW / slice.length - 4);
              return (
                <rect
                  key={i}
                  x={x - barW / 2}
                  y={padY + innerH - barH}
                  width={barW}
                  height={Math.max(2, barH)}
                  rx={2}
                  fill="rgba(56, 189, 248, 0.35)"
                />
              );
            })}

          {/* Area under primary curve */}
          {areaPath && <path d={areaPath} fill="url(#atmoAreaGrad)" />}

          {/* Tertiary & Secondary curves */}
          {tertiaryPath && series.tertiaryColor && (
            <path
              d={tertiaryPath}
              fill="none"
              stroke={series.tertiaryColor}
              strokeWidth="1.75"
              strokeDasharray="4 4"
              opacity={0.85}
            />
          )}
          {secondaryPath && (
            <path
              d={secondaryPath}
              fill="none"
              stroke={series.secondaryColor}
              strokeWidth="2"
              opacity={0.85}
            />
          )}

          {/* Primary curve */}
          <motion.path
            key={`${activeTab}-${horizonHours}`}
            initial={reduceMotion ? false : { pathLength: 0.2, opacity: 0.5 }}
            animate={{ pathLength: 1, opacity: 1 }}
            transition={{ duration: 0.55, ease: [0.23, 1, 0.32, 1] }}
            d={primaryPath}
            fill="none"
            stroke={series.primaryColor}
            strokeWidth="2.8"
            strokeLinecap="round"
          />

          {/* Selected crosshair & active marker */}
          {selectedPt && (
            <>
              <line
                x1={selectedPt.x}
                x2={selectedPt.x}
                y1={padY}
                y2={padY + innerH}
                stroke="rgba(248, 250, 252, 0.35)"
                strokeWidth="1"
              />
              <circle
                cx={selectedPt.x}
                cy={selectedPt.y}
                r={5.5}
                fill={series.primaryColor}
                stroke="#070B14"
                strokeWidth="2.5"
              />
            </>
          )}
        </svg>
      </div>

      {/* Scrollable Hour Cards Ribbon */}
      <div className="relative mt-4">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-mono text-slate-400">
            Hourly Strip ({slice.length}h)
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => scrollRibbon(-1)}
              aria-label="Scroll hourly forecast left"
              className="h-7 w-7 rounded-lg bg-white/8 hover:bg-white/15 border border-white/10 inline-flex items-center justify-center text-slate-200 cursor-pointer"
            >
              <CaretLeft size={14} />
            </button>
            <button
              type="button"
              onClick={() => scrollRibbon(1)}
              aria-label="Scroll hourly forecast right"
              className="h-7 w-7 rounded-lg bg-white/8 hover:bg-white/15 border border-white/10 inline-flex items-center justify-center text-slate-200 cursor-pointer"
            >
              <CaretRight size={14} />
            </button>
          </div>
        </div>

        <div
          ref={stripRef}
          className="flex gap-2.5 overflow-x-auto atmo-scroll pb-2 snap-x"
        >
          {slice.map((h, idx) => {
            const isSelected = idx === selectedIdx;
            return (
              <button
                key={h.time}
                type="button"
                onClick={() => setSelectedIdx(idx)}
                className={`snap-start shrink-0 w-[86px] rounded-2xl p-2.5 flex flex-col items-center gap-1.5 border transition active:scale-[0.97] cursor-pointer ${
                  isSelected
                    ? 'bg-sky-400/20 border-sky-400/50 text-white'
                    : 'bg-slate-950/45 border-white/8 text-slate-300 hover:bg-white/8'
                }`}
              >
                <span className="text-[11px] font-mono text-slate-400">
                  {idx === 0 ? 'Now' : formatHourShort(h.time, units.timeFormat)}
                </span>
                <WeatherGlyph code={h.weatherCode} isDay={h.isDay} size={24} />
                <span className="font-mono text-sm font-semibold text-white tabular-nums">
                  {formatTemp(h.temperature, units.temp, false)}
                </span>
                <span className="text-[10px] font-mono text-sky-300 tabular-nums">
                  {h.precipProbability > 0 ? `${Math.round(h.precipProbability)}%` : `${Math.round(h.cloudCover)}% cld`}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </motion.section>
  );
}
