import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { object } from "./object";
import { resolveLocation, weatherJson } from "./weather-history-source";
export type TemperaturePoint = {
  timestamp: string;
  temperature: number | null;
};
export function parseTemperatureHistory(
  raw: unknown,
  now = Date.now(),
): TemperaturePoint[] {
  const data = object(object(raw).hourly);
  if (!Array.isArray(data.time) || !Array.isArray(data.temperature_2m))
    throw Error("Chybí historie.");
  const temperatures = data.temperature_2m;
  return data.time.flatMap((stamp: unknown, index: number) => {
    const t = temperatures[index];
    if (
      typeof stamp !== "number" ||
      !Number.isFinite(stamp) ||
      stamp * 1000 > now ||
      stamp * 1000 < now - 31 * 86400000
    )
      return [];
    return [
      {
        timestamp: new Date(stamp * 1000).toISOString(),
        temperature:
          typeof t === "number" && Number.isFinite(t) && t >= -90 && t <= 65
            ? t
            : null,
      },
    ];
  });
}
export class WeatherHistoryStore {
  private db: DatabaseSync;
  constructor(path: string) {
    if (path !== ":memory:") mkdirSync(dirname(path), { recursive: true });
    this.db = new DatabaseSync(path);
    this.db.exec(
      "PRAGMA journal_mode=WAL; PRAGMA busy_timeout=3000; CREATE TABLE IF NOT EXISTS weather_history(location TEXT NOT NULL,stamp TEXT NOT NULL,temperature REAL,PRIMARY KEY(location,stamp)); CREATE TABLE IF NOT EXISTS weather_refresh(location TEXT PRIMARY KEY,stamp INTEGER NOT NULL);",
    );
  }
  close() {
    this.db.close();
  }
  check() {
    this.db.prepare("SELECT 1").get();
  }
  last(location: string) {
    return Number(
      this.db
        .prepare("SELECT stamp FROM weather_refresh WHERE location=?")
        .get(location)?.stamp || 0,
    );
  }
  save(location: string, points: TemperaturePoint[], now = Date.now()) {
    this.db.exec("BEGIN IMMEDIATE");
    try {
      const insert = this.db.prepare(
        "INSERT INTO weather_history VALUES(?,?,?) ON CONFLICT(location,stamp) DO UPDATE SET temperature=excluded.temperature",
      );
      for (const p of points) insert.run(location, p.timestamp, p.temperature);
      this.db
        .prepare(
          "INSERT INTO weather_refresh VALUES(?,?) ON CONFLICT(location) DO UPDATE SET stamp=excluded.stamp",
        )
        .run(location, now);
      this.db
        .prepare("DELETE FROM weather_history WHERE stamp<?")
        .run(new Date(now - 31 * 86400000).toISOString());
      this.db.exec("COMMIT");
    } catch (e) {
      this.db.exec("ROLLBACK");
      throw e;
    }
  }
  list(location: string, since: number, now = Date.now()) {
    return this.db
      .prepare(
        "SELECT stamp AS timestamp,temperature FROM weather_history WHERE location=? AND stamp>=? AND stamp<=? ORDER BY stamp",
      )
      .all(
        location,
        new Date(since).toISOString(),
        new Date(now).toISOString(),
      ) as TemperaturePoint[];
  }
}
let singleton: WeatherHistoryStore | undefined;
export const weatherHistoryStore = () =>
  (singleton ??= new WeatherHistoryStore(
    resolve(process.env.CLOUD_DATA_DIR || ".data", "weather.sqlite"),
  ));
const pending = new Map<string, Promise<void>>(),
  retryAt = new Map<string, number>();
export async function temperatureHistory(
  location: string,
  hours: number,
  now = Date.now(),
) {
  const key = location.toLocaleLowerCase("cs-CZ"),
    store = weatherHistoryStore();
  let failed = false;
  if (now - store.last(key) > 600000 && (retryAt.get(key) || 0) <= now) {
    if (!pending.has(key)) {
      if (pending.size >= 8) throw Error("Historie je zaneprázdněná.");
      pending.set(
        key,
        (async () => {
          try {
            const p = await resolveLocation(location),
              url = new URL("https://api.open-meteo.com/v1/forecast");
            url.search = new URLSearchParams({
              latitude: String(p.latitude),
              longitude: String(p.longitude),
              hourly: "temperature_2m",
              past_days: "30",
              forecast_days: "1",
              timeformat: "unixtime",
              timezone: "Europe/Prague",
            }).toString();
            const points = parseTemperatureHistory(await weatherJson(url), now);
            if (!points.length) throw Error("Prázdná historie.");
            store.save(key, points, now);
          } catch (e) {
            retryAt.set(key, now + 60000);
            throw e;
          } finally {
            pending.delete(key);
          }
        })(),
      );
    }
    try {
      await pending.get(key);
    } catch {
      failed = true;
    }
  }
  const points = store.list(key, now - hours * 3600000, now);
  if (!points.length && failed) throw Error("Historie není dostupná.");
  return {
    points,
    location,
    source: "Open-Meteo",
    stale: failed || now - store.last(key) > 600000,
    fetchedAt: store.last(key) ? new Date(store.last(key)).toISOString() : null,
  };
}
