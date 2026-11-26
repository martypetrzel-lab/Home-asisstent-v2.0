import test from "node:test";
import assert from "node:assert/strict";
import { weatherScene, precipitationScene } from "../src/lib/weather-effects";
import { emptySnapshot } from "../src/services/snapshot";
import { parseTabletPreferences } from "../src/lib/tablet";
test("weather scenes distinguish snow, freezing rain and thunderstorms using WMO codes", () => {
  for (const code of [71, 73, 75, 77, 85, 86])
    assert.equal(precipitationScene(code), "snow");
  for (const code of [51, 56, 57, 61, 66, 67, 80, 95, 99])
    assert.equal(precipitationScene(code), "rain");
  for (const code of [0, 1, 3, 45, 48, 70, undefined])
    assert.equal(precipitationScene(code), "none");
});
test("weather animation ignores stale data and distant forecasts; season follows Prague", () => {
  const now = Date.parse("2026-11-26T10:00:00Z");
  const w = {
    ...emptySnapshot().weather,
    weatherCode: 0,
    fetchedAt: new Date(now).toISOString(),
    observedAt: new Date(now).toISOString(),
  };
  assert.equal(weatherScene(w, [], now), "leaves");
  assert.equal(weatherScene({ ...w, weatherCode: 75 }, [], now), "snow");
  assert.equal(weatherScene({ ...w, weatherCode: 67 }, [], now), "rain");
  assert.equal(weatherScene({ ...w, stale: true }, [], now), "none");
  assert.equal(weatherScene(w, [], now + 31 * 60000), "none");
  assert.equal(weatherScene({ ...w, observedAt: undefined }, [], now), "none");
  const hour = {
    timestamp: new Date(now + 1800000).toISOString(),
    temperature: -1,
    rain: 70,
    condition: "rain" as const,
    weatherCode: 71,
  };
  assert.equal(weatherScene(w, [hour], now), "snow");
  assert.equal(weatherScene(w, [{ ...hour, rain: 30 }], now), "leaves");
  assert.equal(
    weatherScene(
      w,
      [{ ...hour, timestamp: new Date(now + 7200000).toISOString() }],
      now,
    ),
    "leaves",
  );
  for (const [stamp, scene] of [
    ["2026-11-30T23:30:00Z", "winter"],
    ["2026-07-01T10:00:00Z", "none"],
  ]) {
    const time = Date.parse(stamp);
    assert.equal(
      weatherScene({ ...w, observedAt: stamp, fetchedAt: stamp }, [], time),
      scene,
    );
  }
  assert.equal(parseTabletPreferences({}).weatherEffects, true);
  assert.equal(
    parseTabletPreferences({ weatherEffects: false }).weatherEffects,
    false,
  );
});
