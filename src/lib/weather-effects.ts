import type { WeatherCurrent, WeatherHourly } from "@/types";
export type WeatherScene =
  "snow" | "rain" | "leaves" | "winter" | "walk" | "none";
const snowCodes = new Set([71, 73, 75, 77, 85, 86]);
const rainCodes = new Set([
  51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82, 95, 96, 99,
]);
export const precipitationScene = (code: number | undefined): WeatherScene =>
  snowCodes.has(code!) ? "snow" : rainCodes.has(code!) ? "rain" : "none";
export function weatherScene(
  weather: WeatherCurrent,
  hourly: WeatherHourly[],
  now = Date.now(),
): WeatherScene {
  const age = now - Date.parse(weather.fetchedAt || "");
  const observedAge = now - Date.parse(weather.observedAt || "");
  if (
    weather.stale ||
    !Number.isFinite(age) ||
    age < -60000 ||
    age > 30 * 60000 ||
    !Number.isFinite(observedAge) ||
    observedAge < -60000 ||
    observedAge > 90 * 60000 ||
    weather.weatherCode == null
  )
    return "none";
  const current = precipitationScene(weather.weatherCode);
  if (current !== "none") return current;
  // Only the upcoming hour, never tomorrow's or the full day's maximum code.
  const upcoming = hourly.find((hour) => {
    const delta = Date.parse(hour.timestamp) - now;
    return (
      delta >= 0 &&
      delta <= 3600000 &&
      hour.rain >= 60 &&
      precipitationScene(hour.weatherCode) !== "none"
    );
  });
  if (upcoming) return precipitationScene(upcoming.weatherCode);
  const month = Number(
    new Intl.DateTimeFormat("en", {
      month: "numeric",
      timeZone: "Europe/Prague",
    }).format(now),
  );
  return [9, 10, 11].includes(month)
    ? "leaves"
    : [12, 1, 2].includes(month)
      ? "winter"
      : "walk";
}
