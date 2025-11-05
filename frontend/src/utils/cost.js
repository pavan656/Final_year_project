// src/utils/cost.js

export function estimateFuelLiters(totalKm, economyKmPerL = 14) {
  if (!economyKmPerL || economyKmPerL <= 0) return 0;
  return totalKm / economyKmPerL;
}

export function estimateFuelCostINR(totalKm, pricePerL = 105, economyKmPerL = 14) {
  const liters = estimateFuelLiters(totalKm, economyKmPerL);
  return liters * pricePerL;
}

export function weatherPenaltyFactor(wx) {
  if (!wx) return 1;
  const main = (wx.weather?.[0]?.main || "").toLowerCase();
  const temp = wx.main?.temp ?? 25;
  const vis = wx.visibility ?? 10000;
  let f = 1;
  if (["thunderstorm","rain","drizzle"].some(k => main.includes(k))) f *= 1.15;
  if (["fog","mist","haze","smoke"].some(k => main.includes(k))) f *= 1.10;
  if (temp >= 38) f *= 1.05;
  if (vis < 4000) f *= 1.08;
  return f;
}
