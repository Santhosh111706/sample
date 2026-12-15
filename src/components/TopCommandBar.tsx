import { useEffect, useRef, useState } from 'react';
import {
  ArrowsClockwise,
  BookmarkSimple,
  Crosshair,
  MagnifyingGlass,
  SlidersHorizontal,
  X,
} from '@phosphor-icons/react';
import { AnimatePresence, motion } from 'motion/react';
import { FEATURED_CITIES, searchLocations } from '../services/weatherApi';
import type { GeoLocation, UnitSettings } from '../types/weather';

interface TopCommandBarProps {
  currentLocation: GeoLocation | null;
  savedLocations: GeoLocation[];
  units: UnitSettings;
  isRefreshing: boolean;
  onSelectLocation: (loc: GeoLocation) => void;
  onToggleSave: (loc: GeoLocation) => void;
  onRequestGps: () => void;
  onRefresh: () => void;
  onUpdateUnits: (next: UnitSettings) => void;
}

export function TopCommandBar({
  currentLocation,
  savedLocations,
  units,
  isRefreshing,
  onSelectLocation,
  onToggleSave,
  onRequestGps,
  onRefresh,
  onUpdateUnits,
}: TopCommandBarProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<GeoLocation[]>([]);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searching, setSearching] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const searchWrapRef = useRef<HTMLDivElement>(null);
  const settingsWrapRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Keyboard shortcut: '/' or Ctrl+K focuses search
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.key === '/' && document.activeElement?.tagName !== 'INPUT') || ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k')) {
        e.preventDefault();
        inputRef.current?.focus();
        setSearchOpen(true);
      } else if (e.key === 'Escape') {
        setSearchOpen(false);
        setSettingsOpen(false);
        inputRef.current?.blur();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Outside click closes dropdowns
  useEffect(() => {
    const onPointerDown = (e: MouseEvent) => {
      if (searchWrapRef.current && !searchWrapRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
      }
      if (settingsWrapRef.current && !settingsWrapRef.current.contains(e.target as Node)) {
        setSettingsOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, []);

  // Debounced geocoding search
  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) return;

    const timer = window.setTimeout(async () => {
      setSearching(true);
      try {
        const hits = await searchLocations(trimmed);
        setResults(hits);
      } catch {
        setResults([]);
      } finally {
        setSearching(false);
      }
    }, 260);

    return () => window.clearTimeout(timer);
  }, [query]);

  const isSaved =
    currentLocation !== null &&
    savedLocations.some(
      (s) =>
        Math.abs(s.latitude - currentLocation.latitude) < 0.02 &&
        Math.abs(s.longitude - currentLocation.longitude) < 0.02
    );

  return (
    <header className="sticky top-3 z-40 mx-auto w-full max-w-[1400px] px-4 sm:px-6">
      <div className="atmo-glass rounded-2xl px-3.5 sm:px-5 h-16 flex items-center justify-between gap-3">
        {/* Brand Wordmark */}
        <div className="flex items-center gap-2.5 shrink-0">
          <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-sky-400 to-cyan-500 flex items-center justify-center text-slate-950 font-display font-bold text-lg shadow-lg shadow-sky-500/20">
            Æ
          </div>
          <div className="hidden sm:block leading-tight">
            <div className="font-display font-bold text-sm text-white tracking-tight">
              Aether Observatory
            </div>
            <div className="text-[10px] font-mono uppercase tracking-widest text-sky-300/90">
              Open Meteorology
            </div>
          </div>
        </div>

        {/* Search Input + Dropdown */}
        <div ref={searchWrapRef} className="relative flex-1 max-w-md">
          <div className="flex items-center gap-2 rounded-xl bg-slate-950/65 border border-white/12 focus-within:border-sky-400/60 px-3 h-10 transition">
            <MagnifyingGlass size={16} className="text-slate-400 shrink-0" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onFocus={() => setSearchOpen(true)}
              onChange={(e) => {
                const next = e.target.value;
                setQuery(next);
                setSearchOpen(true);
                if (next.trim().length < 2) {
                  setResults([]);
                  setSearching(false);
                } else {
                  setSearching(true);
                }
              }}
              placeholder="Search any city, region, or peak..."
              aria-label="Search city or location"
              className="w-full bg-transparent text-xs sm:text-sm text-white placeholder:text-slate-400 focus:outline-none"
            />
            {query ? (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setResults([]);
                }}
                aria-label="Clear search"
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X size={14} />
              </button>
            ) : (
              <span className="hidden md:inline rounded bg-white/8 px-1.5 py-0.5 text-[10px] font-mono text-slate-400">
                /
              </span>
            )}
          </div>

          <AnimatePresence>
            {searchOpen && (
              <motion.div
                initial={{ opacity: 0, y: 6, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 4, scale: 0.98 }}
                transition={{ duration: 0.16, ease: [0.23, 1, 0.32, 1] }}
                className="absolute left-0 right-0 mt-2 rounded-2xl atmo-glass p-2 shadow-2xl max-h-80 overflow-y-auto atmo-scroll z-50"
              >
                {query.trim().length >= 2 ? (
                  searching ? (
                    <div className="px-3 py-4 text-xs text-slate-400 font-mono">
                      Searching global Open-Meteo gazetteer...
                    </div>
                  ) : results.length > 0 ? (
                    <div className="flex flex-col gap-1">
                      {results.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            onSelectLocation(item);
                            setSearchOpen(false);
                            setQuery('');
                          }}
                          className="w-full text-left rounded-xl px-3 py-2 hover:bg-white/10 transition flex items-center justify-between gap-2 cursor-pointer"
                        >
                          <div>
                            <div className="text-sm font-medium text-white">{item.name}</div>
                            <div className="text-[11px] text-slate-400">
                              {[item.region, item.country].filter(Boolean).join(', ')}
                            </div>
                          </div>
                          <span className="text-[10px] font-mono text-slate-400 tabular-nums">
                            {item.latitude.toFixed(2)}, {item.longitude.toFixed(2)}
                          </span>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className="px-3 py-4 text-xs text-slate-400">
                      No matching locations found for "{query}".
                    </div>
                  )
                ) : (
                  <div className="flex flex-col gap-2 p-1">
                    {savedLocations.length > 0 && (
                      <div>
                        <div className="px-2 py-1 text-[10px] font-mono uppercase tracking-wider text-sky-300">
                          Saved Locations
                        </div>
                        <div className="flex flex-wrap gap-1.5 px-1">
                          {savedLocations.map((loc) => (
                            <button
                              key={loc.id}
                              type="button"
                              onClick={() => {
                                onSelectLocation(loc);
                                setSearchOpen(false);
                              }}
                              className="rounded-xl bg-white/8 hover:bg-sky-400/20 border border-white/10 px-2.5 py-1.5 text-xs text-slate-100 transition cursor-pointer"
                            >
                              {loc.name}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    <div>
                      <div className="px-2 py-1 text-[10px] font-mono uppercase tracking-wider text-slate-400">
                        Global Weather Stations
                      </div>
                      <div className="grid grid-cols-2 gap-1">
                        {FEATURED_CITIES.map((city) => (
                          <button
                            key={city.id}
                            type="button"
                            onClick={() => {
                              onSelectLocation(city);
                              setSearchOpen(false);
                            }}
                            className="text-left rounded-xl px-2.5 py-1.5 hover:bg-white/10 transition cursor-pointer"
                          >
                            <div className="text-xs font-medium text-white">{city.name}</div>
                            <div className="text-[10px] text-slate-400">{city.country}</div>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={onRequestGps}
            title="Use current GPS location"
            aria-label="Use current GPS location"
            className="h-10 w-10 rounded-xl bg-white/8 hover:bg-white/15 active:scale-[0.97] border border-white/10 inline-flex items-center justify-center text-sky-300 transition cursor-pointer"
          >
            <Crosshair size={18} />
          </button>

          {currentLocation && (
            <button
              type="button"
              onClick={() => onToggleSave(currentLocation)}
              title={isSaved ? 'Remove from saved locations' : 'Save this location'}
              aria-label={isSaved ? 'Remove from saved locations' : 'Save this location'}
              className={`h-10 w-10 rounded-xl border active:scale-[0.97] inline-flex items-center justify-center transition cursor-pointer ${
                isSaved
                  ? 'bg-amber-400/20 border-amber-400/40 text-amber-300'
                  : 'bg-white/8 hover:bg-white/15 border-white/10 text-slate-300'
              }`}
            >
              <BookmarkSimple size={18} weight={isSaved ? 'fill' : 'regular'} />
            </button>
          )}

          <button
            type="button"
            onClick={onRefresh}
            disabled={isRefreshing}
            title="Refresh live weather feeds"
            aria-label="Refresh live weather feeds"
            className="h-10 w-10 rounded-xl bg-white/8 hover:bg-white/15 active:scale-[0.97] border border-white/10 inline-flex items-center justify-center text-slate-200 transition cursor-pointer disabled:opacity-50"
          >
            <ArrowsClockwise size={18} className={isRefreshing ? 'animate-spin text-sky-300' : ''} />
          </button>

          {/* Unit Preferences Popover */}
          <div ref={settingsWrapRef} className="relative">
            <button
              type="button"
              onClick={() => setSettingsOpen((prev) => !prev)}
              aria-label="Open unit settings"
              className="h-10 px-3 rounded-xl bg-white/8 hover:bg-white/15 active:scale-[0.97] border border-white/10 inline-flex items-center gap-1.5 text-xs font-mono text-slate-100 transition cursor-pointer"
            >
              <SlidersHorizontal size={16} className="text-sky-300" />
              <span className="hidden sm:inline">°{units.temp}</span>
            </button>

            <AnimatePresence>
              {settingsOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 6, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 4, scale: 0.97 }}
                  transition={{ duration: 0.16, ease: [0.23, 1, 0.32, 1] }}
                  className="absolute right-0 mt-2 w-64 rounded-2xl atmo-glass p-4 shadow-2xl z-50 flex flex-col gap-3 text-xs"
                >
                  <div className="font-display font-bold text-sm text-white">Telemetry Units</div>

                  <div>
                    <div className="text-slate-400 mb-1">Temperature</div>
                    <div className="grid grid-cols-2 gap-1.5">
                      {(['C', 'F'] as const).map((t) => (
                        <button
                          key={t}
                          type="button"
                          onClick={() => onUpdateUnits({ ...units, temp: t })}
                          className={`py-1.5 rounded-lg font-mono border cursor-pointer ${
                            units.temp === t
                              ? 'bg-sky-400/20 border-sky-400/40 text-sky-200'
                              : 'bg-slate-950/50 border-white/10 text-slate-300'
                          }`}
                        >
                          °{t} ({t === 'C' ? 'Celsius' : 'Fahrenheit'})
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="text-slate-400 mb-1">Wind Speed</div>
                    <div className="grid grid-cols-4 gap-1">
                      {(['kmh', 'mph', 'ms', 'kn'] as const).map((w) => (
                        <button
                          key={w}
                          type="button"
                          onClick={() => onUpdateUnits({ ...units, wind: w })}
                          className={`py-1.5 rounded-lg font-mono border cursor-pointer ${
                            units.wind === w
                              ? 'bg-sky-400/20 border-sky-400/40 text-sky-200'
                              : 'bg-slate-950/50 border-white/10 text-slate-300'
                          }`}
                        >
                          {w}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="text-slate-400 mb-1">Pressure</div>
                    <div className="grid grid-cols-3 gap-1">
                      {(['hPa', 'inHg', 'mmHg'] as const).map((p) => (
                        <button
                          key={p}
                          type="button"
                          onClick={() => onUpdateUnits({ ...units, pressure: p })}
                          className={`py-1.5 rounded-lg font-mono border cursor-pointer ${
                            units.pressure === p
                              ? 'bg-sky-400/20 border-sky-400/40 text-sky-200'
                              : 'bg-slate-950/50 border-white/10 text-slate-300'
                          }`}
                        >
                          {p}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="text-slate-400 mb-1">Clock Format</div>
                    <div className="grid grid-cols-2 gap-1.5">
                      {(['24h', '12h'] as const).map((tf) => (
                        <button
                          key={tf}
                          type="button"
                          onClick={() => onUpdateUnits({ ...units, timeFormat: tf })}
                          className={`py-1.5 rounded-lg font-mono border cursor-pointer ${
                            units.timeFormat === tf
                              ? 'bg-sky-400/20 border-sky-400/40 text-sky-200'
                              : 'bg-slate-950/50 border-white/10 text-slate-300'
                          }`}
                        >
                          {tf}
                        </button>
                      ))}
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </header>
  );
}
