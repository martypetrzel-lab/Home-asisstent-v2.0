import { temperatureHistory } from "@/lib/weather-history";
import { validLocation } from "@/lib/weather-history-source";
import { jsonResponse, dashboardAccess } from "@/lib/server-auth";
export const runtime = "nodejs";
export async function GET(request: Request) {
  if (!dashboardAccess(request)) return jsonResponse({error:"Nejprve se přihlaste."},401);
  let location: string, hours: number;
  try {
    location = validLocation(request);
    const range = new URL(request.url).searchParams.get("range") || "24h";
    const ranges: Record<string, number> = {
      "1h": 1,
      "24h": 24,
      "7d": 168,
      "30d": 720,
    };
    if (!Object.hasOwn(ranges, range)) throw Error();
    hours = ranges[range];
  } catch {
    return jsonResponse({ error: "Neplatné místo nebo období." }, 400);
  }
  try {
    return jsonResponse(await temperatureHistory(location, hours));
  } catch {
    return jsonResponse(
      { error: "Historie teploty právě není dostupná." },
      503,
    );
  }
}
