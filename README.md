# Aether Observatory

A live hyperlocal meteorological observatory built with React 19, TypeScript, Tailwind CSS v4, Motion, and Leaflet. It automatically resolves your current location and streams real-time weather, 15-minute nowcasts, 72-hour atmospheric telemetry, 16-day forecasts, live Doppler radar, air quality, multi-model NWP consensus, marine/hydrology feeds, and solar/lunar ephemeris using **100% open-source, zero-API-key data sources**.

---

## Live Open-Source Data Sources

| Domain | Source | Telemetry Included |
| :--- | :--- | :--- |
| **Forecast & Nowcast** | [Open-Meteo Forecast API](https://open-meteo.com/) | Current weather, 15-min precipitation/CAPE/visibility nowcast (6h), 72h hourly profile, 16-day daily outlook |
| **Multi-Model Ensemble** | Open-Meteo NWP Models | Side-by-side 48h comparison of **Best Match**, **ECMWF IFS (0.25°)**, **NOAA GFS**, **DWD ICON**, and **CMC GEM** |
| **Air Quality & Aerosols** | [Open-Meteo / Copernicus CAMS](https://open-meteo.com/en/docs/air-quality-api) | US & European AQI, PM2.5, PM10, O₃, NO₂, SO₂, CO, NH₃, dust, aerosol optical depth (`550nm`), regional pollen |
| **Doppler & Satellite Radar** | [RainViewer](https://www.rainviewer.com/) + OpenStreetMap / CARTO | Animated past + nowcast precipitation radar tiles, optional IR satellite cloud overlay, opacity & playback scrubber |
| **Marine & Ocean** | [Open-Meteo Marine API](https://open-meteo.com/en/docs/marine-api) | Wave height, swell height, wave period & direction, ocean current velocity, sea surface temperature (coastal grids) |
| **Hydrology & Flood** | [Open-Meteo GloFAS Flood API](https://open-meteo.com/en/docs/flood-api) | Current river discharge (`m³/s`), seasonal mean, and peak discharge estimates |
| **Geolocation & Search** | Browser GPS + BigDataCloud + GeoJS / ipwho.is + Open-Meteo Geocoding | Precise GPS lock with reverse geocoding, automatic IP fallback, and global city search (`/` or `Ctrl+K`) |
| **Solar & Lunar Ephemeris** | [SunCalc](https://github.com/mourner/suncalc) | Real-time solar altitude/azimuth, sunrise/sunset, solar noon, dawn/dusk, golden hour, lunar illumination & phase |

---

## Key Features

- **Reactive Atmospheric Sky Canvas** (`src/components/AtmosphericCanvas.tsx`): Hardware-accelerated HTML5 Canvas background adapting dynamically to WMO weather codes, day/night solar altitude, cloud density, wind-tilted rain, snow, stars, and thunderstorm lightning, with full `prefers-reduced-motion` support.
- **Interactive Hourly Atmospheric Evolution** (`src/components/HourlyTimelineChart.tsx`): Scrubbable 24h / 48h / 72h timeline across 6 layers:
  - Temperature, Apparent Temperature & Dew Point
  - Precipitation Volume & Probability
  - Multi-Altitude Wind Shear (`10m`, `80m`, `120m` & gusts)
  - Solar Irradiance (Global Shortwave, Direct Beam, UV)
  - Cloud Cover & Convective Potential (`CAPE`)
  - Soil Temperature (`0cm`, `6cm`) & Evapotranspiration (`ET0`)
- **16-Day Expandable Outlook** (`src/components/DailyForecastPanel.tsx`): Scaled thermal range bars with per-day precipitation breakdown, dominant wind vectors, UV max, solar radiation sum, and daylight/sunshine duration.
- **Boundary Wind Shear, Barometry & Ephemeris** (`src/components/WindPressureModule.tsx`, `src/components/AstronomyModule.tsx`): Spring-animated 360° wind compass, Beaufort scale, MSL/surface barometer dial, `CAPE` / Lifted Index / `VPD` / `CIN` stability metrics, solar trajectory arc, and live moon phase SVG.
- **Outdoor Indices & Persistent Preferences** (`src/components/AtmosphericTelemetryBento.tsx`, `src/components/TopCommandBar.tsx`): Stargazing clarity, endurance comfort, and solar PV yield indices; saved pinned cities; and instant unit switching (`°C`/`°F`, `km/h`/`mph`/`m/s`/`kn`, `hPa`/`inHg`/`mmHg`, `24h`/`12h`) persisted in `localStorage`.

---

## Tech Stack

- **Framework:** React 19 + TypeScript + Vite 8
- **Styling:** Tailwind CSS v4 (`@tailwindcss/vite`) + self-hosted `@fontsource` fonts (`Plus Jakarta Sans`, `Space Grotesk`, `JetBrains Mono`)
- **Animations:** Motion (`motion/react`) with spring physics and `MotionConfig reducedMotion="user"`
- **Icons:** `@phosphor-icons/react`
- **Maps & Astronomy:** Leaflet + `suncalc`

---

## Local Development

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Type-check and build for production
npm run build

# Run linter
npm run lint
```

---

## Deploy to Vercel

This project compiles to a static bundle in `dist/` with no backend or secret environment variables required.

1. Import this repository at [vercel.com/new](https://vercel.com/new).
2. Keep the auto-detected **Vite** settings:
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
3. Deploy — Vercel serves over HTTPS automatically, enabling browser GPS geolocation out of the box.

---

## Project Structure

```text
src/
├── components/
│   ├── AirQualityModule.tsx          # CAMS AQI gauge, pollutants, AOD & pollen
│   ├── AnimatedNumber.tsx            # Spring-interpolated numerical readout
│   ├── AstronomyModule.tsx           # Solar trajectory arc & lunar ephemeris
│   ├── AtmosphericCanvas.tsx         # Live weather-reactive sky canvas
│   ├── AtmosphericTelemetryBento.tsx # Cloud layers, radiation, soil & indices
│   ├── DailyForecastPanel.tsx        # 16-day expandable outlook
│   ├── HeroAtmosphere.tsx            # Primary live weather + 15-min nowcast
│   ├── HourlyTimelineChart.tsx       # Interactive 24h-72h multi-layer chart
│   ├── LiveRadarMap.tsx              # Leaflet + RainViewer Doppler/IR radar
│   ├── LoadingSkeleton.tsx           # Layout-matched loading placeholder
│   ├── MultiModelMarineModule.tsx    # 5-model NWP consensus, marine & GloFAS
│   ├── TopCommandBar.tsx             # Search, GPS lock, saved cities & units
│   ├── WeatherGlyph.tsx              # Animated WMO weather icons
│   └── WindPressureModule.tsx        # Wind compass, shear & barometric dial
├── services/
│   └── weatherApi.ts                 # Geolocation & open-source API client
├── types/
│   └── weather.ts                    # TypeScript meteorological schemas
└── utils/
    ├── astronomy.ts                  # SunCalc ephemeris helpers
    └── wmo.ts                        # WMO codes, units, Beaufort, AQI & UV
```
