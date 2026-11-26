import test from "node:test";
import assert from "node:assert/strict";
import {
  morningDay,
  morningText,
  claimMorning,
  morningStorageKey,
} from "../src/lib/morning-announcement";
import { emptySnapshot } from "../src/services/snapshot";
import { parseTabletPreferences } from "../src/lib/tablet";

test("morning schedule follows Prague summer/winter time and never catches up after 05:30", () => {
  for (const stamp of [
    "2026-11-26T04:30:00Z",
    "2026-11-26T04:30:59Z",
    "2026-07-01T03:30:00Z",
    "2026-03-29T03:30:00Z",
    "2026-10-25T04:30:00Z",
  ])
    assert.ok(morningDay(new Date(stamp)), stamp);
  for (const stamp of [
    "2026-11-26T04:29:59Z",
    "2026-11-26T04:31:00Z",
    "2026-11-26T05:30:00Z",
    "2026-07-01T04:30:00Z",
    "2026-11-26T12:00:00Z",
  ])
    assert.equal(morningDay(new Date(stamp)), null, stamp);
});
test("spoken bulletin uses today's nameday and fresh outdoor weather without inventing missing data", () => {
  const date = new Date("2026-11-26T04:30:00Z");
  const weather = {
    ...emptySnapshot().weather,
    temperature: -1.5,
    description: "Sněžení",
    fetchedAt: date.toISOString(),
    observedAt: date.toISOString(),
    stale: false,
  };
  const text = morningText(date, weather);
  assert.match(text, /pět hodin a třicet minut/);
  assert.match(text, /svátek Artur/);
  assert.match(text, /mínus 1,5 stupně Celsia/);
  assert.match(text, /Sněžení/);
  for (const invalid of [
    { ...weather, stale: true },
    { ...weather, temperature: null },
    { ...weather, temperature: NaN },
    { ...weather, observedAt: undefined },
    { ...weather, fetchedAt: "invalid" },
    { ...weather, fetchedAt: "2026-11-26T02:00:00Z" },
  ]) {
    const value = morningText(date, invalid);
    assert.match(value, /počasí teď není dostupné/);
    assert.doesNotMatch(value, /Sněžení|mínus/);
  }
  assert.match(
    morningText(date, { ...weather, temperature: 1 }),
    /1 stupeň Celsia/,
  );
  assert.match(
    morningText(date, { ...weather, temperature: 5 }),
    /5 stupňů Celsia/,
  );
});
test("daily claim survives reloads and tabs; preview is independent and enabling is per device", () => {
  const values = new Map<string, string>();
  const storage = {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => {
      values.set(key, value);
    },
  };
  assert.equal(claimMorning(storage, "2026-11-26", "tab-a"), true);
  assert.equal(claimMorning(storage, "2026-11-26", "tab-b"), false);
  assert.equal(claimMorning(storage, "2026-11-26", "reloaded"), false);
  assert.equal(values.get(morningStorageKey), "2026-11-26|tab-a");
  assert.equal(claimMorning(storage, "2026-11-27", "tab-b"), true);
  assert.equal(parseTabletPreferences({}).morningAnnouncement, false);
  assert.equal(
    parseTabletPreferences({ morningAnnouncement: true }).morningAnnouncement,
    true,
  );
  assert.equal(
    parseTabletPreferences({ morningAnnouncement: "true" }).morningAnnouncement,
    false,
  );
});
