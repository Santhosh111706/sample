import { useState } from 'react';
import { CaretDown, Drop, Sun, SunHorizon, Wind } from '@phosphor-icons/react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import type { DailyPoint, UnitSettings } from '../types/weather';
import {
  formatDayName,
  formatPrecip,
  formatTemp,
  formatTimeInZone,
  formatWind,
  getCompassDirection,
  getUvCategory,
  getWmoInfo,
} from '../utils/wmo';
import { WeatherGlyph } from './WeatherGlyph';

interface DailyForecastPanelProps {
  daily: DailyPoint[];
  timezone: string;
  units: UnitSettings;
}

export function DailyForecastPanel({ daily, timezone, units }: DailyForecastPanelProps) {
  const reduceMotion = useReducedMotion();
  const [expandedDate, setExpandedDate] = useState<string | null>(daily[0]?.date ?? null);
  const [showAllDays, setShowAllDays] = useState(false);

  const visibleDays = showAllDays ? daily : daily.slice(0, 10);
  const overallMin = Math.min(...daily.map((d) => d.tempMin));
  const overallMax = Math.max(...daily.map((d) => d.tempMax));
  const totalSpan = Math.max(1, overallMax - overallMin);

  return (
    <motion.section
      initial={reduceMotion ? false : { opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.45, ease: [0.23, 1, 0.32, 1] }}
      className="atmo-glass rounded-3xl p-5 sm:p-7"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div>
          <h2 className="font-display text-xl sm:text-2xl font-bold text-white tracking-tight">
            16-Day Extended Outlook
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
            Tap any day to inspect solar irradiance, precipitation breakdown, and evapotranspiration.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowAllDays((prev) => !prev)}
          className="rounded-xl bg-white/8 hover:bg-white/14 active:scale-[0.97] border border-white/12 px-3.5 py-2 text-xs font-medium text-sky-300 transition cursor-pointer"
        >
          {showAllDays ? 'Show 10 Days' : `Expand All ${daily.length} Days`}
        </button>
      </div>

      <div className="flex flex-col gap-2">
        {visibleDays.map((day, idx) => {
          const isOpen = expandedDate === day.date;
          const { day: dayLabel, dateLabel } = formatDayName(day.date, idx);
          const wmo = getWmoInfo(day.weatherCode);
          const uvInfo = getUvCategory(day.uvIndexMax);
          const windMax = formatWind(day.windSpeedMax, units.wind);
          const gustMax = formatWind(day.windGustsMax, units.wind);
          const precipTotal = formatPrecip(day.precipSum, units.precip);

          const leftPct = ((day.tempMin - overallMin) / totalSpan) * 100;
          const widthPct = Math.max(6, ((day.tempMax - day.tempMin) / totalSpan) * 100);

          return (
            <div
              key={day.date}
              className={`rounded-2xl border transition-colors ${
                isOpen
                  ? 'bg-white/8 border-sky-400/35'
                  : 'bg-slate-950/38 border-white/8 hover:bg-white/5'
              }`}
            >
              <button
                type="button"
                onClick={() => setExpandedDate(isOpen ? null : day.date)}
                className="w-full px-3.5 sm:px-4 py-3 flex items-center gap-3 text-left cursor-pointer"
              >
                {/* Day & Date */}
                <div className="w-20 sm:w-24 shrink-0">
                  <div className="text-sm font-semibold text-white">{dayLabel}</div>
                  <div className="text-[11px] font-mono text-slate-400">{dateLabel}</div>
                </div>

                {/* Weather Glyph + Precip Prob */}
                <div className="flex items-center gap-2 w-20 sm:w-28 shrink-0">
                  <WeatherGlyph code={day.weatherCode} isDay size={24} />
                  {day.precipProbMax >= 10 ? (
                    <span className="text-xs font-mono text-sky-300 tabular-nums">
                      {Math.round(day.precipProbMax)}%
                    </span>
                  ) : (
                    <span className="text-xs text-slate-400 truncate hidden sm:inline">
                      {wmo.shortLabel}
                    </span>
                  )}
                </div>

                {/* Thermal Range Bar */}
                <div className="flex-1 flex items-center gap-2.5 min-w-[110px]">
                  <span className="w-9 text-right font-mono text-xs sm:text-sm text-sky-300 tabular-nums">
                    {formatTemp(day.tempMin, units.temp, false)}
                  </span>
                  <div className="relative flex-1 h-2 rounded-full bg-slate-900/90 overflow-hidden">
                    <motion.div
                      initial={reduceMotion ? false : { scaleX: 0 }}
                      whileInView={{ scaleX: 1 }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.45, delay: Math.min(idx * 0.03, 0.3) }}
                      style={{
                        left: `${leftPct}%`,
                        width: `${widthPct}%`,
                        transformOrigin: 'left',
                      }}
                      className="absolute top-0 bottom-0 rounded-full bg-gradient-to-r from-sky-400 via-teal-300 to-amber-400"
                    />
                  </div>
                  <span className="w-9 font-mono text-xs sm:text-sm font-semibold text-amber-200 tabular-nums">
                    {formatTemp(day.tempMax, units.temp, false)}
                  </span>
                </div>

                {/* Wind summary on wider screens */}
                <div className="hidden md:flex items-center gap-1.5 w-24 justify-end font-mono text-xs text-slate-300 tabular-nums">
                  <Wind size={14} className="text-sky-400" />
                  <span>
                    {windMax.value} {windMax.label}
                  </span>
                </div>

                <CaretDown
                  size={16}
                  className={`text-slate-400 transition-transform duration-200 shrink-0 ${
                    isOpen ? 'rotate-180 text-sky-300' : ''
                  }`}
                />
              </button>

              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.26, ease: [0.23, 1, 0.32, 1] }}
                    className="overflow-hidden"
                  >
                    <div className="px-4 pb-4 pt-2 border-t border-white/8 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                      <div className="rounded-xl bg-slate-950/50 p-3">
                        <div className="text-slate-400 flex items-center gap-1.5 mb-1">
                          <Drop size={13} className="text-sky-400" />
                          <span>Precipitation</span>
                        </div>
                        <div className="font-mono text-sm font-semibold text-white tabular-nums">
                          {precipTotal.value} {precipTotal.label}
                        </div>
                        <div className="text-[11px] text-slate-400 mt-0.5">
                          {day.precipHours}h wet · Snow {day.snowfallSum.toFixed(1)} cm
                        </div>
                      </div>

                      <div className="rounded-xl bg-slate-950/50 p-3">
                        <div className="text-slate-400 flex items-center gap-1.5 mb-1">
                          <Wind size={13} className="text-sky-400" />
                          <span>Wind & Gusts</span>
                        </div>
                        <div className="font-mono text-sm font-semibold text-white tabular-nums">
                          {windMax.value} / {gustMax.value} {windMax.label}
                        </div>
                        <div className="text-[11px] text-slate-400 mt-0.5">
                          Dominant {getCompassDirection(day.windDirectionDominant)} ({Math.round(day.windDirectionDominant)}°)
                        </div>
                      </div>

                      <div className="rounded-xl bg-slate-950/50 p-3">
                        <div className="text-slate-400 flex items-center gap-1.5 mb-1">
                          <Sun size={13} className="text-amber-300" />
                          <span>UV & Radiation</span>
                        </div>
                        <div className="font-mono text-sm font-semibold text-white tabular-nums">
                          UV {day.uvIndexMax.toFixed(1)}{' '}
                          <span className={`text-[11px] ${uvInfo.colorClass}`}>({uvInfo.label})</span>
                        </div>
                        <div className="text-[11px] text-slate-400 mt-0.5">
                          {day.shortwaveRadiationSum.toFixed(1)} MJ/m² · ET0 {day.et0Sum.toFixed(1)} mm
                        </div>
                      </div>

                      <div className="rounded-xl bg-slate-950/50 p-3">
                        <div className="text-slate-400 flex items-center gap-1.5 mb-1">
                          <SunHorizon size={13} className="text-amber-300" />
                          <span>Daylight</span>
                        </div>
                        <div className="font-mono text-xs font-semibold text-white tabular-nums flex items-center gap-2">
                          <span>{formatTimeInZone(day.sunrise, timezone, units.timeFormat)}</span>
                          <span className="text-slate-400">→</span>
                          <span>{formatTimeInZone(day.sunset, timezone, units.timeFormat)}</span>
                        </div>
                        <div className="text-[11px] text-slate-400 mt-0.5">
                          {(day.daylightDuration / 3600).toFixed(1)}h day · {(day.sunshineDuration / 3600).toFixed(1)}h sun
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>
    </motion.section>
  );
}
