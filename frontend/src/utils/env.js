// src/utils/env.js
// Unified env accessor that works in CRA and Vite without bare `import.meta` warnings.
export function getEnv(nameVite, nameCRA) {
  let viteVal = "";
  try {
    if (typeof import.meta !== "undefined" && import.meta.env) {
      viteVal = import.meta.env[nameVite] || "";
    }
  } catch {}
  const craVal =
    (typeof process !== "undefined" && process.env && process.env[nameCRA]) || "";
  return viteVal || craVal || "";
}
