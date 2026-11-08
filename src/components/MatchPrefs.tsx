"use client";

import { useState } from "react";
import { CITIES, PREFS, formatDistance, type MatchPref } from "@/lib/geo";
import { cls } from "@/lib/util";
import { sound } from "@/lib/sound";

type Props = {
  pref: MatchPref;
  onPref: (p: MatchPref) => void;
  hasLocation: boolean;
  onLocationChange: (has: boolean) => void;
};

/** "Who do you want to meet?" + location on/off. */
export function MatchPrefs({ pref, onPref, hasLocation, onLocationChange }: Props) {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  async function save(body: Record<string, unknown>): Promise<boolean> {
    try {
      const res = await fetch("/api/users/location", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      return res.ok;
    } catch {
      return false;
    }
  }

  function useMyLocation() {
    sound.click();
    setMsg(null);
    if (!("geolocation" in navigator)) {
      setMsg("this browser can't share location — pick a city instead.");
      return;
    }
    setBusy(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const ok = await save({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setBusy(false);
        if (ok) onLocationChange(true);
        else setMsg("couldn't save your location — try again.");
      },
      (err) => {
        setBusy(false);
        setMsg(
          err.code === err.PERMISSION_DENIED
            ? "location is blocked for this site. allow it in your browser, or pick a city."
            : "couldn't read your location — pick a city instead.",
        );
      },
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 10 * 60_000 },
    );
  }

  async function pickCity(name: string) {
    const city = CITIES.find((c) => c.name === name);
    if (!city) return;
    sound.click();
    setMsg(null);
    setBusy(true);
    const ok = await save({ lat: city.lat, lng: city.lng });
    setBusy(false);
    if (ok) onLocationChange(true);
    else setMsg("couldn't save your location — try again.");
  }

  async function removeLocation() {
    sound.click();
    setBusy(true);
    await save({ clear: true });
    setBusy(false);
    onLocationChange(false);
    if (pref !== "anyone") onPref("anyone");
  }

  const needsLocation = pref !== "anyone" && !hasLocation;

  return (
    <div className="mx-auto mt-6 max-w-md border-2 border-ink/25 bg-paper p-4 text-left">
      <p className="font-ui text-[10px] font-bold uppercase tracking-[0.2em] text-ink-soft">
        who do you want to meet?
      </p>

      <div className="mt-2 grid grid-cols-3 gap-2" role="group" aria-label="who to meet">
        {(["near", "anyone", "far"] as MatchPref[]).map((k) => (
          <button
            key={k}
            type="button"
            aria-pressed={pref === k}
            onClick={() => {
              sound.click();
              onPref(k);
            }}
            className={cls(
              "border-2 px-2 py-2 font-ui text-[11px] font-bold uppercase tracking-[0.1em] transition-all duration-150",
              pref === k
                ? "border-ink bg-ink text-cream shadow-hard-sm"
                : "border-ink/30 text-ink-soft hover:border-ink hover:text-ink",
            )}
          >
            {PREFS[k].label}
            <span className="mt-0.5 block text-[9px] font-normal normal-case tracking-normal opacity-70">
              {PREFS[k].blurb}
            </span>
          </button>
        ))}
      </div>

      <div className="mt-3 border-t border-dotted border-ink/25 pt-3">
        {hasLocation ? (
          <p className="flex flex-wrap items-center gap-x-2 text-xs text-ink-soft">
            <span className="font-ui font-bold uppercase tracking-[0.12em] text-verd">
              location on
            </span>
            <span className="text-ink-faint">
              strangers only ever see a rough distance ({formatDistance(45)}).
            </span>
            <button
              type="button"
              onClick={removeLocation}
              disabled={busy}
              className="font-ui text-[10px] font-bold uppercase tracking-[0.12em] text-signal underline underline-offset-2 disabled:opacity-40"
            >
              remove
            </button>
          </p>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={useMyLocation}
              disabled={busy}
              className="border-2 border-ink bg-cream px-3 py-1.5 font-ui text-[11px] font-bold uppercase tracking-[0.12em] transition-colors hover:bg-ink hover:text-cream disabled:opacity-40"
            >
              {busy ? "locating…" : "use my location"}
            </button>
            <span className="font-ui text-[10px] uppercase tracking-[0.14em] text-ink-faint">or</span>
            <select
              defaultValue=""
              disabled={busy}
              onChange={(e) => pickCity(e.target.value)}
              aria-label="pick a city"
              className="border-2 border-ink/30 bg-cream px-2 py-1.5 text-xs text-ink-soft outline-none focus:border-ink disabled:opacity-40"
            >
              <option value="" disabled>
                pick a city…
              </option>
              {CITIES.map((c) => (
                <option key={c.name} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        )}

        {msg && (
          <p className="mt-2 font-ui text-[11px] font-bold text-signal">{msg}</p>
        )}
        {needsLocation && (
          <p className="mt-2 font-ui text-[11px] text-signal">
            turn on location (or pick a city) to match by distance.
          </p>
        )}
      </div>
    </div>
  );
}
