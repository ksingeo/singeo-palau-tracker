// Google Maps basemap for the Leaflet map, via the official Maps JavaScript
// API and the GoogleMutant plugin (keeps every Leaflet layer and tooltip).
//
// The API key comes from data/site-config.json (written by the GitHub Action
// from the GOOGLE_MAPS_API_KEY secret) or GOOGLE_MAPS.apiKey in config.js.
// Without a key, or if Google rejects it, the map keeps an open basemap.
/* global L, google */
import { GOOGLE_MAPS } from "./config.js";

// Google "night" style, tuned for an ocean-heavy view. Used in dark theme.
const NIGHT = [
  { elementType: "geometry", stylers: [{ color: "#1d2330" }] },
  { elementType: "labels.text.stroke", stylers: [{ color: "#191c21" }] },
  { elementType: "labels.text.fill", stylers: [{ color: "#a3a9b2" }] },
  { featureType: "administrative", elementType: "geometry", stylers: [{ color: "#3a4049" }] },
  { featureType: "administrative.country", elementType: "labels.text.fill", stylers: [{ color: "#c4c9d0" }] },
  { featureType: "administrative.locality", elementType: "labels.text.fill", stylers: [{ color: "#d6dae0" }] },
  { featureType: "poi", elementType: "labels.text.fill", stylers: [{ color: "#8a919c" }] },
  { featureType: "poi.park", elementType: "geometry", stylers: [{ color: "#1f3328" }] },
  { featureType: "road", elementType: "geometry", stylers: [{ color: "#2c3138" }] },
  { featureType: "road", elementType: "labels.text.fill", stylers: [{ color: "#8a919c" }] },
  { featureType: "road.highway", elementType: "geometry", stylers: [{ color: "#3a4049" }] },
  { featureType: "transit", elementType: "geometry", stylers: [{ color: "#2c3138" }] },
  { featureType: "water", elementType: "geometry", stylers: [{ color: "#0d1a2b" }] },
  { featureType: "water", elementType: "labels.text.fill", stylers: [{ color: "#4f6a8a" }] },
];

const OPEN_LAYERS = (dark) => ({
  "Open map (CARTO)": L.tileLayer(`https://{s}.basemaps.cartocdn.com/${dark ? "dark_all" : "light_all"}/{z}/{x}/{y}{r}.png`,
    { attribution: "© OpenStreetMap contributors © CARTO", subdomains: "abcd", maxZoom: 19 }),
  "Open satellite (Esri)": L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
    { attribution: "Imagery © Esri, Maxar, Earthstar Geographics", maxZoom: 18 }),
});

async function findKey() {
  try {
    const r = await fetch(`data/site-config.json?_=${Math.floor(Date.now() / 600000)}`);
    if (r.ok) {
      const k = (await r.json()).googleMapsApiKey;
      if (k) return k;
    }
  } catch { /* no site config: local preview */ }
  return GOOGLE_MAPS.apiKey || "";
}

let authFailed = false, onAuthFail = null;
// Google calls this global when the key is invalid, restricted or unbilled.
window.gm_authFailure = () => { authFailed = true; if (onAuthFail) onAuthFail(); };

function loadGoogle(key, timeoutMs = 15000) {
  if (window.google?.maps?.Map) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("Google Maps did not load (blocked or offline)")), timeoutMs);
    window.__ptGoogleReady = async () => {
      try {
        await google.maps.importLibrary("maps");   // fills google.maps.Map for GoogleMutant
        clearTimeout(timer); resolve();
      } catch (e) { clearTimeout(timer); reject(e); }
    };
    const s = document.createElement("script");
    s.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(key)}&v=weekly&loading=async&callback=__ptGoogleReady`;
    s.async = true;
    s.onerror = () => { clearTimeout(timer); reject(new Error("Google Maps script failed to load")); };
    document.head.append(s);
  });
}

/**
 * Show an open basemap at once, then switch to Google when available.
 * onStatus(ok, message, configured) reports to the dashboard's status panel.
 */
export function setupBasemap(map, layerControl, { dark, onStatus = () => {} }) {
  const open = OPEN_LAYERS(dark);
  Object.entries(open).forEach(([n, l]) => layerControl.addBaseLayer(l, n));
  open["Open map (CARTO)"].addTo(map);

  (async () => {
    const key = await findKey();
    if (!key) { onStatus(false, "No Google Maps API key: using the open basemap. Add the GOOGLE_MAPS_API_KEY secret.", false); return; }
    if (!L.gridLayer.googleMutant) { onStatus(false, "GoogleMutant plugin failed to load: using the open basemap.", true); return; }
    try {
      await loadGoogle(key);
    } catch (e) { onStatus(false, `${e.message}: using the open basemap.`, true); return; }
    if (authFailed) { onStatus(false, "Google rejected the API key: using the open basemap.", true); return; }

    const gm = (type, extra = {}) => L.gridLayer.googleMutant({ type, maxZoom: 21, ...extra });
    const google = {
      "Google Maps": gm("roadmap", { styles: dark ? NIGHT : [] }),
      "Google Satellite": gm("satellite"),
      "Google Hybrid": gm("hybrid"),
      "Google Terrain": gm("terrain", { styles: dark ? NIGHT : [] }),
    };
    const wanted = GOOGLE_MAPS.defaultType && google[GOOGLE_MAPS.defaultType] ? GOOGLE_MAPS.defaultType : "Google Maps";
    Object.values(open).forEach((l) => { map.removeLayer(l); layerControl.removeLayer(l); });
    Object.entries(google).forEach(([n, l]) => layerControl.addBaseLayer(l, n));
    google[wanted].addTo(map);
    onStatus(true, `${wanted} basemap loaded`, true);

    onAuthFail = () => {      // key rejected after loading: put the open basemap back
      Object.values(google).forEach((l) => { map.removeLayer(l); layerControl.removeLayer(l); });
      Object.entries(open).forEach(([n, l]) => layerControl.addBaseLayer(l, n));
      open["Open map (CARTO)"].addTo(map);
      onStatus(false, "Google rejected the API key (check restrictions and billing): using the open basemap.", true);
    };
    if (authFailed) onAuthFail();
  })();
}
