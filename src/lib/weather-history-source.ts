export async function weatherJson(url: URL) {
  const r = await fetch(url, {
    signal: AbortSignal.timeout(10000),
    cache: "no-store",
    redirect: "error",
  });
  if (!r.ok) throw Error("Open-Meteo není dostupné.");
  return r.json();
}
export async function resolveLocation(location: string) {
  if (location.toLocaleLowerCase("cs-CZ") === "nehvizdy")
    return { latitude: 50.13056, longitude: 14.72993, name: "Nehvizdy" };
  const url = new URL("https://geocoding-api.open-meteo.com/v1/search");
  url.search = new URLSearchParams({
    name: location,
    count: "1",
    language: "cs",
    format: "json",
  }).toString();
  const raw = await weatherJson(url),
    p = raw.results?.[0];
  if (
    !p ||
    typeof p.latitude !== "number" ||
    typeof p.longitude !== "number" ||
    Math.abs(p.latitude) > 90 ||
    Math.abs(p.longitude) > 180
  )
    throw Error("Místo nebylo nalezeno.");
  return {
    latitude: p.latitude as number,
    longitude: p.longitude as number,
    name: String(p.name),
  };
}
export function validLocation(request: Request) {
  const location =
    new URL(request.url).searchParams.get("location")?.trim() || "Nehvizdy";
  if (
    location.length > 80 ||
    !/[\p{L}]/u.test(location) ||
    !/^[\p{L}\p{N} .,'()\-]+$/u.test(location)
  )
    throw Error("Neplatné místo.");
  return location;
}
