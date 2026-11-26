"use client";
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { Volume2, VolumeX } from "lucide-react";
import { useHome, usePreferences } from "@/hooks/use-home";
import { useExperience } from "@/components/home-experience";
import {
  claimMorning,
  morningDay,
  morningStorageKey,
  morningText,
} from "@/lib/morning-announcement";

const Morning = createContext({
  test: () => {},
  stop: () => {},
  speaking: false,
  message: "",
});
function subscribeVoices(callback: () => void) {
  if (!("speechSynthesis" in window)) return () => {};
  window.speechSynthesis.addEventListener("voiceschanged", callback);
  return () =>
    window.speechSynthesis.removeEventListener("voiceschanged", callback);
}
function voiceSnapshot() {
  if (!("speechSynthesis" in window)) return "unsupported";
  return window.speechSynthesis
    .getVoices()
    .map((voice) => voice.lang)
    .join("|");
}
function speechError(code: string) {
  return code === "not-allowed"
    ? "Prohlížeč nepovolil hlas. Klepněte na zkušební přehrání přímo v tomto tabletu."
    : code === "canceled" || code === "interrupted"
      ? "Přehrávání bylo zastaveno."
      : "Hlas se nepodařilo přehrát. Zkontrolujte český hlas, hlasitost a připojení zařízení.";
}
export function MorningAnnouncementProvider({
  children,
}: {
  children: ReactNode;
}) {
  const { preferences, update, ready } = usePreferences();
  const { data } = useHome(),
    { timer } = useExperience();
  const [message, setMessage] = useState(""),
    [speaking, setSpeaking] = useState(false);
  const latest = useRef({
    weather: data.weather,
    alarm: timer.mode === "done",
  });
  const enabled = useRef(preferences.morningAnnouncement);
  const utterance = useRef<SpeechSynthesisUtterance | null>(null);
  const finish = useRef<(() => void) | null>(null);
  const inFlight = useRef(false);
  useEffect(() => {
    latest.current = { weather: data.weather, alarm: timer.mode === "done" };
  }, [data.weather, timer.mode]);
  useEffect(() => {
    enabled.current = preferences.morningAnnouncement;
  }, [preferences.morningAnnouncement]);
  function stop() {
    if (utterance.current) {
      window.speechSynthesis.cancel();
      finish.current?.();
    }
  }
  function play(text: string, onStart?: () => void): Promise<void> {
    return new Promise((resolve, reject) => {
      if (
        !("speechSynthesis" in window) ||
        !("SpeechSynthesisUtterance" in window)
      )
        return reject(
          new Error("Tento prohlížeč nepodporuje hlasové hlášení."),
        );
      const synthesis = window.speechSynthesis;
      const voices = synthesis
        .getVoices()
        .filter((voice) => /^cs(?:-|_|$)/i.test(voice.lang));
      const voice = voices.find((voice) => voice.localService) || voices[0];
      if (!voice)
        return reject(
          new Error(
            "Český hlas není dostupný. V nastavení převodu textu na řeč v tabletu nainstalujte češtinu a potom zkuste přehrání znovu.",
          ),
        );
      const speech = new SpeechSynthesisUtterance(text);
      utterance.current = speech;
      speech.voice = voice;
      speech.lang = "cs-CZ";
      speech.rate = 0.95;
      speech.volume = 1;
      let finished = false;
      const timeout = setTimeout(() => {
        synthesis.cancel();
        done(
          new Error("Hlášení se nepodařilo dokončit. Vyzkoušejte hlas znovu."),
        );
      }, 60000);
      const done = (error?: Error) => {
        if (finished) return;
        finished = true;
        clearTimeout(timeout);
        speech.onstart = null;
        speech.onend = null;
        speech.onerror = null;
        utterance.current = null;
        finish.current = null;
        setSpeaking(false);
        if (error) reject(error);
        else resolve();
      };
      finish.current = () => done(new Error("Přehrávání bylo zastaveno."));
      speech.onstart = () => {
        setSpeaking(true);
        onStart?.();
      };
      speech.onend = () => done();
      speech.onerror = (event) => done(new Error(speechError(event.error)));
      try {
        synthesis.speak(speech);
      } catch {
        done(new Error("Prohlížeč nepovolil hlasové přehrání."));
      }
    });
  }
  // The scheduler is independent of the live-data polling cadence. It never
  // makes up a missed announcement after 05:30 Prague time.
  useEffect(() => {
    if (!ready || !preferences.morningAnnouncement) return;
    let disposed = false;
    async function attempt() {
      const day = morningDay(new Date());
      if (
        !day ||
        disposed ||
        !enabled.current ||
        document.hidden ||
        latest.current.alarm ||
        inFlight.current ||
        !("speechSynthesis" in window) ||
        window.speechSynthesis.speaking
      )
        return;
      inFlight.current = true;
      async function announce() {
        if (
          disposed ||
          !enabled.current ||
          document.hidden ||
          morningDay(new Date()) !== day
        )
          return;
        const owner = crypto.randomUUID();
        if (!claimMorning(localStorage, day!, owner)) return;
        // Web Locks serializes tabs; the read-back also covers older engines.
        await new Promise((resolve) => setTimeout(resolve, 150));
        if (
          localStorage.getItem(morningStorageKey) !== `${day}|${owner}` ||
          disposed ||
          !enabled.current ||
          document.hidden ||
          morningDay(new Date()) !== day
        )
          return;
        setMessage("Připravuji ranní hlášení…");
        await play(morningText(new Date(), latest.current.weather), () =>
          setMessage("Přehrávám ranní hlášení v 5:30."),
        );
        setMessage("Ranní hlášení bylo přehráno.");
      }
      try {
        if (navigator.locks)
          await navigator.locks.request(
            "home-morning-announcement",
            { ifAvailable: true },
            async (lock) => {
              if (lock) await announce();
            },
          );
        else await announce();
      } catch (error) {
        if (!disposed)
          setMessage(
            error instanceof Error
              ? error.message
              : "Ranní hlášení se nepodařilo spustit.",
          );
      } finally {
        inFlight.current = false;
      }
    }
    const tick = () => {
      void attempt();
    };
    tick();
    const interval = setInterval(tick, 5000);
    document.addEventListener("visibilitychange", tick);
    return () => {
      disposed = true;
      clearInterval(interval);
      document.removeEventListener("visibilitychange", tick);
    };
    // Refs keep the weather fresh without resetting the five-second timer.
  }, [ready, preferences.morningAnnouncement]);
  useEffect(
    () => () => {
      if (utterance.current) {
        window.speechSynthesis.cancel();
        finish.current?.();
      }
    },
    [],
  );
  function test() {
    if (utterance.current || inFlight.current) return;
    setMessage("Připravuji zkušební hlášení…");
    void play(
      `Ukázka ranního hlášení. ${morningText(new Date(), latest.current.weather)}`,
      () => {
        enabled.current = true;
        update({ morningAnnouncement: true });
        setMessage(
          "Přehrávám ukázku. Denní hlášení v 5:30 je zapnuté na tomto zařízení.",
        );
      },
    )
      .then(() =>
        setMessage(
          "Ukázka byla přehrána. Hlášení je nastavené na každý den v 5:30.",
        ),
      )
      .catch((error) =>
        setMessage(
          error instanceof Error ? error.message : "Zkušební přehrání selhalo.",
        ),
      );
  }
  return (
    <Morning.Provider value={{ test, stop, speaking, message }}>
      {children}
    </Morning.Provider>
  );
}
export function MorningAnnouncementSettings() {
  const { preferences, update } = usePreferences();
  const { test, stop, speaking, message } = useContext(Morning);
  const voices = useSyncExternalStore(subscribeVoices, voiceSnapshot, () => "");
  const hasCzech = voices.split("|").some((lang) => /^cs(?:-|_|$)/i.test(lang));
  return (
    <div className="morning-announcement-settings">
      <p className="note">
        Každé ráno v 5:30 podle českého času zazní čas, dnešní svátek a venkovní
        počasí z Open-Meteo. Počítač může zůstat vypnutý.
      </p>
      <p>
        <strong>
          {preferences.morningAnnouncement
            ? "Zapnuto na tomto zařízení · každý den 5:30"
            : "Na tomto zařízení zatím vypnuto"}
        </strong>
      </p>
      <div className="weather-preview-controls">
        <button
          className="button button-primary"
          disabled={speaking || voices === "unsupported"}
          onClick={test}
        >
          <Volume2 size={18} />
          {preferences.morningAnnouncement
            ? "Přehrát zkušební hlášení"
            : "Zapnout a vyzkoušet hlášení"}
        </button>
        {speaking && (
          <button className="button button-outline" onClick={stop}>
            <VolumeX size={18} /> Zastavit hlas
          </button>
        )}
        {preferences.morningAnnouncement && (
          <button
            className="button button-ghost"
            onClick={() => {
              update({ morningAnnouncement: false });
              stop();
            }}
          >
            Vypnout ranní hlášení
          </button>
        )}
      </div>
      <p className="note">
        {voices === "unsupported"
          ? "Tento prohlížeč hlasové hlášení nepodporuje."
          : hasCzech
            ? "Český hlas je v zařízení dostupný."
            : "Čekám na český hlas. Pokud se nenačte, nainstalujte češtinu v nastavení převodu textu na řeč v tabletu."}
      </p>
      <p className="note">
        Zapněte přímo na tabletu a ověřte hlasitost. V 5:30 musí být tablet
        vzhůru s webem v popředí. Uspaný či vypnutý tablet web neprobudí. Po
        restartu prohlížeče může být potřeba znovu klepnout na zkušební
        přehrání. Zmeškané hlášení se později nepřehrává.
      </p>
      {message && (
        <p className="note" role="status">
          {message}
        </p>
      )}
    </div>
  );
}
