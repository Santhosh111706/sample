export type TemperatureUnit = 'C' | 'F';
export type WindUnit = 'kmh' | 'mph' | 'ms' | 'kn';
export type PressureUnit = 'hPa' | 'inHg' | 'mmHg';
export type PrecipUnit = 'mm' | 'in';
export type VisibilityUnit = 'km' | 'mi';
export type TimeFormat = '24h' | '12h';

export interface UnitSettings {
  temp: TemperatureUnit;
  wind: WindUnit;
  pressure: PressureUnit;
  precip: PrecipUnit;
  visibility: VisibilityUnit;
  timeFormat: TimeFormat;
}

export interface GeoLocation {
  id: string;
  name: string;
  region?: string;
  country?: string;
  countryCode?: string;
  latitude: number;
  longitude: number;
  elevation?: number;
  timezone?: string;
  source: 'gps' | 'ip' | 'search' | 'saved';
}

export interface CurrentWeather {
  time: string;
  temperature: number;
  apparentTemperature: number;
  humidity: number;
  isDay: boolean;
  precipitation: number;
  rain: number;
  showers: number;
  snowfall: number;
  weatherCode: number;
  cloudCover: number;
  pressureMsl: number;
  surfacePressure: number;
  windSpeed: number;
  windDirection: number;
  windGusts: number;
}

export interface Minutely15Point {
  time: string;
  precipitation: number;
  rain: number;
  snowfall: number;
  visibility: number;
  cape: number;
  lightningPotential: number;
  windSpeed: number;
  windGusts: number;
}

export interface HourlyPoint {
  time: string;
  temperature: number;
  apparentTemperature: number;
  humidity: number;
  dewPoint: number;
  precipProbability: number;
  precipitation: number;
  rain: number;
  showers: number;
  snowfall: number;
  snowDepth: number;
  weatherCode: number;
  pressureMsl: number;
  surfacePressure: number;
  cloudCover: number;
  cloudCoverLow: number;
  cloudCoverMid: number;
  cloudCoverHigh: number;
  visibility: number;
  evapotranspiration: number;
  et0Evapotranspiration: number;
  vapourPressureDeficit: number;
  windSpeed10m: number;
  windSpeed80m: number;
  windSpeed120m: number;
  windDirection10m: number;
  windGusts10m: number;
  temperature80m: number;
  soilTemp0cm: number;
  soilTemp6cm: number;
  soilMoisture: number;
  uvIndex: number;
  uvIndexClearSky: number;
  isDay: boolean;
  sunshineDuration: number;
  cape: number;
  liftedIndex: number;
  cin: number;
  freezingLevelHeight: number;
  shortwaveRadiation: number;
  directRadiation: number;
  diffuseRadiation: number;
  dni: number;
  terrestrialRadiation: number;
}

export interface DailyPoint {
  date: string;
  weatherCode: number;
  tempMax: number;
  tempMin: number;
  apparentMax: number;
  apparentMin: number;
  sunrise: string;
  sunset: string;
  daylightDuration: number;
  sunshineDuration: number;
  uvIndexMax: number;
  uvIndexClearSkyMax: number;
  precipSum: number;
  rainSum: number;
  showersSum: number;
  snowfallSum: number;
  precipHours: number;
  precipProbMax: number;
  windSpeedMax: number;
  windGustsMax: number;
  windDirectionDominant: number;
  shortwaveRadiationSum: number;
  et0Sum: number;
}

export interface AirQualityCurrent {
  time: string;
  europeanAqi: number | null;
  usAqi: number | null;
  pm10: number | null;
  pm2_5: number | null;
  carbonMonoxide: number | null;
  nitrogenDioxide: number | null;
  sulphurDioxide: number | null;
  ozone: number | null;
  aerosolOpticalDepth: number | null;
  dust: number | null;
  uvIndex: number | null;
  ammonia: number | null;
  pollen: {
    alder: number | null;
    birch: number | null;
    grass: number | null;
    mugwort: number | null;
    olive: number | null;
    ragweed: number | null;
  };
}

export interface AirQualityHourlyPoint {
  time: string;
  usAqi: number | null;
  europeanAqi: number | null;
  pm2_5: number | null;
  pm10: number | null;
  ozone: number | null;
  nitrogenDioxide: number | null;
}

export interface MarineData {
  available: boolean;
  current: {
    waveHeight: number | null;
    waveDirection: number | null;
    wavePeriod: number | null;
    windWaveHeight: number | null;
    swellWaveHeight: number | null;
    oceanCurrentVelocity: number | null;
    oceanCurrentDirection: number | null;
    seaSurfaceTemperature: number | null;
  } | null;
  hourly: Array<{
    time: string;
    waveHeight: number | null;
    swellWaveHeight: number | null;
    wavePeriod: number | null;
    seaSurfaceTemperature: number | null;
  }>;
}

export interface FloodData {
  available: boolean;
  latestDischarge: number | null;
  meanDischarge: number | null;
  maxDischarge: number | null;
  daily: Array<{
    date: string;
    discharge: number | null;
    mean: number | null;
    max: number | null;
  }>;
}

export interface ModelSeries {
  id: string;
  label: string;
  provider: string;
  color: string;
  hourly: Array<{
    time: string;
    temperature: number | null;
    precipitation: number | null;
    windSpeed: number | null;
    cloudCover: number | null;
  }>;
}

export interface RadarFrame {
  time: number;
  path: string;
  type: 'past' | 'nowcast';
}

export interface RadarMeta {
  host: string;
  radarFrames: RadarFrame[];
  satellitePath: string | null;
}

export interface AstronomyData {
  solarAltitudeDeg: number;
  solarAzimuthDeg: number;
  sunrise: Date | null;
  sunset: Date | null;
  solarNoon: Date | null;
  goldenHourStart: Date | null;
  goldenHourEnd: Date | null;
  dawn: Date | null;
  dusk: Date | null;
  moonFraction: number;
  moonPhase: number;
  moonPhaseName: string;
  moonAgeDays: number;
  moonrise: Date | null;
  moonset: Date | null;
  moonAltitudeDeg: number;
}

export interface WeatherAlert {
  id: string;
  severity: 'info' | 'advisory' | 'watch' | 'warning';
  title: string;
  detail: string;
  metric: string;
}

export interface WeatherBundle {
  location: GeoLocation;
  timezone: string;
  utcOffsetSeconds: number;
  elevation: number;
  current: CurrentWeather;
  minutely15: Minutely15Point[];
  hourly: HourlyPoint[];
  daily: DailyPoint[];
  airQuality: {
    current: AirQualityCurrent;
    hourly: AirQualityHourlyPoint[];
  } | null;
  marine: MarineData;
  flood: FloodData;
  models: ModelSeries[];
  astronomy: AstronomyData;
  alerts: WeatherAlert[];
  fetchedAt: number;
}
