import type { TimeFormat, UnitSettings } from '../types/weather';

export type WeatherCategory =
  | 'clear'
  | 'partly-cloudy'
  | 'cloudy'
  | 'fog'
  | 'drizzle'
  | 'rain'
  | 'freezing-rain'
  | 'snow'
  | 'thunderstorm';

export interface WmoInfo {
  code: number;
  label: string;
  shortLabel: string;
  description: string;
  category: WeatherCategory;
  accentHex: string;
}

const WMO_MAP: Record<number, WmoInfo> = {
  0: {
    code: 0,
    label: 'Clear Sky',
    shortLabel: 'Clear',
    description: 'Unobstructed atmospheric visibility with minimal cloud cover.',
    category: 'clear',
    accentHex: '#38BDF8',
  },
  1: {
    code: 1,
    label: 'Mainly Clear',
    shortLabel: 'Mostly Clear',
    description: 'Predominantly open sky with sparse high-altitude clouds.',
    category: 'clear',
    accentHex: '#38BDF8',
  },
  2: {
    code: 2,
    label: 'Partly Cloudy',
    shortLabel: 'Partly Cloudy',
    description: 'Scattered cumulus and cirrus drifting across sunlit breaks.',
    category: 'partly-cloudy',
    accentHex: '#60A5FA',
  },
  3: {
    code: 3,
    label: 'Overcast',
    shortLabel: 'Overcast',
    description: 'Dense cloud deck diffusing direct solar irradiance.',
    category: 'cloudy',
    accentHex: '#94A3B8',
  },
  45: {
    code: 45,
    label: 'Fog',
    shortLabel: 'Fog',
    description: 'Suspended surface water droplets reducing horizontal visibility.',
    category: 'fog',
    accentHex: '#94A3B8',
  },
  48: {
    code: 48,
    label: 'Depositing Rime Fog',
    shortLabel: 'Rime Fog',
    description: 'Supercooled fog droplets freezing upon contact with surfaces.',
    category: 'fog',
    accentHex: '#CBD5E1',
  },
  51: {
    code: 51,
    label: 'Light Drizzle',
    shortLabel: 'Lt Drizzle',
    description: 'Fine mist-like precipitation falling steadily from low stratus.',
    category: 'drizzle',
    accentHex: '#38BDF8',
  },
  53: {
    code: 53,
    label: 'Moderate Drizzle',
    shortLabel: 'Drizzle',
    description: 'Consistent fine droplet fallout with damp surface conditions.',
    category: 'drizzle',
    accentHex: '#0EA5E9',
  },
  55: {
    code: 55,
    label: 'Dense Drizzle',
    shortLabel: 'Dense Drizzle',
    description: 'Heavy mist droplets lowering visibility and saturating surfaces.',
    category: 'drizzle',
    accentHex: '#0284C7',
  },
  56: {
    code: 56,
    label: 'Light Freezing Drizzle',
    shortLabel: 'Frz Drizzle',
    description: 'Sub-zero fine drizzle capable of forming thin surface glaze.',
    category: 'freezing-rain',
    accentHex: '#7DD3FC',
  },
  57: {
    code: 57,
    label: 'Dense Freezing Drizzle',
    shortLabel: 'Frz Drizzle',
    description: 'Persistent supercooled drizzle creating rapid ice accumulation.',
    category: 'freezing-rain',
    accentHex: '#7DD3FC',
  },
  61: {
    code: 61,
    label: 'Slight Rain',
    shortLabel: 'Light Rain',
    description: 'Gentle steady rainfall from mid-level nimbostratus clouds.',
    category: 'rain',
    accentHex: '#38BDF8',
  },
  63: {
    code: 63,
    label: 'Moderate Rain',
    shortLabel: 'Rain',
    description: 'Steady rainfall creating wet pavement and reduced visibility.',
    category: 'rain',
    accentHex: '#0EA5E9',
  },
  65: {
    code: 65,
    label: 'Heavy Rain',
    shortLabel: 'Heavy Rain',
    description: 'Intense downpour with elevated surface runoff rates.',
    category: 'rain',
    accentHex: '#2563EB',
  },
  66: {
    code: 66,
    label: 'Light Freezing Rain',
    shortLabel: 'Frz Rain',
    description: 'Rain freezing on contact with sub-freezing terrain.',
    category: 'freezing-rain',
    accentHex: '#93C5FD',
  },
  67: {
    code: 67,
    label: 'Heavy Freezing Rain',
    shortLabel: 'Hvy Frz Rain',
    description: 'High-impact freezing rain creating hazardous ice accretion.',
    category: 'freezing-rain',
    accentHex: '#93C5FD',
  },
  71: {
    code: 71,
    label: 'Slight Snowfall',
    shortLabel: 'Light Snow',
    description: 'Light crystalline snowflakes drifting with gentle accumulation.',
    category: 'snow',
    accentHex: '#E0F2FE',
  },
  73: {
    code: 73,
    label: 'Moderate Snowfall',
    shortLabel: 'Snow',
    description: 'Steady snowfall accumulating cleanly across exposed terrain.',
    category: 'snow',
    accentHex: '#E0F2FE',
  },
  75: {
    code: 75,
    label: 'Heavy Snowfall',
    shortLabel: 'Heavy Snow',
    description: 'Dense snowfall rapidly reducing visibility and adding depth.',
    category: 'snow',
    accentHex: '#BAE6FD',
  },
  77: {
    code: 77,
    label: 'Snow Grains',
    shortLabel: 'Snow Grains',
    description: 'Fine opaque ice grains falling from stratiform cloud layers.',
    category: 'snow',
    accentHex: '#E0F2FE',
  },
  80: {
    code: 80,
    label: 'Slight Rain Showers',
    shortLabel: 'Showers',
    description: 'Brief convective rain bands alternating with bright breaks.',
    category: 'rain',
    accentHex: '#38BDF8',
  },
  81: {
    code: 81,
    label: 'Moderate Rain Showers',
    shortLabel: 'Showers',
    description: 'Passing convective showers with gusty outflow transitions.',
    category: 'rain',
    accentHex: '#0EA5E9',
  },
  82: {
    code: 82,
    label: 'Violent Rain Showers',
    shortLabel: 'Violent Rain',
    description: 'Torrential convective bursts with rapid local pooling risk.',
    category: 'rain',
    accentHex: '#1D4ED8',
  },
  85: {
    code: 85,
    label: 'Slight Snow Showers',
    shortLabel: 'Snow Showers',
    description: 'Intermittent convective flurries passing across the area.',
    category: 'snow',
    accentHex: '#E0F2FE',
  },
  86: {
    code: 86,
    label: 'Heavy Snow Showers',
    shortLabel: 'Hvy Snow Shw',
    description: 'Squall-like bursts of heavy snow lowering visibility sharply.',
    category: 'snow',
    accentHex: '#BAE6FD',
  },
  95: {
    code: 95,
    label: 'Thunderstorm',
    shortLabel: 'Storm',
    description: 'Active convective cells producing lightning and gusty winds.',
    category: 'thunderstorm',
    accentHex: '#818CF8',
  },
  96: {
    code: 96,
    label: 'Thunderstorm with Hail',
    shortLabel: 'Storm & Hail',
    description: 'Strong updrafts generating electrical discharges and small hail.',
    category: 'thunderstorm',
    accentHex: '#A78BFA',
  },
  99: {
    code: 99,
    label: 'Severe Hail Thunderstorm',
    shortLabel: 'Severe Storm',
    description: 'Intense convective supercell threat with heavy hail potential.',
    category: 'thunderstorm',
    accentHex: '#C084FC',
  },
};

export function getWmoInfo(code: number): WmoInfo {
  return (
    WMO_MAP[code] ?? {
      code,
      label: 'Variable Sky',
      shortLabel: 'Variable',
      description: 'Transitional atmospheric conditions observed.',
      category: 'partly-cloudy',
      accentHex: '#60A5FA',
    }
  );
}

export function formatTemp(celsius: number, unit: UnitSettings['temp'], includeUnit = true): string {
  const value = unit === 'F' ? (celsius * 9) / 5 + 32 : celsius;
  const rounded = Math.round(value);
  return includeUnit ? `${rounded}°${unit}` : `${rounded}°`;
}

export function convertTempValue(celsius: number, unit: UnitSettings['temp']): number {
  return unit === 'F' ? (celsius * 9) / 5 + 32 : celsius;
}

export function formatWind(kmh: number, unit: UnitSettings['wind']): { value: string; label: string } {
  switch (unit) {
    case 'mph':
      return { value: Math.round(kmh * 0.621371).toString(), label: 'mph' };
    case 'ms':
      return { value: (kmh / 3.6).toFixed(1), label: 'm/s' };
    case 'kn':
      return { value: Math.round(kmh * 0.539957).toString(), label: 'kn' };
    default:
      return { value: Math.round(kmh).toString(), label: 'km/h' };
  }
}

export function formatPressure(hPa: number, unit: UnitSettings['pressure']): { value: string; label: string } {
  switch (unit) {
    case 'inHg':
      return { value: (hPa * 0.02953).toFixed(2), label: 'inHg' };
    case 'mmHg':
      return { value: Math.round(hPa * 0.750062).toString(), label: 'mmHg' };
    default:
      return { value: Math.round(hPa).toString(), label: 'hPa' };
  }
}

export function formatPrecip(mm: number, unit: UnitSettings['precip']): { value: string; label: string } {
  if (unit === 'in') {
    return { value: (mm / 25.4).toFixed(2), label: 'in' };
  }
  return { value: mm < 10 && mm > 0 ? mm.toFixed(1) : Math.round(mm).toString(), label: 'mm' };
}

export function formatVisibility(meters: number, unit: UnitSettings['visibility']): { value: string; label: string } {
  if (unit === 'mi') {
    return { value: (meters / 1609.34).toFixed(1), label: 'mi' };
  }
  return { value: (meters / 1000).toFixed(1), label: 'km' };
}

export function getCompassDirection(deg: number): string {
  const dirs = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
  const idx = Math.round(((deg % 360) / 22.5)) % 16;
  return dirs[idx] ?? 'N';
}

export function getBeaufortScale(kmh: number): { force: number; label: string } {
  const thresholds = [1, 5, 11, 19, 28, 38, 49, 61, 74, 88, 102, 117];
  const labels = [
    'Calm',
    'Light Air',
    'Light Breeze',
    'Gentle Breeze',
    'Moderate Breeze',
    'Fresh Breeze',
    'Strong Breeze',
    'Near Gale',
    'Gale',
    'Strong Gale',
    'Storm',
    'Violent Storm',
    'Hurricane Force',
  ];
  let force = 0;
  for (let i = 0; i < thresholds.length; i++) {
    if (kmh > thresholds[i]) force = i + 1;
  }
  return { force, label: labels[force] ?? 'Calm' };
}

export function getUvCategory(uv: number): { label: string; colorClass: string; advice: string } {
  if (uv < 3) return { label: 'Low', colorClass: 'text-emerald-400', advice: 'Minimal solar protection required.' };
  if (uv < 6) return { label: 'Moderate', colorClass: 'text-amber-300', advice: 'Wear sunglasses and SPF 30+ near midday.' };
  if (uv < 8) return { label: 'High', colorClass: 'text-orange-400', advice: 'Seek shade between 10:00 and 16:00.' };
  if (uv < 11) return { label: 'Very High', colorClass: 'text-rose-400', advice: 'Extra UV protection essential for exposed skin.' };
  return { label: 'Extreme', colorClass: 'text-fuchsia-400', advice: 'Avoid direct midday exposure without full shielding.' };
}

export function getUsAqiCategory(aqi: number | null): {
  label: string;
  colorHex: string;
  textClass: string;
  bgClass: string;
  advice: string;
} {
  if (aqi === null) {
    return {
      label: 'Unavailable',
      colorHex: '#64748B',
      textClass: 'text-slate-400',
      bgClass: 'bg-slate-500/15',
      advice: 'Air quality telemetry is currently unavailable.',
    };
  }
  if (aqi <= 50) {
    return {
      label: 'Good',
      colorHex: '#34D399',
      textClass: 'text-emerald-400',
      bgClass: 'bg-emerald-400/15',
      advice: 'Clean ambient air with virtually zero respiratory risk.',
    };
  }
  if (aqi <= 100) {
    return {
      label: 'Moderate',
      colorHex: '#FBBF24',
      textClass: 'text-amber-300',
      bgClass: 'bg-amber-400/15',
      advice: 'Acceptable air quality; unusually sensitive individuals take note.',
    };
  }
  if (aqi <= 150) {
    return {
      label: 'Sensitive',
      colorHex: '#FB923C',
      textClass: 'text-orange-400',
      bgClass: 'bg-orange-400/15',
      advice: 'Sensitive groups should limit prolonged outdoor exertion.',
    };
  }
  if (aqi <= 200) {
    return {
      label: 'Unhealthy',
      colorHex: '#F87171',
      textClass: 'text-rose-400',
      bgClass: 'bg-rose-400/15',
      advice: 'Everyone should reduce sustained outdoor physical exertion.',
    };
  }
  if (aqi <= 300) {
    return {
      label: 'Very Unhealthy',
      colorHex: '#C084FC',
      textClass: 'text-purple-400',
      bgClass: 'bg-purple-400/15',
      advice: 'Health alert: stay indoors with filtered air where possible.',
    };
  }
  return {
    label: 'Hazardous',
    colorHex: '#E11D48',
    textClass: 'text-rose-500',
    bgClass: 'bg-rose-500/20',
    advice: 'Emergency air quality conditions; avoid outdoor exposure.',
  };
}

export function getDewPointComfort(dewPointC: number): { label: string; detail: string } {
  if (dewPointC < 10) return { label: 'Crisp & Dry', detail: 'Very comfortable, low atmospheric moisture.' };
  if (dewPointC < 16) return { label: 'Comfortable', detail: 'Balanced humidity for outdoor activity.' };
  if (dewPointC < 19) return { label: 'Noticeably Humid', detail: 'Slight mugginess during warm afternoons.' };
  if (dewPointC < 22) return { label: 'Muggy', detail: 'Elevated moisture slows evaporative cooling.' };
  return { label: 'Oppressive', detail: 'High latent moisture; heavy tropical feel.' };
}

export function formatTimeInZone(isoOrDate: string | Date, timeZone: string, format: TimeFormat): string {
  const date = typeof isoOrDate === 'string' ? new Date(isoOrDate) : isoOrDate;
  if (Number.isNaN(date.getTime())) return '--:--';
  try {
    return new Intl.DateTimeFormat('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: format === '12h',
      timeZone,
    }).format(date);
  } catch {
    return new Intl.DateTimeFormat('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: format === '12h',
    }).format(date);
  }
}

export function formatHourShort(isoString: string, format: TimeFormat): string {
  // Open-Meteo returns local ISO like "2026-12-12T14:00" when timezone=auto
  const match = /T(\d{2}):(\d{2})/.exec(isoString);
  if (!match) return isoString;
  const hour = Number(match[1]);
  if (format === '24h') {
    return `${String(hour).padStart(2, '0')}:00`;
  }
  const period = hour >= 12 ? 'PM' : 'AM';
  const h12 = hour % 12 === 0 ? 12 : hour % 12;
  return `${h12} ${period}`;
}

export function formatMinutelyShort(isoString: string, format: TimeFormat): string {
  const match = /T(\d{2}):(\d{2})/.exec(isoString);
  if (!match) return isoString;
  const hour = Number(match[1]);
  const minute = match[2];
  if (format === '24h') {
    return `${String(hour).padStart(2, '0')}:${minute}`;
  }
  const period = hour >= 12 ? 'PM' : 'AM';
  const h12 = hour % 12 === 0 ? 12 : hour % 12;
  return `${h12}:${minute} ${period}`;
}

export function formatDayName(dateStr: string, index: number): { day: string; dateLabel: string } {
  if (index === 0) {
    const [, m, d] = dateStr.split('-');
    return { day: 'Today', dateLabel: `${m}/${d}` };
  }
  if (index === 1) {
    const [, m, d] = dateStr.split('-');
    return { day: 'Tomorrow', dateLabel: `${m}/${d}` };
  }
  const parsed = new Date(`${dateStr}T12:00:00Z`);
  const day = new Intl.DateTimeFormat('en-US', { weekday: 'short', timeZone: 'UTC' }).format(parsed);
  const dateLabel = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }).format(parsed);
  return { day, dateLabel };
}
