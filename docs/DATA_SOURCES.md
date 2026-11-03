# Data sources & verification status (2026-11-03)

| Source | Status | Notes |
|---|---|---|
| Open-Meteo `meteoswiss_icon_ch1`, `ecmwf_ifs` | IDs taken from the docs | The sandbox could not fetch a live response. A model missing from the response is shown as UNAVAILABLE. |
| Open-Meteo `meteoswiss_icon_ch2` | ID NOT verified | Treated as UNAVAILABLE if it is absent from the response. |
| MeteoSwiss OGD SMN WAE CSV | Real response verified | `;` separator, `DD.MM.YYYY HH:MM` timestamps in UTC. Land station, so it is not representative of the harbour. |
| Alplakes delft3d-flow/zurich point | Real response verified | Nearest cell is 183 m from the query point. 3-hourly. |
| Zürichsee rules (Merkblatt Jan 2026) | Verified | Fishing hours and the 2-rod limit come from 2019 sources and are NOT verified. |
| Au harbour coordinates | NOT verified | Approximate. |
| Bathymetry, shoreline orientation | Not available | Not shown. |
| Gust thresholds 40 / 55 km/h | App heuristic | Not an official warning. |
