// src/services/orsClient.js
import { getEnv } from "../utils/env";

// One-time log to verify env loaded (remove if noisy)
const ORS_TOKEN_PRESENT = !!getEnv("VITE_ORS_KEY", "REACT_APP_ORS_KEY");
console.log("ORS key present:", ORS_TOKEN_PRESENT);

// In CRA, setupProxy.js injects the Authorization header for /api/ors using REACT_APP_ORS_KEY.
// Never send Authorization from the browser.
const BASE = "/api/ors";

async function throwIfNotOk(resp, label) {
  if (resp.ok) return;
  let msg = `${label} ${resp.status}`;
  try { const txt = await resp.text(); if (txt) msg += ` • ${txt}`; } catch {}
  throw new Error(msg);
}

export async function orsMatrixDriving(locations) {
  const resp = await fetch(`${BASE}/v2/matrix/driving-car`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      locations,                         // [[lon,lat], ...]
      metrics: ["distance", "duration"],
      resolve_locations: true,
    }),
  });
  await throwIfNotOk(resp, "ORS matrix");
  return resp.json();
}

export async function orsDirectionsDriving(coords, opts = {}) {
  // radiuses controls snapping tolerance; -1 = no limit
  const radiuses =
    Array.isArray(opts.radiuses) && opts.radiuses.length === coords.length
      ? opts.radiuses
      : new Array(coords.length).fill(-1);

  const resp = await fetch(`${BASE}/v2/directions/driving-car/geojson`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      coordinates: coords,               // [[lon,lat], ...]
      language: "en",
      units: "m",                        // meters; convert to km in UI exactly once
      instructions: true,
      geometry_simplify: true,
      radiuses,                          // avoid 350 m snapping failures
    }),
  });
  await throwIfNotOk(resp, "ORS directions");
  return resp.json();
}
