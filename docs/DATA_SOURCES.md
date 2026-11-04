# Data sources & verification status (2026-11-03)

| Source | Status | Notes |
|---|---|---|
| Open-Meteo `meteoswiss_icon_ch1`, `ecmwf_ifs` | IDs taken from the docs | The sandbox could not fetch a live response. A model missing from the response is shown as UNAVAILABLE. |
| Open-Meteo `meteoswiss_icon_ch2` | Live response verified (2026-11-03: 133 h of data) | |
| MeteoSwiss OGD SMN WAE CSV | Real response verified | `;` separator, `DD.MM.YYYY HH:MM` timestamps in UTC. Land station, so it is not representative of the harbour. |
| Alplakes delft3d-flow/zurich point | Real response verified | Nearest cell is 183 m from the query point. 3-hourly. |
| Zürichsee rules (Merkblatt Jan 2026) | Verified | Fishing hours and the 2-rod limit come from 2019 sources and are NOT verified. |
| Au harbour coordinates | NOT verified | Approximate. |
| Bathymetry, shoreline orientation | Not available | Not shown. |
| Gust thresholds 40 / 55 km/h | App heuristic | Not an official warning. |

## Added 2026-11-04
| Source | Status |
|---|---|
| Zugersee rules — Kanton Zug, Infoblatt Angelfischerei (Stand Nov 2025) | Read from the official PDF; daily limits not stated in the document (shown as "not stated") |
| Obersee rules — SG 854.351.3 (Stand 1.2.2019) | Official text, but older; labelled in the app |
| Alplakes Zugersee — mitgcm/zug | Live response verified |
| BAFU level station 2017 | Station name "Zug", ≈413.2 m — verified live |
| swissBATHY3D Zugersee (2016) | Gridded by workflow (39.3 M points) |
| Species photos — Wikimedia Commons lead images | Free licences only; author + licence shown in the guide |
| Angler catch 2024 — Konkordat Zürichsee–Linthkanal–Walensee Jahresbericht 2024 | Read from the official PDF |
