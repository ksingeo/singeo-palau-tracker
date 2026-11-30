# Palau Tracker

A live dashboard for the Republic of Palau: ships in and around the EEZ,
flights, Palau news and Facebook pages, weather and sea state, typhoons,
earthquakes and tsunami bulletins, coral heat stress and fishing activity.
Hover over anything (map markers, list rows, tiles, chart points, news cards)
to see its details.

## What's on it

| Panel | Source | Refresh |
|---|---|---|
| **Ships (AIS)** in/around the EEZ, with flag, type, speed, destination, EEZ / territorial-sea status, tracks and a watch list | [aisstream.io](https://aisstream.io) (free key) | every run (~20 min) |
| **Flights** within 250 NM of Roman Tmetuchl Intl (ROR), 24 h flight log, likely arrivals | adsb.lol + adsb.fi; optional live mode from OpenSky in your browser | every run / 3 min live |
| **News**: Island Times, PalauGov.pw, RNZ Pacific, Pacific Island Times, Google News, Bing News, filtered for Palau and tagged by topic and country | RSS | every run |
| **Facebook**: Island Times, Office of the President, Tia Belau, PVA, MHHS, NEMO, Palau Weather Service | Facebook page plugin | live |
| **Weather & sea**: current conditions, 7-day forecast, 48 h temperature and rain, waves and swell, Malakal Harbor tides | Open-Meteo, NOAA CO-OPS | live in browser |
| **Typhoons** (tracks + forecast cones), **tsunami bulletins**, **earthquakes** within 1,500 km | GDACS, NOAA PTWC/NTWC, USGS | every run / live |
| **Coral health**: reef SST vs bleaching threshold, Degree Heating Weeks, bleaching alert level; satellite true colour and SST map layers | NOAA Coral Reef Watch, NASA GIBS | daily |
| **Fishing activity**: fishing, encounters (possible transshipment), loitering, AIS gaps, port visits, effort by flag, effort grid | Global Fishing Watch (free token) | every 6 h |
| **ROR airport board**: scheduled arrivals and departures with status, delays, cancellations and aircraft, linked to live ADS-B positions | AeroDataBox (free RapidAPI key); falls back to ADS-B-observed flights | every 6 h |
| **Port of Malakal**: ships in port, ships heading for Palau (from their AIS destination) and a 45-day port-call log | derived from AIS | every run |
| **King tides & sea level**: calendar of king / very high / very low tides for the next 6 months, and observed sea level vs. tide prediction | NOAA CO-OPS (Malakal 1841367), UH Sea Level Center | twice daily |
| **Visitor arrivals**: monthly arrivals, year-on-year change, year to date, arrivals by market | Palau Visitors Authority monthly report PDFs | daily |
| **US policy & Compact funding**: bills in Congress about Palau / COFA (with latest action), Federal Register notices, federal obligations in Palau by year and agency, largest grants | GovInfo, Congress.gov, Federal Register, USAspending.gov | every 12 h |
| **US military activity**: defense news, new and largest Defense contracts performed in Palau, DoD spending by year | Google News / DVIDS, USAspending.gov | every 3 h |
| **Vessel watch list**: flag ships by MMSI, IMO or name (gold ring on the map, Watch tab, alerts bar) | `assets/watchlist.json` + per-browser list | live |
| **Backup live maps**: VesselFinder, MarineTraffic and the adsb.lol globe | embeds | live |
| **Data sources** status, **traffic trends** (14 days), **watch list** | | |

## Set-up (one time, about 10 minutes)

1. **Merge this branch into `main`.** Scheduled GitHub Actions only run on the default branch.
2. **Turn on GitHub Pages:** repo **Settings → Pages → Build and deployment → Source: GitHub Actions**.
3. **Add the free API keys** under **Settings → Secrets and variables → Actions → New repository secret**:
   - `AISSTREAM_API_KEY`: sign in at <https://aisstream.io/authenticate> and create a key (ships).
   - `GFW_TOKEN`: request a non-commercial token at <https://globalfishingwatch.org/our-apis/tokens> (fishing activity).

   - `AERODATABOX_API_KEY`: subscribe to the free Basic plan of [AeroDataBox on RapidAPI](https://rapidapi.com/aedbx-aedbx/api/aerodatabox) and copy your RapidAPI key (airport board).
   - `GOOGLE_MAPS_API_KEY`: Google Maps basemap (see below). Without it the map uses an open basemap.
   - `DATA_GOV_API_KEY`: free at <https://api.data.gov/signup/> (Congress bills and their status; without it a shared, heavily rate-limited demo key is used).

   Without them the dashboard still works and shows set-up hints in those panels.
4. **Run it:** **Actions → Update data & deploy → Run workflow.** The site appears at
   `https://<your-user>.github.io/singeo-palau-tracker/`, and the workflow then re-runs every ~20 minutes.

> The site is public (it's a public repo on GitHub Pages). It contains only public data. Your API keys stay in GitHub secrets and are never published.

> GitHub pauses scheduled workflows in a repo with no activity for 60 days. If the data stops updating, re-enable the workflow on the Actions tab.

## Google Maps basemap

The map uses Google Maps (road map, satellite, hybrid and terrain, with Google's night style in dark theme) through the official Maps JavaScript API. The ships, aircraft, boundaries and other layers are drawn on top with Leaflet, so all hover details work the same.

1. In the [Google Cloud console](https://console.cloud.google.com/), create a project and attach a billing account. Google requires billing for Maps, and its monthly free allowance normally covers a personal dashboard (check current pricing).
2. **APIs & Services → Library → Maps JavaScript API → Enable.**
3. **APIs & Services → Credentials → Create credentials → API key**, then edit the key:
   - **Application restrictions → Websites:** `https://ksingeo.github.io/singeo-palau-tracker/*` (plus `http://localhost:8000/*` if you preview locally).
   - **API restrictions → Restrict key → Maps JavaScript API.**
4. Add the key as the repository secret `GOOGLE_MAPS_API_KEY` and re-run the workflow.

> A Maps JavaScript API key is always visible in the page's code; that's how Google designed it. The website restriction in step 3 stops anyone else from using it.

If the key is missing, rejected or Google can't be reached, the map falls back to an open basemap (CARTO / Esri) automatically and the Data sources panel says why. Change the default Google style with `GOOGLE_MAPS.defaultType` in `assets/js/config.js`.

## Units

Everything on the dashboard is shown in US customary units: °F, miles, feet, inches, mph, inHg and square miles. The data files in `data/` keep their source units (°C, metres, kilometres, nautical miles, knots); `assets/js/util.js` (`u`, `toF`, `miText`, …) converts them for display. Two deliberate exceptions:

- The legal limits keep their nautical-mile definitions alongside miles: EEZ 200 nmi (≈ 230 mi) and territorial sea 12 nmi (≈ 13.8 mi).
- Coral heat stress (Degree Heating Weeks) stays in NOAA's °C-weeks, because NOAA's bleaching alert levels (4 and 8) are defined on that scale.

## Customising

- **Facebook pages:** edit `FACEBOOK_PAGES` in `assets/js/config.js`, or use **Edit pages** on the dashboard (saved per browser).
- **News sources and filters:** `SOURCES`, `EXCLUDE` and `TOPICS` in `scripts/fetch_news.py`.
- **Ship watch list:** `WATCH_NAME` regex in `scripts/fetch_ships.py` (or a `SHIP_WATCH_REGEX` env var); flag rules are in `enrich()`.
- **Vessel watch list:** add entries to `assets/watchlist.json` (shared by everyone who opens the site), or use **Edit vessel watch list** in the Watch tab (saved per browser).
- **Airport board refresh / quota:** repository variable `AIRPORT_REFRESH_HOURS` (default 6 → about 240 requests a month).
- **AIS listening time:** repository variable `AIS_LISTEN_SECONDS` (default 150).
- **Map centre, quake radius, tide station:** `assets/js/config.js`.

## Run locally

```bash
pip install -r requirements.txt
```

```bash
AISSTREAM_API_KEY=... GFW_TOKEN=... AERODATABOX_API_KEY=... DATA_GOV_API_KEY=... python scripts/update_all.py
```

```bash
python -m http.server 8000
```

Then open <http://localhost:8000>. Tests: `python tests/test_pipeline.py`.

## Layout

```
index.html                 dashboard page
assets/css/styles.css      light/dark theme
assets/js/                 app.js (panels), map.js (Leaflet), charts.js (SVG charts), tips.js (hover cards), config.js
assets/geo/                Palau EEZ, 12 NM territorial sea, boundary lines (Marine Regions, CC-BY 4.0)
scripts/                   data fetchers run by the GitHub Action (update_all.py runs them all)
data/                      generated JSON (the deployed site always has the latest; this copy is a seed)
.github/workflows/         scheduled update + Pages deploy
```

## Limits worth knowing

- **AIS and ADS-B coverage around Palau is thin.** Both depend on volunteer shore receivers, so ships far offshore and aircraft away from Koror can be missing. Global Fishing Watch (satellite AIS, ~3–5 day lag) and the backup maps fill some of the gap. Vessels that switch AIS off are invisible to all of these.
- **Facebook** doesn't allow searching public posts, so the dashboard embeds specific public pages. Browser tracking protection or ad blockers can hide the embeds; each tab has an "Open on Facebook" link.
- **The western EEZ edge** with the Philippines and Indonesia is a provisional median line, not a settled boundary.
- **Visitor arrivals:** PVA reports before mid-2026 are images, so only recent months (and figures later reports quote) can be read automatically. The chart grows by one month each time PVA publishes.
- **UH sea-level observations** arrive 1–2 months late; king-tide dates come from NOAA's astronomical predictions and don't include weather effects.
- **Port calls** count AIS class-A ships within 4 NM of Malakal Harbor; AIS destinations are typed by crews and can be stale.
- Not for navigation or safety-of-life decisions. Follow Palau NEMO and the National Weather Service for warnings.
