import { nameDay, pragueParts } from "./home-experience";
import type { WeatherCurrent } from "@/types";
export const morningStorageKey = "home-morning-announcement-last-day";
export function morningDay(date: Date): string | null {
  const p = pragueParts(date);
  return p.hour === "05" && p.minute === "30"
    ? `${p.year}-${p.month}-${p.day}`
    : null;
}
export function morningText(date: Date, weather: WeatherCurrent) {
  const greeting = `Dobré ráno. Je pět hodin a třicet minut. Dnes má svátek ${nameDay(date)}.`;
  const age = date.getTime() - Date.parse(weather.fetchedAt || "");
  const observationAge = date.getTime() - Date.parse(weather.observedAt || "");
  if (
    weather.stale ||
    !Number.isFinite(age) ||
    age < -60000 ||
    age > 3600000 ||
    !Number.isFinite(observationAge) ||
    observationAge < -60000 ||
    observationAge > 90 * 60000 ||
    weather.temperature == null ||
    !Number.isFinite(weather.temperature) ||
    weather.temperature < -90 ||
    weather.temperature > 65
  )
    return `${greeting} Aktuální venkovní počasí teď není dostupné.`;
  const temperature = Math.round(weather.temperature * 10) / 10,
    absolute = Math.abs(temperature);
  const unit = !Number.isInteger(absolute)
    ? "stupně"
    : absolute === 1
      ? "stupeň"
      : absolute >= 2 && absolute <= 4
        ? "stupně"
        : "stupňů";
  const number = new Intl.NumberFormat("cs-CZ", {
    maximumFractionDigits: 1,
  }).format(absolute);
  const description = weather.description?.slice(0, 100).trim();
  return `${greeting} Venku je podle Open-Meteo ${temperature < 0 ? "mínus " : ""}${number} ${unit} Celsia.${description ? ` ${description}.` : ""}`;
}
// A persistent daily claim prevents a reload, another route or another tab
// from replaying the same morning. Missing storage fails instead of repeating.
export function claimMorning(
  storage: Pick<Storage, "getItem" | "setItem">,
  day: string,
  owner: string,
) {
  const previous = storage.getItem(morningStorageKey);
  if (previous?.startsWith(`${day}|`)) return false;
  storage.setItem(morningStorageKey, `${day}|${owner}`);
  return true;
}
