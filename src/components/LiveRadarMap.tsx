import { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import {
  Broadcast,
  Crosshair,
  GlobeHemisphereWest,
  Pause,
  Play,
} from '@phosphor-icons/react';
import { motion, useReducedMotion } from 'motion/react';
import type { GeoLocation, RadarMeta, UnitSettings } from '../types/weather';
import { formatTimeInZone } from '../utils/wmo';

interface LiveRadarMapProps {
  location: GeoLocation;
  timezone: string;
  radarMeta: RadarMeta | null;
  units: UnitSettings;
}

export function LiveRadarMap({ location, timezone, radarMeta, units }: LiveRadarMapProps) {
  const reduceMotion = useReducedMotion();
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.CircleMarker | null>(null);
  const radarLayerRef = useRef<L.TileLayer | null>(null);
  const satLayerRef = useRef<L.TileLayer | null>(null);

  const [manualFrameIdx, setManualFrameIdx] = useState<number | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [showSatellite, setShowSatellite] = useState(false);
  const [radarOpacity, setRadarOpacity] = useState(0.72);

  const frames = useMemo(() => radarMeta?.radarFrames ?? [], [radarMeta]);
  const defaultPastIdx = useMemo(
    () => frames.reduce((acc, f, idx) => (f.type === 'past' ? idx : acc), 0),
    [frames]
  );
  const frameIdx = manualFrameIdx !== null && manualFrameIdx < frames.length ? manualFrameIdx : defaultPastIdx;

  // Initialize Leaflet map once
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [location.latitude, location.longitude],
      zoom: 7,
      zoomControl: true,
      attributionControl: true,
    });

    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
      attribution: '&copy; OpenStreetMap &copy; CARTO | Radar: RainViewer',
      maxZoom: 16,
    }).addTo(map);

    const marker = L.circleMarker([location.latitude, location.longitude], {
      radius: 7,
      color: '#38BDF8',
      weight: 2.5,
      fillColor: '#F8FAFC',
      fillOpacity: 1,
    }).addTo(map);

    mapRef.current = map;
    markerRef.current = marker;

    return () => {
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
      radarLayerRef.current = null;
      satLayerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Pan to updated location
  useEffect(() => {
    const map = mapRef.current;
    const marker = markerRef.current;
    if (!map || !marker) return;
    map.flyTo([location.latitude, location.longitude], 7, { duration: reduceMotion ? 0 : 0.8 });
    marker.setLatLng([location.latitude, location.longitude]);
  }, [location.latitude, location.longitude, reduceMotion]);

  // Update active radar tile layer
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !radarMeta || frames.length === 0) return;
    const frame = frames[frameIdx] ?? frames[0];
    if (!frame) return;

    if (radarLayerRef.current) {
      map.removeLayer(radarLayerRef.current);
    }

    const tileUrl = `${radarMeta.host}${frame.path}/256/{z}/{x}/{y}/6/1_1.png`;
    const layer = L.tileLayer(tileUrl, {
      opacity: radarOpacity,
      zIndex: 400,
      maxNativeZoom: 7,
      maxZoom: 16,
    });
    layer.addTo(map);
    radarLayerRef.current = layer;
  }, [radarMeta, frames, frameIdx, radarOpacity]);

  // Toggle infrared satellite cloud layer
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (satLayerRef.current) {
      map.removeLayer(satLayerRef.current);
      satLayerRef.current = null;
    }

    if (showSatellite && radarMeta?.satellitePath) {
      const satUrl = `${radarMeta.host}${radarMeta.satellitePath}/256/{z}/{x}/{y}/0/0_0.png`;
      const satLayer = L.tileLayer(satUrl, {
        opacity: 0.45,
        zIndex: 300,
        maxNativeZoom: 7,
        maxZoom: 16,
      });
      satLayer.addTo(map);
      satLayerRef.current = satLayer;
    }
  }, [showSatellite, radarMeta]);

  // Playback loop
  useEffect(() => {
    if (!isPlaying || frames.length <= 1) return;
    const timer = window.setInterval(() => {
      setManualFrameIdx((prev) => ((prev ?? defaultPastIdx) + 1) % frames.length);
    }, 650);
    return () => window.clearInterval(timer);
  }, [isPlaying, frames.length, defaultPastIdx]);

  const currentFrame = frames[frameIdx];
  const frameTimeLabel = currentFrame
    ? formatTimeInZone(new Date(currentFrame.time * 1000), timezone, units.timeFormat)
    : 'Loading...';

  return (
    <motion.section
      initial={reduceMotion ? false : { opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.45, ease: [0.23, 1, 0.32, 1] }}
      className="atmo-glass rounded-3xl p-5 sm:p-7"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2.5">
          <span className="h-9 w-9 rounded-xl bg-sky-400/15 border border-sky-400/30 inline-flex items-center justify-center text-sky-300">
            <Broadcast size={18} weight="duotone" />
          </span>
          <div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-white tracking-tight">
              Live Doppler & Satellite Radar
            </h2>
            <p className="text-xs text-slate-400">
              RainViewer global composite precipitation echo + infrared cloud deck
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowSatellite((s) => !s)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
              showSatellite
                ? 'bg-sky-400/20 border-sky-400/40 text-sky-200'
                : 'bg-white/8 border-white/12 text-slate-300 hover:bg-white/14'
            }`}
          >
            <GlobeHemisphereWest size={14} />
            <span>IR Clouds</span>
          </button>

          <button
            type="button"
            onClick={() =>
              mapRef.current?.flyTo([location.latitude, location.longitude], 7, { duration: 0.6 })
            }
            className="inline-flex items-center gap-1.5 rounded-xl bg-white/8 hover:bg-white/14 border border-white/12 px-3 py-1.5 text-xs font-medium text-slate-200 transition cursor-pointer"
          >
            <Crosshair size={14} className="text-sky-400" />
            <span>Recenter</span>
          </button>
        </div>
      </div>

      {/* Map Container */}
      <div className="relative rounded-2xl overflow-hidden border border-white/10 h-[340px] sm:h-[400px] bg-slate-950">
        <div ref={mapContainerRef} className="h-full w-full z-0" />

        {/* Radar Playback Controls Overlay */}
        <div className="absolute bottom-3 left-3 right-3 z-[500] atmo-glass rounded-2xl p-3 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setIsPlaying((p) => !p)}
            disabled={frames.length <= 1}
            aria-label={isPlaying ? 'Pause radar animation' : 'Play radar animation'}
            className="h-9 w-9 shrink-0 rounded-xl bg-sky-400 text-slate-950 hover:bg-sky-300 active:scale-[0.97] inline-flex items-center justify-center transition cursor-pointer disabled:opacity-50"
          >
            {isPlaying ? <Pause size={16} weight="fill" /> : <Play size={16} weight="fill" />}
          </button>

          <div className="flex-1 min-w-[160px] flex flex-col gap-1">
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <span className="font-mono font-semibold text-white tabular-nums">
                  {frameTimeLabel}
                </span>
                {currentFrame && (
                  <span
                    className={`rounded-md px-1.5 py-0.5 text-[10px] font-mono uppercase ${
                      currentFrame.type === 'nowcast'
                        ? 'bg-amber-400/20 text-amber-300'
                        : 'bg-sky-400/20 text-sky-300'
                    }`}
                  >
                    {currentFrame.type === 'nowcast' ? 'Forecast' : 'Observed'}
                  </span>
                )}
              </div>
              <span className="text-[11px] font-mono text-slate-400 tabular-nums">
                Frame {frames.length > 0 ? frameIdx + 1 : 0}/{frames.length}
              </span>
            </div>

            <input
              type="range"
              min={0}
              max={Math.max(0, frames.length - 1)}
              value={frameIdx}
              onChange={(e) => {
                setIsPlaying(false);
                setManualFrameIdx(Number(e.target.value));
              }}
              aria-label="Radar time frame"
              className="w-full accent-sky-400 h-1.5 bg-white/15 rounded-lg cursor-pointer"
            />
          </div>

          <div className="hidden sm:flex items-center gap-2 pl-2 border-l border-white/10">
            <span className="text-[11px] font-mono text-slate-400">Opacity</span>
            <input
              type="range"
              min={0.2}
              max={1}
              step={0.05}
              value={radarOpacity}
              onChange={(e) => setRadarOpacity(Number(e.target.value))}
              aria-label="Radar overlay opacity"
              className="w-20 accent-sky-400 h-1.5 bg-white/15 rounded-lg cursor-pointer"
            />
          </div>
        </div>
      </div>
    </motion.section>
  );
}
