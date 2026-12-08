"use client";
import { useQuery } from "@tanstack/react-query";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { usePreferences, useTemperature } from "@/hooks/use-home";
import type { HistoryRange } from "@/types";
export function WeatherTemperatureHistory({ range }: { range: HistoryRange }) {
  const { preferences } = usePreferences(),
    temp = useTemperature();
  const query = useQuery({
    queryKey: ["weather-temperature-history", preferences.location, range],
    queryFn: async ({ signal }) => {
      const r = await fetch(
        `/api/weather/history?location=${encodeURIComponent(preferences.location)}&range=${range}`,
        { signal, cache: "no-store" },
      );
      const body = await r.json();
      if (!r.ok) throw Error(body.error);
      return body as {
        points: { timestamp: string; temperature: number | null }[];
        stale: boolean;
      };
    },
    refetchInterval: 600000,
  });
  const values = (query.data?.points || []).map((p) => ({
    ...p,
    time: Date.parse(p.timestamp),
    display:
      p.temperature == null
        ? null
        : preferences.unit === "fahrenheit"
          ? p.temperature * 1.8 + 32
          : p.temperature,
  }));
  return (
    <>
      <div
        className="chart"
        role="img"
        aria-label="Historie venkovní modelové teploty Open-Meteo"
      >
        {query.isPending ? (
          <p role="status">Načítání Open-Meteo…</p>
        ) : query.isError ? (
          <p role="alert" className="error-text">
            {query.error.message}
          </p>
        ) : !values.length ? (
          <p>Historie teploty zatím není dostupná.</p>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={values}>
              <CartesianGrid stroke="var(--border)" vertical={false} />
              <XAxis
                dataKey="time"
                type="number"
                domain={["dataMin", "dataMax"]}
                stroke="var(--muted)"
                tickFormatter={(v) =>
                  new Date(v).toLocaleString("cs-CZ", {
                    day: "numeric",
                    month: "numeric",
                    hour: "2-digit",
                    timeZone: "Europe/Prague",
                  })
                }
                minTickGap={45}
              />
              <YAxis
                stroke="var(--muted)"
                domain={["auto", "auto"]}
                unit={preferences.unit === "fahrenheit" ? "°F" : "°C"}
              />
              <Tooltip
                labelFormatter={(v) =>
                  new Date(Number(v)).toLocaleString("cs-CZ", {
                    timeZone: "Europe/Prague",
                  })
                }
                formatter={(_value, _name, item) => [
                  temp(item.payload.temperature),
                  "Venku · Open-Meteo",
                ]}
                contentStyle={{
                  background: "var(--surface)",
                  borderColor: "var(--border)",
                }}
              />
              <Line
                dataKey="display"
                stroke="var(--teal)"
                strokeWidth={2}
                dot={values.length < 3}
                connectNulls={false}
                isAnimationActive={false}
              />
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>
      <p className="note">
        {preferences.location} · hodinová modelová teplota Open-Meteo, nikoliv
        domácí senzor.{" "}
        {query.data?.stale ? "Zobrazuje se uložená historie." : ""}
      </p>
    </>
  );
}
