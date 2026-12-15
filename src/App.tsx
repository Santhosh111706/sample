import { useCallback, useEffect, useState } from 'react';
import { MapPin, WarningCircle } from '@phosphor-icons/react';
import { MotionConfig } from 'motion/react';
import { AirQualityModule } from './components/AirQualityModule';
import { AstronomyModule } from './components/AstronomyModule';
import { AtmosphericCanvas } from './components/AtmosphericCanvas';
import { AtmosphericTelemetryBento } from './components/AtmosphericTelemetryBento';
import { DailyForecastPanel } from './components/DailyForecastPanel';
import { HeroAtmosphere } from './components/HeroAtmosphere';
import { HourlyTimelineChart } from './components/HourlyTimelineChart';
import { LiveRadarMap } from './components/LiveRadarMap';
import { LoadingSkeleton } from './components/LoadingSkeleton';
import { MultiModelMarineModule } from './components/MultiModelMarineModule';
import { TopCommandBar } from './components/TopCommandBar';
import { WindPressureModule } from './components/WindPressureModule';
import {
  fetchRadarMeta,
  fetchWeatherBundle,
  resolveCurrentLocation,
} from './services/weatherApi';
import type { GeoLocation, RadarMeta, UnitSettings, WeatherBundle } from './types/weather';

const UNITS_STORAGE_KEY = 'aether_units_v1';
const SAVED_LOCS_KEY = 'aether_saved_locations_v1';

const DEFAULT_UNITS: UnitSettings = {
  temp: 'C',
  wind: 'kmh',
  pressure: 'hPa',
  precip: 'mm',
  visibility: 'km',
  timeFormat: '24h',
};

function readStoredUnits(): UnitSettings {
  try {
    const raw = localStorage.getItem(UNITS_STORAGE_KEY);
    if (!raw) return DEFAULT_UNITS;
    return { ...DEFAULT_UNITS, ...(JSON.parse(raw) as Partial<UnitSettings>) };
  } catch {
    return DEFAULT_UNITS;
  }
}

function readSavedLocations(): GeoLocation[] {
  try {
    const raw = localStorage.getItem(SAVED_LOCS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as GeoLocation[]) : [];
  } catch {
    return [];
  }
}

export function App() {
  const [units, setUnits] = useState<UnitSettings>(readStoredUnits);
  const [savedLocations, setSavedLocations] = useState<GeoLocation[]>(readSavedLocations);
  const [activeLocation, setActiveLocation] = useState<GeoLocation | null>(null);
  const [weather, setWeather] = useState<WeatherBundle | null>(null);
  const [radarMeta, setRadarMeta] = useState<RadarMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadWeatherForLocation = useCallback(async (loc: GeoLocation, isRefresh = false) => {
    setErrorMsg(null);
    if (isRefresh) setRefreshing(true);
    else setLoading(true);

    try {
      const [bundle, radar] = await Promise.all([
        fetchWeatherBundle(loc),
        fetchRadarMeta(),
      ]);
      setWeather(bundle);
      setActiveLocation(bundle.location);
      if (radar) setRadarMeta(radar);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to fetch open-source weather feeds.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  // Initial automatic location resolution (GPS with seamless IP fallback)
  useEffect(() => {
    let mounted = true;
    (async () => {
      const loc = await resolveCurrentLocation(true);
      if (!mounted) return;
      await loadWeatherForLocation(loc);
    })();
    return () => {
      mounted = false;
    };
  }, [loadWeatherForLocation]);

  // Periodic background telemetry refresh every 10 minutes
  useEffect(() => {
    if (!activeLocation) return;
    const timer = window.setInterval(() => {
      loadWeatherForLocation(activeLocation, true);
    }, 600_000);
    return () => window.clearInterval(timer);
  }, [activeLocation, loadWeatherForLocation]);

  const handleRequestGps = async () => {
    setGpsLoading(true);
    try {
      const loc = await resolveCurrentLocation(true);
      await loadWeatherForLocation(loc, Boolean(weather));
    } finally {
      setGpsLoading(false);
    }
  };

  const handleSelectLocation = (loc: GeoLocation) => {
    loadWeatherForLocation(loc, Boolean(weather));
  };

  const handleUpdateUnits = (next: UnitSettings) => {
    setUnits(next);
    try {
      localStorage.setItem(UNITS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  };

  const handleToggleSave = (loc: GeoLocation) => {
    setSavedLocations((prev) => {
      const exists = prev.some(
        (s) =>
          Math.abs(s.latitude - loc.latitude) < 0.02 &&
          Math.abs(s.longitude - loc.longitude) < 0.02
      );
      const next = exists
        ? prev.filter(
            (s) =>
              !(
                Math.abs(s.latitude - loc.latitude) < 0.02 &&
                Math.abs(s.longitude - loc.longitude) < 0.02
              )
          )
        : [{ ...loc, source: 'saved' as const }, ...prev].slice(0, 8);
      try {
        localStorage.setItem(SAVED_LOCS_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-[100dvh] relative flex flex-col">
        <AtmosphericCanvas
          weatherCode={weather?.current.weatherCode ?? 1}
          isDay={weather?.current.isDay ?? true}
          cloudCover={weather?.current.cloudCover ?? 25}
          windSpeed={weather?.current.windSpeed ?? 10}
          solarAltitudeDeg={weather?.astronomy.solarAltitudeDeg ?? 25}
        />

        <TopCommandBar
          currentLocation={activeLocation}
          savedLocations={savedLocations}
          units={units}
          isRefreshing={refreshing}
          onSelectLocation={handleSelectLocation}
          onToggleSave={handleToggleSave}
          onRequestGps={handleRequestGps}
          onRefresh={() => activeLocation && loadWeatherForLocation(activeLocation, true)}
          onUpdateUnits={handleUpdateUnits}
        />

        {/* Quick Saved Cities Ribbon */}
        {savedLocations.length > 0 && (
          <div className="mx-auto w-full max-w-[1400px] px-4 sm:px-6 pt-3">
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1">
              <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400 shrink-0">
                Pinned:
              </span>
              {savedLocations.map((loc) => {
                const isCurrent =
                  activeLocation &&
                  Math.abs(activeLocation.latitude - loc.latitude) < 0.02 &&
                  Math.abs(activeLocation.longitude - loc.longitude) < 0.02;
                return (
                  <button
                    key={loc.id}
                    type="button"
                    onClick={() => handleSelectLocation(loc)}
                    className={`shrink-0 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs border transition cursor-pointer ${
                      isCurrent
                        ? 'bg-sky-400/20 border-sky-400/45 text-sky-200'
                        : 'bg-slate-950/45 border-white/10 text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    <MapPin size={12} weight="fill" className="text-sky-400" />
                    <span>{loc.name}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <main className="flex-1">
          {loading && !weather ? (
            <LoadingSkeleton />
          ) : errorMsg && !weather ? (
            <div className="mx-auto max-w-xl px-4 pt-16">
              <div className="atmo-glass rounded-3xl p-7 text-center flex flex-col items-center gap-4">
                <WarningCircle size={40} className="text-rose-400" />
                <h2 className="font-display text-xl font-bold text-white">
                  Meteorological Feed Interrupted
                </h2>
                <p className="text-sm text-slate-300">{errorMsg}</p>
                <button
                  type="button"
                  onClick={handleRequestGps}
                  className="rounded-xl bg-sky-400 hover:bg-sky-300 text-slate-950 font-semibold text-sm px-5 py-2.5 cursor-pointer transition"
                >
                  Retry Connection
                </button>
              </div>
            </div>
          ) : weather ? (
            <div className="mx-auto w-full max-w-[1400px] px-4 sm:px-6 pt-5 pb-14 flex flex-col gap-6">
              <HeroAtmosphere
                data={weather}
                units={units}
                onRequestGps={handleRequestGps}
                gpsLoading={gpsLoading}
              />

              <HourlyTimelineChart hourly={weather.hourly} units={units} />

              <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
                <div className="xl:col-span-7 flex flex-col gap-6">
                  <LiveRadarMap
                    location={weather.location}
                    timezone={weather.timezone}
                    radarMeta={radarMeta}
                    units={units}
                  />
                  <AirQualityModule airQuality={weather.airQuality} />
                </div>

                <div className="xl:col-span-5 flex flex-col gap-6">
                  <DailyForecastPanel
                    daily={weather.daily}
                    timezone={weather.timezone}
                    units={units}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <WindPressureModule
                  current={weather.current}
                  currentHour={weather.hourly[0]}
                  units={units}
                />
                <AstronomyModule
                  astronomy={weather.astronomy}
                  timezone={weather.timezone}
                  units={units}
                />
              </div>

              <AtmosphericTelemetryBento data={weather} units={units} />

              <MultiModelMarineModule
                models={weather.models}
                marine={weather.marine}
                flood={weather.flood}
                units={units}
              />
            </div>
          ) : null}
        </main>

        <footer className="mx-auto w-full max-w-[1400px] px-4 sm:px-6 pb-8">
          <div className="border-t border-white/10 pt-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-slate-400">
            <div>
              <span className="font-semibold text-slate-200">Aether Observatory</span> · Open-source meteorological data from{' '}
              <a
                href="https://open-meteo.com/"
                target="_blank"
                rel="noreferrer"
                className="text-sky-300 hover:underline"
              >
                Open-Meteo
              </a>
              {' '} (ECMWF, NOAA GFS, DWD ICON, CMC GEM, CAMS, GloFAS),{' '}
              <a
                href="https://www.rainviewer.com/"
                target="_blank"
                rel="noreferrer"
                className="text-sky-300 hover:underline"
              >
                RainViewer Radar
              </a>
              , OpenStreetMap, and SunCalc ephemeris.
            </div>
            {weather && (
              <div className="font-mono text-[11px] text-slate-400 tabular-nums">
                Synced {new Date(weather.fetchedAt).toLocaleTimeString()} · {weather.timezone}
              </div>
            )}
          </div>
        </footer>
      </div>
    </MotionConfig>
  );
}

export default App;
