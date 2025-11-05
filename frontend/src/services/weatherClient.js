// src/services/weatherClient.js
import { getEnv } from "../utils/env";

// One-time log to verify env loaded (remove if noisy)
const OWM_PRESENT = !!getEnv("VITE_OWM_KEY", "REACT_APP_OWM_KEY");
console.log("OWM key present:", OWM_PRESENT);

const OWM_KEY = getEnv("VITE_OWM_KEY", "REACT_APP_OWM_KEY");

export async function getCurrentWeather(lat, lon) {
  const url = `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&units=metric&appid=${OWM_KEY}`;
  const resp = await fetch(url);
  if (!resp.ok) {
    const txt = await resp.text().catch(() => "");
    console.warn("OWM error", resp.status, txt);
    throw new Error(`OWM ${resp.status}`);
  }
  return resp.json();
}
