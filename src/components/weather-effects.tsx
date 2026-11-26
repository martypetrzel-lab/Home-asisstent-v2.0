"use client";
import {
  useEffect,
  useState,
  useSyncExternalStore,
  type CSSProperties,
} from "react";
import { usePathname } from "next/navigation";
import { useHome, usePreferences } from "@/hooks/use-home";
import { useExperience } from "@/components/home-experience";
import { useClock } from "@/hooks/use-display";
import { weatherScene, type WeatherScene } from "@/lib/weather-effects";

const previewEvent = "home-weather-preview";
export function previewWeather(scene: WeatherScene) {
  window.dispatchEvent(new CustomEvent(previewEvent, { detail: scene }));
}
function subscribeMotion(callback: () => void) {
  const media = window.matchMedia("(prefers-reduced-motion: reduce)");
  media.addEventListener("change", callback);
  document.addEventListener("visibilitychange", callback);
  return () => {
    media.removeEventListener("change", callback);
    document.removeEventListener("visibilitychange", callback);
  };
}
const motionBlocked = () =>
  document.hidden ||
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;
function Leaf() {
  return (
    <svg viewBox="0 0 24 24">
      <path d="M20 2C8 1 1 8 5 16c4 9 14 4 15-14Z" fill="currentColor" />
      <path
        d="M3 23 16 7M8 17l1-7m3 3 6-1"
        fill="none"
        stroke="#5d3c21"
        strokeWidth="1.3"
      />
    </svg>
  );
}
function Caretaker({ scene }: { scene: WeatherScene }) {
  const shovel = scene === "snow" || scene === "winter";
  return (
    <svg className="weather-caretaker" viewBox="0 -24 130 139" fill="none">
      <ellipse cx="58" cy="109" rx="42" ry="3" fill="#000" opacity=".2" />
      <g className="caretaker-leg leg-back">
        <path
          d="m48 75 3 16-8 13"
          stroke="#273a49"
          strokeWidth="10"
          strokeLinecap="round"
        />
        <path
          d="M39 104h14"
          stroke="#17252c"
          strokeWidth="8"
          strokeLinecap="round"
        />
      </g>
      <g className="caretaker-leg leg-front">
        <path
          d="m57 75-1 16 13 12"
          stroke="#364b59"
          strokeWidth="10"
          strokeLinecap="round"
        />
        <path
          d="M64 105h15"
          stroke="#17252c"
          strokeWidth="8"
          strokeLinecap="round"
        />
      </g>
      <g className="caretaker-body">
        {scene === "leaves" && (
          <rect
            x="30"
            y="46"
            width="17"
            height="27"
            rx="5"
            fill="#53716a"
            stroke="#273f3e"
            strokeWidth="2"
          />
        )}
        <path
          d="M44 42c-8 4-9 18-7 34 10 5 21 5 29-1l-3-27-11-6Z"
          fill={scene === "rain" ? "#e4bd55" : "#d68b43"}
        />
        <path d="M40 64h23M48 46v29" stroke="#f3d188" strokeWidth="3" />
        <path d="m46 44 8 7 8-7" fill="#435760" />
        <path d="M47 33v10l8 3 5-9" fill="#e5b18a" />
        <path d="M43 20c0-13 22-12 23 0v13c-1 11-20 10-21 0Z" fill="#edc19b" />
        <path d="m65 25 7 5-7 3" fill="#edc19b" />
        <path
          d="M44 28v-8h3v10m12 4h7"
          stroke="#795c48"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <circle cx="61" cy="24" r="1.7" fill="#34424a" />
        <path
          d="M39 18c0-20 32-20 32 0"
          fill={scene === "rain" ? "#c89e41" : "#e4b959"}
        />
        <path
          d="M38 18h36"
          stroke="#f3d188"
          strokeWidth="5"
          strokeLinecap="round"
        />
        <g className={shovel ? "caretaker-shovel" : "caretaker-tool"}>
          <path
            d="m59 51 9 14 15 1"
            stroke={scene === "rain" ? "#e4bd55" : "#d68b43"}
            strokeWidth="9"
            strokeLinecap="round"
          />
          <circle cx="83" cy="66" r="4.5" fill="#edc19b" />
          {shovel ? (
            <>
              <path d="m78 56 30 44" stroke="#b7c5c8" strokeWidth="3.5" />
              <path d="m74 50 8-5 7 9-8 5Z" stroke="#d4dfe1" strokeWidth="3" />
              <path
                d="m97 96 20-9 10 17c-6 10-17 13-24 7Z"
                fill="#a5bac2"
                stroke="#d5e3e7"
                strokeWidth="2"
              />
            </>
          ) : scene === "leaves" ? (
            <>
              <path d="M42 62q21 21 42 7" stroke="#3d4b49" strokeWidth="7" />
              <path d="m78 62 25 10-3 9-27-12Z" fill="#628c7b" />
              <path
                d="m100 75 17 8"
                stroke="#394d4b"
                strokeWidth="7"
                strokeLinecap="round"
              />
              <path
                className="caretaker-gust"
                d="m117 79 12-2m-9 8 10 2"
                stroke="#e7c98a"
                strokeWidth="1.5"
              />
            </>
          ) : (
            <>
              <path d="M84 67V10" stroke="#c2b7b2" strokeWidth="2.5" />
              <path
                d="M47 13c9-37 65-35 74 0-7-7-13-7-19 0-10-8-24-8-33 0-7-7-15-7-22 0Z"
                fill="#819fa9"
                stroke="#acc5ca"
                strokeWidth="1.5"
              />
              <path d="M84 12V-10" stroke="#acc5ca" strokeWidth="1.5" />
            </>
          )}
        </g>
      </g>
      {scene === "snow" && (
        <path
          className="caretaker-snow-pile"
          d="M111 109q1-13 8-7 5-18 10 5v5h-18Z"
          fill="#e3eef2"
        />
      )}
    </svg>
  );
}
const labels: Record<WeatherScene, string> = {
  snow: "Sněžení",
  rain: "Déšť",
  leaves: "Podzimní listí",
  winter: "Zimní úklid",
  none: "Vypnuto",
};
export function WeatherEffects() {
  const { preferences } = usePreferences(),
    { data, mode } = useHome();
  const { quiet } = useExperience();
  const path = usePathname(),
    now = useClock(30000);
  const blocked = useSyncExternalStore(
    subscribeMotion,
    motionBlocked,
    () => true,
  );
  const [preview, setPreview] = useState<{
    scene: WeatherScene;
    until: number;
  } | null>(null);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const listener = (event: Event) => {
      const scene = (event as CustomEvent).detail as WeatherScene;
      if (!["snow", "rain", "leaves", "winter", "none"].includes(scene)) return;
      clearTimeout(timer);
      setPreview(
        scene === "none" ? null : { scene, until: Date.now() + 20000 },
      );
      timer = setTimeout(() => setPreview(null), 20000);
    };
    window.addEventListener(previewEvent, listener);
    return () => {
      clearTimeout(timer);
      window.removeEventListener(previewEvent, listener);
    };
  }, []);
  const showingPreview =
    preview && preview.until > now.getTime() && path === "/nastaveni";
  const scene = showingPreview
    ? preview.scene
    : path === "/" && mode === "live"
      ? weatherScene(data.weather, data.hourly, now.getTime())
      : "none";
  if (
    blocked ||
    quiet ||
    preferences.reducedMotion ||
    !preferences.weatherEffects ||
    scene === "none"
  )
    return null;
  const count =
    scene === "snow" ? 32 : scene === "rain" ? 34 : scene === "leaves" ? 14 : 0;
  return (
    <>
      <div
        className={`weather-effects scene-${scene}`}
        aria-hidden="true"
        key={scene}
      >
        <div className="weather-particles">
          {Array.from({ length: count }, (_, index) => (
            <span
              key={index}
              className="weather-particle"
              style={
                {
                  "--x": `${(index * 37 + 11) % 103}%`,
                  "--size": `${scene === "leaves" ? 13 + (index % 9) : 3 + (index % 5)}px`,
                  "--duration": `${scene === "rain" ? 1.1 + (index % 5) * 0.17 : 9 + (index % 9)}s`,
                  "--delay": `${-index * 1.73}s`,
                  "--drift": `${scene === "leaves" ? 140 + (index % 4) * 50 : 18 + (index % 5) * 12}px`,
                  "--turn": `${index * 47}deg`,
                } as CSSProperties
              }
            >
              {scene === "leaves" ? <Leaf /> : scene === "snow" ? "❄" : null}
            </span>
          ))}
        </div>
        <div className="caretaker-track">
          <div className="caretaker-traveler">
            <div className="caretaker-facing">
              <Caretaker scene={scene} />
            </div>
          </div>
        </div>
      </div>
      {showingPreview && (
        <div className="weather-preview-notice" role="status">
          Ukázka: {labels[scene]} · 20 s{" "}
          <button
            onClick={() => setPreview(null)}
            aria-label="Ukončit ukázku počasí"
          >
            ×
          </button>
        </div>
      )}
    </>
  );
}
