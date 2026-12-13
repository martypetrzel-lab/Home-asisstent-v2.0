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
import { WhiteShepherd } from "@/components/white-shepherd";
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
const labels: Record<WeatherScene, string> = {
  snow: "Sněžení",
  rain: "Déšť",
  leaves: "Podzimní listí",
  winter: "Zimní čmuchání",
  walk: "Procházka s míčkem",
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
      if (!["snow", "rain", "leaves", "winter", "walk", "none"].includes(scene))
        return;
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
        <div className="dog-track">
          <div className="dog-traveler">
            <div className="dog-facing">
              <WhiteShepherd scene={scene} />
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
