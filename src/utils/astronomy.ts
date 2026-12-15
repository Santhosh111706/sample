import * as SunCalc from 'suncalc';
import type { AstronomyData } from '../types/weather';

function toDegrees(rad: number): number {
  return (rad * 180) / Math.PI;
}

function safeDate(d: Date | null | undefined): Date | null {
  if (!d || Number.isNaN(d.getTime())) return null;
  return d;
}

export function getMoonPhaseName(phase: number): string {
  if (phase < 0.03 || phase >= 0.97) return 'New Moon';
  if (phase < 0.22) return 'Waxing Crescent';
  if (phase < 0.28) return 'First Quarter';
  if (phase < 0.47) return 'Waxing Gibbous';
  if (phase < 0.53) return 'Full Moon';
  if (phase < 0.72) return 'Waning Gibbous';
  if (phase < 0.78) return 'Last Quarter';
  return 'Waning Crescent';
}

export function computeAstronomy(lat: number, lon: number, now: Date = new Date()): AstronomyData {
  const sunTimes = SunCalc.getTimes(now, lat, lon);
  const sunPos = SunCalc.getPosition(now, lat, lon);
  const moonIllum = SunCalc.getMoonIllumination(now);
  const moonTimes = SunCalc.getMoonTimes(now, lat, lon);
  const moonPos = SunCalc.getMoonPosition(now, lat, lon);

  const solarAzimuthDeg = (toDegrees(sunPos.azimuth) + 180) % 360;
  const solarAltitudeDeg = toDegrees(sunPos.altitude);
  const moonAltitudeDeg = toDegrees(moonPos.altitude);

  return {
    solarAltitudeDeg,
    solarAzimuthDeg,
    sunrise: safeDate(sunTimes.sunrise),
    sunset: safeDate(sunTimes.sunset),
    solarNoon: safeDate(sunTimes.solarNoon),
    goldenHourStart: safeDate(sunTimes.goldenHour),
    goldenHourEnd: safeDate(sunTimes.sunsetStart),
    dawn: safeDate(sunTimes.dawn),
    dusk: safeDate(sunTimes.dusk),
    moonFraction: moonIllum.fraction,
    moonPhase: moonIllum.phase,
    moonPhaseName: getMoonPhaseName(moonIllum.phase),
    moonAgeDays: Number((moonIllum.phase * 29.530588).toFixed(1)),
    moonrise: safeDate(moonTimes.rise),
    moonset: safeDate(moonTimes.set),
    moonAltitudeDeg,
  };
}
