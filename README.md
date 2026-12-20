# Bisszyt

iPhone-first PWA (Turkish UI) for shore fishing at Au Hafen, Zürichsee.

- **Forecast:** Open-Meteo, multi-model (ICON-CH1 → ICON-CH2 → ECMWF IFS), 168 h, best model per hour, model spread shown.
- **Observations:** MeteoSwiss SwissMetNet station WAE (10-minute values), fetched through `/api/observations`.
- **Lake temperature:** Eawag Alplakes Delft3D model (MODELLED), fetched through `/api/lake`.
- **Verification:** an hourly scheduled snapshot is stored in Netlify Blobs. `/api/verification` returns MAE, RMSE and bias for wind speed and gusts, and circular MAE for wind direction, per model and lead time.
- **Fishing engine:** an explainable heuristic 0–100 score for Egli, Zander and Hecht. Thunderstorms, dangerous gusts and the legal fishing-hour gate block the score.
- **Map:** swisstopo tiles. No bathymetry, because no verified source is available.
- Every value carries one of these labels: MEASURED, FORECAST, MODELLED, DERIVED, HEURISTIC, HISTORICAL, UNAVAILABLE.

Details are in `docs/DATA_SOURCES.md`.

## Development

```
npm ci && npm test && npm run dev
```

## Deploy

Netlify builds from the `main` branch (see `netlify.toml`).

<sub>Developed with the support of Claude Code.</sub>
