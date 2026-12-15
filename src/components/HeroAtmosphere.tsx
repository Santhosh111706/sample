import { useEffect, useState } from 'react';
import {
  Compass,
  Drop,
  Eye,
  Gauge,
  MapPin,
  Mountains,
  NavigationArrow,
  SunHorizon,
  Thermometer,
  WarningDiamond,
  Wind,
} from '@phosphor-icons/react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import type { UnitSettings, WeatherBundle } from '../types/weather';
import {
  convertTempValue,
  formatMinutelyShort,
  formatPrecip,
  formatPressure,
  formatTemp,
  formatVisibility,
  formatWind,
  getBeaufortScale,
  getCompassDirection,
  getDewPointComfort,
  getUvCategory,
  getWmoInfo,
} from '../utils/wmo';
import { AnimatedNumber } from './AnimatedNumber';
import { WeatherGlyph } from './WeatherGlyph';

interface HeroAtmosphereProps {
  data: WeatherBundle;
  units: UnitSettings;
  onRequestGps: () => void;
  gpsLoading: boolean;
}

export function HeroAtmosphere({
  data,
  units,
  onRequestGps,
  gpsLoading,
}: HeroAtmosphereProps) {
  const reduceMotion = useReducedMotion();
  const [clockText, setClockText] = useState('');
  const [alertsExpanded, setAlertsExpanded] = useState(false);

  const { current, location, daily, hourly, minutely15, alerts, timezone } = data;
  const wmo = getWmoInfo(current.weatherCode);
  const today = daily[0];
  const currentHour = hourly[0];

  useEffect(() => {
    const updateClock = () => {
      try {
        const formatted = new Intl.DateTimeFormat('en-US', {
          weekday: 'short',
          month: 'short',
          day: 'numeric',
          hour: 'numeric',
          minute: '2-digit',
          second: '2-digit',
          hour12: units.timeFormat === '12h',
          timeZone: timezone,
        }).format(new Date());
        setClockText(formatted);
      } catch {
        setClockText(new Date().toLocaleTimeString());
      }
    };
    updateClock();
    const timer = window.setInterval(updateClock, 1000);
    return () => window.clearInterval(timer);
  }, [timezone, units.timeFormat]);

  const tempVal = convertTempValue(current.temperature, units.temp);
  const feelsVal = convertTempValue(current.apparentTemperature, units.temp);
  const windFormatted = formatWind(current.windSpeed, units.wind);
  const gustFormatted = formatWind(current.windGusts, units.wind);
  const pressureFormatted = formatPressure(current.pressureMsl, units.pressure);
  const visFormatted = formatVisibility(currentHour?.visibility ?? 20000, units.visibility);
  const beaufort = getBeaufortScale(current.windSpeed);
  const dewPointC = currentHour?.dewPoint ?? current.temperature - 4;
  const dewComfort = getDewPointComfort(dewPointC);
  const uvNow = currentHour?.uvIndex ?? 0;
  const uvInfo = getUvCategory(uvNow);

  // Pressure trend over next 3 hours
  const pressure3h = hourly[3]?.pressureMsl ?? current.pressureMsl;
  const pressureDiff = pressure3h - current.pressureMsl;
  const pressureTrendLabel =
    pressureDiff > 0.8 ? 'Rising' : pressureDiff < -0.8 ? 'Falling' : 'Steady';

  // 15-minute precipitation nowcast summary
  const maxMinutelyPrecip = Math.max(...minutely15.map((m) => m.precipitation), 0.5);
  const totalNext2hPrecip = minutely15.slice(0, 8).reduce((acc, m) => acc + m.precipitation, 0);
  const firstWetIdx = minutely15.findIndex((m) => m.precipitation > 0.05);
  const nowcastHeadline =
    totalNext2hPrecip > 0.2
      ? firstWetIdx === 0
        ? 'Active precipitation on radar grid'
        : `Precipitation arriving around ${formatMinutelyShort(minutely15[firstWetIdx].time, units.timeFormat)}`
      : 'Dry conditions expected for the next 2 hours';

  return (
    <motion.section
      initial={reduceMotion ? false : { opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.23, 1, 0.32, 1] }}
      className="atmo-glass rounded-3xl p-6 md:p-8 relative overflow-hidden"
    >
      {/* Subtle weather-tinted radial highlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-28 -right-28 h-80 w-80 rounded-full blur-3xl opacity-25"
        style={{ background: wmo.accentHex }}
      />

      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left column: Primary Live Atmospheric Readout */}
        <div className="lg:col-span-7 flex flex-col gap-5">
          {/* Location & Live Telemetry Stamp */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-sky-400/15 text-sky-300 border border-sky-400/25">
                <MapPin size={17} weight="duotone" />
              </span>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
                    {location.name}
                  </h1>
                  <span className="rounded-full bg-white/8 border border-white/12 px-2.5 py-0.5 text-[11px] font-mono uppercase tracking-wider text-sky-300">
                    {location.source === 'gps'
                      ? 'GPS Live'
                      : location.source === 'ip'
                        ? 'IP Located'
                        : 'Selected'}
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-slate-400">
                  {[location.region, location.country].filter(Boolean).join(', ')}
                  {' · '}
                  <span className="font-mono text-slate-300 tabular-nums">{clockText}</span>
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onRequestGps}
              disabled={gpsLoading}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white/8 hover:bg-white/14 active:scale-[0.97] border border-white/12 px-3 py-2 text-xs font-medium text-slate-100 transition cursor-pointer disabled:opacity-60"
              title="Re-lock precise GPS coordinates"
            >
              <NavigationArrow
                size={14}
                weight="fill"
                className={gpsLoading ? 'animate-spin text-sky-400' : 'text-sky-400'}
              />
              <span>{gpsLoading ? 'Locating...' : 'Use GPS'}</span>
            </button>
          </div>

          {/* Temperature & Condition Hero */}
          <div className="flex flex-wrap items-center gap-6 py-1">
            <div className="flex items-center gap-4">
              <WeatherGlyph
                code={current.weatherCode}
                isDay={current.isDay}
                size={76}
                animated
                className="drop-shadow-[0_12px_28px_rgba(56,189,248,0.25)]"
              />
              <div className="flex items-start">
                <AnimatedNumber
                  value={tempVal}
                  decimals={0}
                  className="font-display text-6xl sm:text-7xl md:text-8xl font-bold tracking-tighter text-white leading-none"
                />
                <span className="font-display text-2xl sm:text-3xl font-medium text-sky-300 mt-1 ml-1">
                  °{units.temp}
                </span>
              </div>
            </div>

            <div className="flex flex-col gap-1.5 max-w-sm">
              <div className="flex items-center gap-2.5 flex-wrap">
                <span className="text-xl sm:text-2xl font-semibold text-white tracking-tight">
                  {wmo.label}
                </span>
              </div>
              <p className="text-sm text-slate-300 leading-relaxed">{wmo.description}</p>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1 text-xs sm:text-sm text-slate-300 font-mono tabular-nums">
                <span>
                  Feels{' '}
                  <strong className="text-white">
                    <AnimatedNumber value={feelsVal} decimals={0} suffix={`°${units.temp}`} />
                  </strong>
                </span>
                {today && (
                  <>
                    <span>
                      H <strong className="text-amber-300">{formatTemp(today.tempMax, units.temp, false)}</strong>
                    </span>
                    <span>
                      L <strong className="text-sky-300">{formatTemp(today.tempMin, units.temp, false)}</strong>
                    </span>
                  </>
                )}
                <span>
                  Dew <strong className="text-slate-100">{formatTemp(dewPointC, units.temp)}</strong>
                </span>
              </div>
            </div>
          </div>

          {/* Coordinates + Elevation + Telemetry Metadata Strip */}
          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400 font-mono">
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-950/45 border border-white/8 px-2.5 py-1">
              <Compass size={13} className="text-sky-400" />
              {location.latitude.toFixed(4)}°N, {location.longitude.toFixed(4)}°E
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-950/45 border border-white/8 px-2.5 py-1">
              <Mountains size={13} className="text-sky-400" />
              Elev {Math.round(data.elevation)} m
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-950/45 border border-white/8 px-2.5 py-1">
              <SunHorizon size={13} className="text-amber-300" />
              Solar Alt {data.astronomy.solarAltitudeDeg.toFixed(1)}°
            </span>
          </div>

          {/* Active Meteorological Advisories */}
          {alerts.length > 0 && (
            <div className="rounded-2xl border border-amber-400/25 bg-amber-500/10 p-3.5">
              <button
                type="button"
                onClick={() => setAlertsExpanded((prev) => !prev)}
                className="w-full flex items-center justify-between gap-3 text-left cursor-pointer"
              >
                <div className="flex items-center gap-2.5">
                  <WarningDiamond size={18} weight="fill" className="text-amber-300 shrink-0" />
                  <span className="text-sm font-semibold text-amber-100">
                    {alerts.length} Active Atmospheric {alerts.length === 1 ? 'Advisory' : 'Advisories'}
                  </span>
                  <span className="text-xs font-mono text-amber-300/90 hidden sm:inline">
                    {alerts[0].title} ({alerts[0].metric})
                  </span>
                </div>
                <span className="text-xs font-mono text-amber-300">
                  {alertsExpanded ? 'Hide' : 'Inspect'}
                </span>
              </button>

              <AnimatePresence initial={false}>
                {alertsExpanded && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.25, ease: [0.23, 1, 0.32, 1] }}
                    className="overflow-hidden"
                  >
                    <div className="pt-3 mt-3 border-t border-amber-400/20 grid gap-2.5">
                      {alerts.map((alert) => (
                        <div
                          key={alert.id}
                          className="flex items-start justify-between gap-3 text-xs rounded-xl bg-slate-950/40 p-2.5"
                        >
                          <div>
                            <p className="font-semibold text-amber-100">{alert.title}</p>
                            <p className="text-slate-300 mt-0.5">{alert.detail}</p>
                          </div>
                          <span className="shrink-0 font-mono text-amber-300 bg-amber-400/10 px-2 py-0.5 rounded-md">
                            {alert.metric}
                          </span>
                        </div>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}
        </div>

        {/* Right column: 15-Minute Nowcast + Core Telemetry Grid */}
        <div className="lg:col-span-5 flex flex-col gap-4">
          {/* 15-Minute Precipitation Nowcast Bar */}
          <div className="atmo-glass-subtle rounded-2xl p-4">
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="text-xs font-mono uppercase tracking-wider text-sky-300">
                15-Min Precipitation Nowcast
              </span>
              <span className="text-[11px] font-mono text-slate-400 tabular-nums">
                Next 6h
              </span>
            </div>
            <p className="text-xs text-slate-200 mb-3">{nowcastHeadline}</p>
            <div className="flex items-end gap-1 h-14 pt-2" role="img" aria-label="15-minute precipitation forecast bars">
              {minutely15.slice(0, 24).map((m, idx) => {
                const ratio = Math.min(1, m.precipitation / maxMinutelyPrecip);
                const barHeight = m.precipitation > 0 ? Math.max(12, Math.round(ratio * 100)) : 6;
                return (
                  <motion.div
                    key={m.time}
                    initial={reduceMotion ? false : { scaleY: 0 }}
                    animate={{ scaleY: 1 }}
                    transition={{ duration: 0.35, delay: idx * 0.015, ease: [0.23, 1, 0.32, 1] }}
                    style={{ height: `${barHeight}%`, transformOrigin: 'bottom' }}
                    title={`${formatMinutelyShort(m.time, units.timeFormat)}: ${formatPrecip(m.precipitation, units.precip).value} ${formatPrecip(m.precipitation, units.precip).label}`}
                    className={`flex-1 rounded-t-sm transition-colors ${
                      m.precipitation > 0
                        ? 'bg-gradient-to-t from-sky-500 to-cyan-300'
                        : 'bg-white/10'
                    }`}
                  />
                );
              })}
            </div>
            <div className="flex justify-between text-[10px] font-mono text-slate-400 mt-1.5">
              <span>Now</span>
              <span>+2h</span>
              <span>+4h</span>
              <span>+6h</span>
            </div>
          </div>

          {/* 6-Tile Telemetry Quick Matrix */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 gap-3">
            <div className="atmo-glass-subtle rounded-2xl p-3.5">
              <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
                <span>Wind & Gusts</span>
                <Wind size={15} className="text-sky-400" />
              </div>
              <div className="font-mono text-lg font-semibold text-white tabular-nums">
                {windFormatted.value}{' '}
                <span className="text-xs font-normal text-slate-400">{windFormatted.label}</span>
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5">
                {getCompassDirection(current.windDirection)} · Gust {gustFormatted.value} · Bft {beaufort.force}
              </p>
            </div>

            <div className="atmo-glass-subtle rounded-2xl p-3.5">
              <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
                <span>Humidity & Dew</span>
                <Drop size={15} className="text-sky-400" />
              </div>
              <div className="font-mono text-lg font-semibold text-white tabular-nums">
                {Math.round(current.humidity)}
                <span className="text-xs font-normal text-slate-400">%</span>
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5 truncate" title={dewComfort.detail}>
                {dewComfort.label}
              </p>
            </div>

            <div className="atmo-glass-subtle rounded-2xl p-3.5">
              <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
                <span>Pressure (MSL)</span>
                <Gauge size={15} className="text-sky-400" />
              </div>
              <div className="font-mono text-lg font-semibold text-white tabular-nums">
                {pressureFormatted.value}{' '}
                <span className="text-xs font-normal text-slate-400">{pressureFormatted.label}</span>
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5">
                {pressureTrendLabel} ({pressureDiff >= 0 ? '+' : ''}
                {pressureDiff.toFixed(1)} hPa/3h)
              </p>
            </div>

            <div className="atmo-glass-subtle rounded-2xl p-3.5">
              <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
                <span>Visibility & Cloud</span>
                <Eye size={15} className="text-sky-400" />
              </div>
              <div className="font-mono text-lg font-semibold text-white tabular-nums">
                {visFormatted.value}{' '}
                <span className="text-xs font-normal text-slate-400">{visFormatted.label}</span>
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Cloud cover {Math.round(current.cloudCover)}%
              </p>
            </div>

            <div className="atmo-glass-subtle rounded-2xl p-3.5 col-span-2 sm:col-span-1 lg:col-span-2 flex items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-1.5 text-slate-400 text-xs mb-0.5">
                  <Thermometer size={14} className="text-amber-300" />
                  <span>UV Index & Freezing Level</span>
                </div>
                <div className="flex items-baseline gap-2">
                  <span className="font-mono text-lg font-semibold text-white tabular-nums">
                    {uvNow.toFixed(1)}
                  </span>
                  <span className={`text-xs font-medium ${uvInfo.colorClass}`}>{uvInfo.label}</span>
                </div>
              </div>
              <div className="text-right font-mono">
                <div className="text-[11px] text-slate-400">0°C Isotherm</div>
                <div className="text-sm font-semibold text-slate-100 tabular-nums">
                  {Math.round(currentHour?.freezingLevelHeight ?? 0).toLocaleString()} m
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </motion.section>
  );
}
