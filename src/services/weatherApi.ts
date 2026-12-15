import type {
  AirQualityCurrent,
  AirQualityHourlyPoint,
  DailyPoint,
  FloodData,
  GeoLocation,
  HourlyPoint,
  MarineData,
  Minutely15Point,
  ModelSeries,
  RadarFrame,
  RadarMeta,
  WeatherAlert,
  WeatherBundle,
} from '../types/weather';
import { computeAstronomy } from '../utils/astronomy';

const FALLBACK_LOCATIONS: GeoLocation[] = [
  {
    id: 'fallback-tokyo',
    name: 'Tokyo',
    region: 'Tokyo',
    country: 'Japan',
    countryCode: 'JP',
    latitude: 35.6762,
    longitude: 139.6503,
    elevation: 40,
    timezone: 'Asia/Tokyo',
    source: 'ip',
  },
];

export const FEATURED_CITIES: GeoLocation[] = [
  {
    id: 'city-nyc',
    name: 'New York',
    region: 'New York',
    country: 'United States',
    countryCode: 'US',
    latitude: 40.7128,
    longitude: -74.006,
    timezone: 'America/New_York',
    source: 'search',
  },
  {
    id: 'city-london',
    name: 'London',
    region: 'Greater London',
    country: 'United Kingdom',
    countryCode: 'GB',
    latitude: 51.5074,
    longitude: -0.1278,
    timezone: 'Europe/London',
    source: 'search',
  },
  {
    id: 'city-tokyo',
    name: 'Tokyo',
    region: 'Tokyo',
    country: 'Japan',
    countryCode: 'JP',
    latitude: 35.6762,
    longitude: 139.6503,
    timezone: 'Asia/Tokyo',
    source: 'search',
  },
  {
    id: 'city-reykjavik',
    name: 'Reykjavik',
    region: 'Capital Region',
    country: 'Iceland',
    countryCode: 'IS',
    latitude: 64.1466,
    longitude: -21.9426,
    timezone: 'Atlantic/Reykjavik',
    source: 'search',
  },
  {
    id: 'city-zurich',
    name: 'Zurich',
    region: 'Zurich',
    country: 'Switzerland',
    countryCode: 'CH',
    latitude: 47.3769,
    longitude: 8.5417,
    timezone: 'Europe/Zurich',
    source: 'search',
  },
  {
    id: 'city-singapore',
    name: 'Singapore',
    region: 'Central Singapore',
    country: 'Singapore',
    countryCode: 'SG',
    latitude: 1.3521,
    longitude: 103.8198,
    timezone: 'Asia/Singapore',
    source: 'search',
  },
];

async function fetchJsonWithTimeout<T>(url: string, timeoutMs = 9000): Promise<T> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} from ${url}`);
    }
    return (await res.json()) as T;
  } finally {
    window.clearTimeout(timer);
  }
}

export async function reverseGeocode(lat: number, lon: number, source: GeoLocation['source'] = 'gps'): Promise<GeoLocation> {
  try {
    const url = `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat.toFixed(4)}&longitude=${lon.toFixed(4)}&localityLanguage=en`;
    const data = await fetchJsonWithTimeout<{
      city?: string;
      locality?: string;
      principalSubdivision?: string;
      countryName?: string;
      countryCode?: string;
    }>(url, 5000);

    const name = data.city || data.locality || data.principalSubdivision || `${lat.toFixed(2)}, ${lon.toFixed(2)}`;
    return {
      id: `${lat.toFixed(3)},${lon.toFixed(3)}`,
      name,
      region: data.principalSubdivision || undefined,
      country: data.countryName || undefined,
      countryCode: data.countryCode || undefined,
      latitude: lat,
      longitude: lon,
      source,
    };
  } catch {
    return {
      id: `${lat.toFixed(3)},${lon.toFixed(3)}`,
      name: `Coordinates ${lat.toFixed(2)}°, ${lon.toFixed(2)}°`,
      latitude: lat,
      longitude: lon,
      source,
    };
  }
}

export async function resolveIpLocation(): Promise<GeoLocation> {
  try {
    const data = await fetchJsonWithTimeout<{
      latitude?: string;
      longitude?: string;
      city?: string;
      region?: string;
      country?: string;
      country_code?: string;
      timezone?: string;
    }>('https://get.geojs.io/v1/ip/geo.json', 5000);

    const lat = Number(data.latitude);
    const lon = Number(data.longitude);
    if (Number.isFinite(lat) && Number.isFinite(lon) && (lat !== 0 || lon !== 0)) {
      return {
        id: `ip-${lat.toFixed(3)},${lon.toFixed(3)}`,
        name: data.city || data.region || 'Current Area',
        region: data.region || undefined,
        country: data.country || undefined,
        countryCode: data.country_code || undefined,
        latitude: lat,
        longitude: lon,
        timezone: data.timezone,
        source: 'ip',
      };
    }
  } catch {
    // Fallback to ipwho.is
  }

  try {
    const data = await fetchJsonWithTimeout<{
      success?: boolean;
      latitude?: number;
      longitude?: number;
      city?: string;
      region?: string;
      country?: string;
      country_code?: string;
      timezone?: { id?: string };
    }>('https://ipwho.is/', 5000);

    if (data.success !== false && typeof data.latitude === 'number' && typeof data.longitude === 'number') {
      return {
        id: `ip-${data.latitude.toFixed(3)},${data.longitude.toFixed(3)}`,
        name: data.city || data.region || 'Current Area',
        region: data.region || undefined,
        country: data.country || undefined,
        countryCode: data.country_code || undefined,
        latitude: data.latitude,
        longitude: data.longitude,
        timezone: data.timezone?.id,
        source: 'ip',
      };
    }
  } catch {
    // Ignore and return deterministic fallback
  }

  return FALLBACK_LOCATIONS[0];
}

export async function resolveCurrentLocation(preferGps = true): Promise<GeoLocation> {
  if (preferGps && typeof navigator !== 'undefined' && 'geolocation' in navigator) {
    try {
      const position = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
          timeout: 5500,
          maximumAge: 180_000,
        });
      });
      return await reverseGeocode(position.coords.latitude, position.coords.longitude, 'gps');
    } catch {
      // Fallback gracefully to IP geolocation if user denied or timed out
    }
  }
  return resolveIpLocation();
}

export async function searchLocations(query: string): Promise<GeoLocation[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(trimmed)}&count=8&language=en&format=json`;
  const data = await fetchJsonWithTimeout<{
    results?: Array<{
      id: number;
      name: string;
      admin1?: string;
      country?: string;
      country_code?: string;
      latitude: number;
      longitude: number;
      elevation?: number;
      timezone?: string;
    }>;
  }>(url, 6000);

  return (data.results ?? []).map((item) => ({
    id: `om-${item.id}`,
    name: item.name,
    region: item.admin1,
    country: item.country,
    countryCode: item.country_code,
    latitude: item.latitude,
    longitude: item.longitude,
    elevation: item.elevation,
    timezone: item.timezone,
    source: 'search',
  }));
}

interface RawForecastResponse {
  latitude: number;
  longitude: number;
  elevation: number;
  utc_offset_seconds: number;
  timezone: string;
  current: Record<string, number | string>;
  minutely_15?: Record<string, Array<number | string | null>>;
  hourly: Record<string, Array<number | string | null>>;
  daily: Record<string, Array<number | string | null>>;
}

interface RawAirQualityResponse {
  current?: Record<string, number | string | null>;
  hourly?: Record<string, Array<number | string | null>>;
}

interface RawMarineResponse {
  current?: Record<string, number | string | null>;
  hourly?: Record<string, Array<number | string | null>>;
}

interface RawFloodResponse {
  daily?: Record<string, Array<number | string | null>>;
}

function num(v: unknown, fallback = 0): number {
  return typeof v === 'number' && Number.isFinite(v) ? v : fallback;
}

function nullableNum(v: unknown): number | null {
  return typeof v === 'number' && Number.isFinite(v) ? v : null;
}

function buildAlerts(
  current: WeatherBundle['current'],
  hourly: HourlyPoint[],
  aq: WeatherBundle['airQuality'],
  flood: FloodData
): WeatherAlert[] {
  const alerts: WeatherAlert[] = [];
  const next12h = hourly.slice(0, 12);
  const maxUv = Math.max(...next12h.map((h) => h.uvIndex), 0);
  const maxGust = Math.max(current.windGusts, ...next12h.map((h) => h.windGusts10m));
  const maxCape = Math.max(...next12h.map((h) => h.cape), 0);
  const minVis = Math.min(...next12h.map((h) => h.visibility), 25000);
  const next6hPrecip = hourly.slice(0, 6).reduce((acc, h) => acc + h.precipitation, 0);

  if (current.weatherCode >= 95 || maxCape >= 1500) {
    alerts.push({
      id: 'convective-storm',
      severity: current.weatherCode >= 96 ? 'warning' : 'watch',
      title: 'Convective & Lightning Potential',
      detail: `Atmospheric instability (CAPE ${Math.round(maxCape)} J/kg) favors strong updrafts and lightning activity.`,
      metric: `${Math.round(maxCape)} J/kg`,
    });
  }
  if (maxGust >= 55) {
    alerts.push({
      id: 'wind-gusts',
      severity: maxGust >= 75 ? 'warning' : 'advisory',
      title: 'Elevated Wind Gusts',
      detail: 'Strong boundary-layer gusts expected across exposed corridors over the next 12 hours.',
      metric: `${Math.round(maxGust)} km/h`,
    });
  }
  if (next6hPrecip >= 15) {
    alerts.push({
      id: 'heavy-precip',
      severity: next6hPrecip >= 30 ? 'warning' : 'advisory',
      title: 'Significant Precipitation Window',
      detail: 'Accumulated rainfall over the upcoming 6 hours may create localized ponding.',
      metric: `${next6hPrecip.toFixed(1)} mm / 6h`,
    });
  }
  if (minVis < 1500) {
    alerts.push({
      id: 'low-visibility',
      severity: 'advisory',
      title: 'Reduced Surface Visibility',
      detail: 'Fog or dense precipitation is reducing horizontal visibility below 1.5 km.',
      metric: `${(minVis / 1000).toFixed(2)} km`,
    });
  }
  if (maxUv >= 8) {
    alerts.push({
      id: 'high-uv',
      severity: maxUv >= 11 ? 'warning' : 'advisory',
      title: 'High Solar UV Index',
      detail: 'Peak solar ultraviolet radiation reaches hazardous levels; limit unprotected midday exposure.',
      metric: `UV ${maxUv.toFixed(1)}`,
    });
  }
  const usAqi = aq?.current.usAqi ?? null;
  if (usAqi !== null && usAqi > 100) {
    alerts.push({
      id: 'aqi-elevated',
      severity: usAqi > 150 ? 'warning' : 'advisory',
      title: 'Elevated Particulate & Air Quality Index',
      detail: 'Fine particulate or ozone concentrations exceed healthy baseline thresholds.',
      metric: `US AQI ${Math.round(usAqi)}`,
    });
  }
  if (
    flood.available &&
    flood.latestDischarge !== null &&
    flood.maxDischarge !== null &&
    flood.meanDischarge !== null &&
    flood.latestDischarge > flood.meanDischarge * 2.2
  ) {
    alerts.push({
      id: 'river-discharge',
      severity: 'info',
      title: 'Above-Average River Discharge',
      detail: 'Nearby basin runoff exceeds seasonal mean river flow.',
      metric: `${flood.latestDischarge.toFixed(1)} m³/s`,
    });
  }

  return alerts;
}

const MODEL_META = [
  { id: 'best_match', label: 'Best Match', provider: 'Open-Meteo Blend', color: '#38BDF8' },
  { id: 'ecmwf_ifs025', label: 'ECMWF IFS', provider: 'European Centre (0.25°)', color: '#34D399' },
  { id: 'gfs_seamless', label: 'NOAA GFS', provider: 'US National Weather Service', color: '#F59E0B' },
  { id: 'icon_seamless', label: 'DWD ICON', provider: 'Deutscher Wetterdienst', color: '#A78BFA' },
  { id: 'gem_seamless', label: 'CMC GEM', provider: 'Environment Canada', color: '#FB7185' },
] as const;

export async function fetchWeatherBundle(location: GeoLocation): Promise<WeatherBundle> {
  const { latitude, longitude } = location;

  const currentParams = [
    'temperature_2m',
    'relative_humidity_2m',
    'apparent_temperature',
    'is_day',
    'precipitation',
    'rain',
    'showers',
    'snowfall',
    'weather_code',
    'cloud_cover',
    'pressure_msl',
    'surface_pressure',
    'wind_speed_10m',
    'wind_direction_10m',
    'wind_gusts_10m',
  ].join(',');

  const minutelyParams = [
    'precipitation',
    'rain',
    'snowfall',
    'visibility',
    'cape',
    'lightning_potential',
    'wind_speed_10m',
    'wind_gusts_10m',
  ].join(',');

  const hourlyParams = [
    'temperature_2m',
    'relative_humidity_2m',
    'dew_point_2m',
    'apparent_temperature',
    'precipitation_probability',
    'precipitation',
    'rain',
    'showers',
    'snowfall',
    'snow_depth',
    'weather_code',
    'pressure_msl',
    'surface_pressure',
    'cloud_cover',
    'cloud_cover_low',
    'cloud_cover_mid',
    'cloud_cover_high',
    'visibility',
    'evapotranspiration',
    'et0_fao_evapotranspiration',
    'vapour_pressure_deficit',
    'wind_speed_10m',
    'wind_speed_80m',
    'wind_speed_120m',
    'wind_direction_10m',
    'wind_gusts_10m',
    'temperature_80m',
    'soil_temperature_0cm',
    'soil_temperature_6cm',
    'soil_moisture_0_to_1cm',
    'uv_index',
    'uv_index_clear_sky',
    'is_day',
    'sunshine_duration',
    'cape',
    'lifted_index',
    'convective_inhibition',
    'freezing_level_height',
    'shortwave_radiation',
    'direct_radiation',
    'diffuse_radiation',
    'direct_normal_irradiance',
    'terrestrial_radiation',
  ].join(',');

  const dailyParams = [
    'weather_code',
    'temperature_2m_max',
    'temperature_2m_min',
    'apparent_temperature_max',
    'apparent_temperature_min',
    'sunrise',
    'sunset',
    'daylight_duration',
    'sunshine_duration',
    'uv_index_max',
    'uv_index_clear_sky_max',
    'precipitation_sum',
    'rain_sum',
    'showers_sum',
    'snowfall_sum',
    'precipitation_hours',
    'precipitation_probability_max',
    'wind_speed_10m_max',
    'wind_gusts_10m_max',
    'wind_direction_10m_dominant',
    'shortwave_radiation_sum',
    'et0_fao_evapotranspiration',
  ].join(',');

  const forecastUrl = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=${currentParams}&minutely_15=${minutelyParams}&hourly=${hourlyParams}&daily=${dailyParams}&forecast_days=16&forecast_minutely_15=32&timezone=auto`;

  const aqUrl = `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${latitude}&longitude=${longitude}&current=european_aqi,us_aqi,pm10,pm2_5,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone,aerosol_optical_depth,dust,uv_index,ammonia,alder_pollen,birch_pollen,grass_pollen,mugwort_pollen,olive_pollen,ragweed_pollen&hourly=us_aqi,european_aqi,pm2_5,pm10,ozone,nitrogen_dioxide&forecast_days=3&timezone=auto`;

  const marineUrl = `https://marine-api.open-meteo.com/v1/marine?latitude=${latitude}&longitude=${longitude}&current=wave_height,wave_direction,wave_period,wind_wave_height,swell_wave_height,ocean_current_velocity,ocean_current_direction,sea_surface_temperature&hourly=wave_height,swell_wave_height,wave_period,sea_surface_temperature&forecast_days=3&timezone=auto`;

  const floodUrl = `https://flood-api.open-meteo.com/v1/flood?latitude=${latitude}&longitude=${longitude}&daily=river_discharge,river_discharge_mean,river_discharge_max&forecast_days=14`;

  const modelUrl = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&hourly=temperature_2m,precipitation,wind_speed_10m,cloud_cover&models=${MODEL_META.map((m) => m.id).join(',')}&forecast_days=3&timezone=auto`;

  const [forecastRes, aqRes, marineRes, floodRes, modelRes] = await Promise.allSettled([
    fetchJsonWithTimeout<RawForecastResponse>(forecastUrl, 10000),
    fetchJsonWithTimeout<RawAirQualityResponse>(aqUrl, 8000),
    fetchJsonWithTimeout<RawMarineResponse>(marineUrl, 7000),
    fetchJsonWithTimeout<RawFloodResponse>(floodUrl, 7000),
    fetchJsonWithTimeout<{ hourly?: Record<string, Array<number | string | null>> }>(modelUrl, 8000),
  ]);

  if (forecastRes.status !== 'fulfilled') {
    throw new Error('Unable to reach Open-Meteo meteorological feed.');
  }

  const raw = forecastRes.value;
  const c = raw.current;

  const current: WeatherBundle['current'] = {
    time: String(c.time ?? ''),
    temperature: num(c.temperature_2m),
    apparentTemperature: num(c.apparent_temperature),
    humidity: num(c.relative_humidity_2m),
    isDay: num(c.is_day, 1) === 1,
    precipitation: num(c.precipitation),
    rain: num(c.rain),
    showers: num(c.showers),
    snowfall: num(c.snowfall),
    weatherCode: num(c.weather_code),
    cloudCover: num(c.cloud_cover),
    pressureMsl: num(c.pressure_msl, 1013),
    surfacePressure: num(c.surface_pressure, 1013),
    windSpeed: num(c.wind_speed_10m),
    windDirection: num(c.wind_direction_10m),
    windGusts: num(c.wind_gusts_10m),
  };

  // Determine current local hour index so hourly forecast begins at the active hour
  const h = raw.hourly;
  const hourlyTimes = (h.time ?? []) as string[];
  const currentHourPrefix = current.time.slice(0, 13);
  let startHourIdx = hourlyTimes.findIndex((t) => t.startsWith(currentHourPrefix));
  if (startHourIdx < 0) startHourIdx = 0;

  const hourly: HourlyPoint[] = [];
  for (let i = startHourIdx; i < Math.min(hourlyTimes.length, startHourIdx + 72); i++) {
    hourly.push({
      time: hourlyTimes[i],
      temperature: num(h.temperature_2m?.[i]),
      apparentTemperature: num(h.apparent_temperature?.[i]),
      humidity: num(h.relative_humidity_2m?.[i]),
      dewPoint: num(h.dew_point_2m?.[i]),
      precipProbability: num(h.precipitation_probability?.[i]),
      precipitation: num(h.precipitation?.[i]),
      rain: num(h.rain?.[i]),
      showers: num(h.showers?.[i]),
      snowfall: num(h.snowfall?.[i]),
      snowDepth: num(h.snow_depth?.[i]),
      weatherCode: num(h.weather_code?.[i]),
      pressureMsl: num(h.pressure_msl?.[i], 1013),
      surfacePressure: num(h.surface_pressure?.[i], 1013),
      cloudCover: num(h.cloud_cover?.[i]),
      cloudCoverLow: num(h.cloud_cover_low?.[i]),
      cloudCoverMid: num(h.cloud_cover_mid?.[i]),
      cloudCoverHigh: num(h.cloud_cover_high?.[i]),
      visibility: num(h.visibility?.[i], 20000),
      evapotranspiration: num(h.evapotranspiration?.[i]),
      et0Evapotranspiration: num(h.et0_fao_evapotranspiration?.[i]),
      vapourPressureDeficit: num(h.vapour_pressure_deficit?.[i]),
      windSpeed10m: num(h.wind_speed_10m?.[i]),
      windSpeed80m: num(h.wind_speed_80m?.[i]),
      windSpeed120m: num(h.wind_speed_120m?.[i]),
      windDirection10m: num(h.wind_direction_10m?.[i]),
      windGusts10m: num(h.wind_gusts_10m?.[i]),
      temperature80m: num(h.temperature_80m?.[i]),
      soilTemp0cm: num(h.soil_temperature_0cm?.[i]),
      soilTemp6cm: num(h.soil_temperature_6cm?.[i]),
      soilMoisture: num(h.soil_moisture_0_to_1cm?.[i]),
      uvIndex: num(h.uv_index?.[i]),
      uvIndexClearSky: num(h.uv_index_clear_sky?.[i]),
      isDay: num(h.is_day?.[i], 1) === 1,
      sunshineDuration: num(h.sunshine_duration?.[i]),
      cape: num(h.cape?.[i]),
      liftedIndex: num(h.lifted_index?.[i]),
      cin: num(h.convective_inhibition?.[i]),
      freezingLevelHeight: num(h.freezing_level_height?.[i]),
      shortwaveRadiation: num(h.shortwave_radiation?.[i]),
      directRadiation: num(h.direct_radiation?.[i]),
      diffuseRadiation: num(h.diffuse_radiation?.[i]),
      dni: num(h.direct_normal_irradiance?.[i]),
      terrestrialRadiation: num(h.terrestrial_radiation?.[i]),
    });
  }

  // Minutely 15-min nowcast
  const m15 = raw.minutely_15;
  const minutely15: Minutely15Point[] = [];
  if (m15?.time) {
    const mTimes = m15.time as string[];
    const idx = mTimes.findIndex((t) => t >= current.time);
    const startM = idx >= 0 ? idx : 0;
    for (let i = startM; i < Math.min(mTimes.length, startM + 24); i++) {
      minutely15.push({
        time: mTimes[i],
        precipitation: num(m15.precipitation?.[i]),
        rain: num(m15.rain?.[i]),
        snowfall: num(m15.snowfall?.[i]),
        visibility: num(m15.visibility?.[i], 20000),
        cape: num(m15.cape?.[i]),
        lightningPotential: num(m15.lightning_potential?.[i]),
        windSpeed: num(m15.wind_speed_10m?.[i]),
        windGusts: num(m15.wind_gusts_10m?.[i]),
      });
    }
  }

  // Daily 16-day forecast
  const d = raw.daily;
  const dailyDates = (d.time ?? []) as string[];
  const daily: DailyPoint[] = dailyDates.map((date, i) => ({
    date,
    weatherCode: num(d.weather_code?.[i]),
    tempMax: num(d.temperature_2m_max?.[i]),
    tempMin: num(d.temperature_2m_min?.[i]),
    apparentMax: num(d.apparent_temperature_max?.[i]),
    apparentMin: num(d.apparent_temperature_min?.[i]),
    sunrise: String(d.sunrise?.[i] ?? ''),
    sunset: String(d.sunset?.[i] ?? ''),
    daylightDuration: num(d.daylight_duration?.[i]),
    sunshineDuration: num(d.sunshine_duration?.[i]),
    uvIndexMax: num(d.uv_index_max?.[i]),
    uvIndexClearSkyMax: num(d.uv_index_clear_sky_max?.[i]),
    precipSum: num(d.precipitation_sum?.[i]),
    rainSum: num(d.rain_sum?.[i]),
    showersSum: num(d.showers_sum?.[i]),
    snowfallSum: num(d.snowfall_sum?.[i]),
    precipHours: num(d.precipitation_hours?.[i]),
    precipProbMax: num(d.precipitation_probability_max?.[i]),
    windSpeedMax: num(d.wind_speed_10m_max?.[i]),
    windGustsMax: num(d.wind_gusts_10m_max?.[i]),
    windDirectionDominant: num(d.wind_direction_10m_dominant?.[i]),
    shortwaveRadiationSum: num(d.shortwave_radiation_sum?.[i]),
    et0Sum: num(d.et0_fao_evapotranspiration?.[i]),
  }));

  // Air Quality
  let airQuality: WeatherBundle['airQuality'] = null;
  if (aqRes.status === 'fulfilled' && aqRes.value.current) {
    const aqc = aqRes.value.current;
    const aqCurrent: AirQualityCurrent = {
      time: String(aqc.time ?? ''),
      europeanAqi: nullableNum(aqc.european_aqi),
      usAqi: nullableNum(aqc.us_aqi),
      pm10: nullableNum(aqc.pm10),
      pm2_5: nullableNum(aqc.pm2_5),
      carbonMonoxide: nullableNum(aqc.carbon_monoxide),
      nitrogenDioxide: nullableNum(aqc.nitrogen_dioxide),
      sulphurDioxide: nullableNum(aqc.sulphur_dioxide),
      ozone: nullableNum(aqc.ozone),
      aerosolOpticalDepth: nullableNum(aqc.aerosol_optical_depth),
      dust: nullableNum(aqc.dust),
      uvIndex: nullableNum(aqc.uv_index),
      ammonia: nullableNum(aqc.ammonia),
      pollen: {
        alder: nullableNum(aqc.alder_pollen),
        birch: nullableNum(aqc.birch_pollen),
        grass: nullableNum(aqc.grass_pollen),
        mugwort: nullableNum(aqc.mugwort_pollen),
        olive: nullableNum(aqc.olive_pollen),
        ragweed: nullableNum(aqc.ragweed_pollen),
      },
    };

    const aqh = aqRes.value.hourly;
    const aqTimes = (aqh?.time ?? []) as string[];
    const aqStart = Math.max(0, aqTimes.findIndex((t) => t.startsWith(currentHourPrefix)));
    const aqHourly: AirQualityHourlyPoint[] = [];
    for (let i = aqStart; i < Math.min(aqTimes.length, aqStart + 48); i++) {
      aqHourly.push({
        time: aqTimes[i],
        usAqi: nullableNum(aqh?.us_aqi?.[i]),
        europeanAqi: nullableNum(aqh?.european_aqi?.[i]),
        pm2_5: nullableNum(aqh?.pm2_5?.[i]),
        pm10: nullableNum(aqh?.pm10?.[i]),
        ozone: nullableNum(aqh?.ozone?.[i]),
        nitrogenDioxide: nullableNum(aqh?.nitrogen_dioxide?.[i]),
      });
    }
    airQuality = { current: aqCurrent, hourly: aqHourly };
  }

  // Marine
  let marine: MarineData = { available: false, current: null, hourly: [] };
  if (marineRes.status === 'fulfilled' && marineRes.value.current) {
    const mc = marineRes.value.current;
    const waveHeight = nullableNum(mc.wave_height);
    const sst = nullableNum(mc.sea_surface_temperature);
    if (waveHeight !== null || sst !== null) {
      const mh = marineRes.value.hourly;
      const mTimes = (mh?.time ?? []) as string[];
      const mStart = Math.max(0, mTimes.findIndex((t) => t.startsWith(currentHourPrefix)));
      marine = {
        available: true,
        current: {
          waveHeight,
          waveDirection: nullableNum(mc.wave_direction),
          wavePeriod: nullableNum(mc.wave_period),
          windWaveHeight: nullableNum(mc.wind_wave_height),
          swellWaveHeight: nullableNum(mc.swell_wave_height),
          oceanCurrentVelocity: nullableNum(mc.ocean_current_velocity),
          oceanCurrentDirection: nullableNum(mc.ocean_current_direction),
          seaSurfaceTemperature: sst,
        },
        hourly: mTimes.slice(mStart, mStart + 24).map((t, idx) => ({
          time: t,
          waveHeight: nullableNum(mh?.wave_height?.[mStart + idx]),
          swellWaveHeight: nullableNum(mh?.swell_wave_height?.[mStart + idx]),
          wavePeriod: nullableNum(mh?.wave_period?.[mStart + idx]),
          seaSurfaceTemperature: nullableNum(mh?.sea_surface_temperature?.[mStart + idx]),
        })),
      };
    }
  }

  // Flood / River Discharge
  let flood: FloodData = {
    available: false,
    latestDischarge: null,
    meanDischarge: null,
    maxDischarge: null,
    daily: [],
  };
  if (floodRes.status === 'fulfilled' && floodRes.value.daily?.time) {
    const fd = floodRes.value.daily;
    const fTimes = fd.time as string[];
    const firstVal = nullableNum(fd.river_discharge?.[0]);
    if (firstVal !== null) {
      flood = {
        available: true,
        latestDischarge: firstVal,
        meanDischarge: nullableNum(fd.river_discharge_mean?.[0]),
        maxDischarge: nullableNum(fd.river_discharge_max?.[0]),
        daily: fTimes.map((date, i) => ({
          date,
          discharge: nullableNum(fd.river_discharge?.[i]),
          mean: nullableNum(fd.river_discharge_mean?.[i]),
          max: nullableNum(fd.river_discharge_max?.[i]),
        })),
      };
    }
  }

  // Multi-model NWP comparison
  const models: ModelSeries[] = [];
  if (modelRes.status === 'fulfilled' && modelRes.value.hourly?.time) {
    const mh = modelRes.value.hourly;
    const mTimes = mh.time as string[];
    const mStart = Math.max(0, mTimes.findIndex((t) => t.startsWith(currentHourPrefix)));
    const sliceTimes = mTimes.slice(mStart, mStart + 48);

    for (const meta of MODEL_META) {
      const tempKey = `temperature_2m_${meta.id}`;
      const precipKey = `precipitation_${meta.id}`;
      const windKey = `wind_speed_10m_${meta.id}`;
      const cloudKey = `cloud_cover_${meta.id}`;
      if (mh[tempKey]) {
        models.push({
          id: meta.id,
          label: meta.label,
          provider: meta.provider,
          color: meta.color,
          hourly: sliceTimes.map((t, idx) => ({
            time: t,
            temperature: nullableNum(mh[tempKey]?.[mStart + idx]),
            precipitation: nullableNum(mh[precipKey]?.[mStart + idx]),
            windSpeed: nullableNum(mh[windKey]?.[mStart + idx]),
            cloudCover: nullableNum(mh[cloudKey]?.[mStart + idx]),
          })),
        });
      }
    }
  }

  const astronomy = computeAstronomy(latitude, longitude, new Date());
  const alerts = buildAlerts(current, hourly, airQuality, flood);

  return {
    location: {
      ...location,
      elevation: raw.elevation,
      timezone: raw.timezone,
    },
    timezone: raw.timezone,
    utcOffsetSeconds: raw.utc_offset_seconds,
    elevation: raw.elevation,
    current,
    minutely15,
    hourly,
    daily,
    airQuality,
    marine,
    flood,
    models,
    astronomy,
    alerts,
    fetchedAt: Date.now(),
  };
}

export async function fetchRadarMeta(): Promise<RadarMeta | null> {
  try {
    const data = await fetchJsonWithTimeout<{
      host?: string;
      radar?: {
        past?: Array<{ time: number; path: string }>;
        nowcast?: Array<{ time: number; path: string }>;
      };
      satellite?: {
        infrared?: Array<{ time: number; path: string }>;
      };
    }>('https://api.rainviewer.com/public/weather-maps.json', 7000);

    if (!data.host || !data.radar) return null;
    const past: RadarFrame[] = (data.radar.past ?? []).map((f) => ({
      time: f.time,
      path: f.path,
      type: 'past',
    }));
    const nowcast: RadarFrame[] = (data.radar.nowcast ?? []).map((f) => ({
      time: f.time,
      path: f.path,
      type: 'nowcast',
    }));
    const ir = data.satellite?.infrared ?? [];
    const latestSat = ir.length > 0 ? ir[ir.length - 1].path : null;

    return {
      host: data.host,
      radarFrames: [...past, ...nowcast],
      satellitePath: latestSat,
    };
  } catch {
    return null;
  }
}
