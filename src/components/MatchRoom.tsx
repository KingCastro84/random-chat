"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { ChatMessage, MatchInfo, UserRow } from "@/types";
import { Dice } from "./Dice";
import { cls } from "@/lib/util";
import { TimeAgo } from "@/components/TimeAgo";
import { MatchPrefs } from "@/components/MatchPrefs";
import { PREFS, formatDistance, type MatchPref } from "@/lib/geo";
import { sound } from "@/lib/sound";
import { AutoTextarea } from "@/components/AutoTextarea";

const SEARCH_LINES = [
  "listening for a signal across the wire…",
  "shuffling the deck of random strangers…",
  "no algorithm in here. just serendipity.",
  "someone, somewhere pressed the button too…",
  "checking the quiet ends of the wire…",
];

const ICEBREAKERS = [
  "Can I ask you for honest advice about something?",
  "How did today actually go for you?",
  "What is a decision you have been avoiding?",
  "What's one thing you couldn't tell anyone today?",
];

type Phase = "idle" | "searching" | "room";

export function MatchRoom({ user }: { user: UserRow }) {
  const [phase, setPhase] = useState<Phase>("idle");
  const [match, setMatch] = useState<MatchInfo | null>(null);
  const [msgs, setMsgs] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [lineIdx, setLineIdx] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [pref, setPref] = useState<MatchPref>("anyone");
  const [hasLocation, setHasLocation] = useState(user.lat != null && user.lng != null);
  const boxRef = useRef<HTMLDivElement>(null);
  const prevMsgCountRef = useRef(0);

  const enterRoom = useCallback((m: MatchInfo) => {
    sound.matchFound();
    setMatch(m);
    setMsgs([]);
    prevMsgCountRef.current = 0;
    setPhase("room");
    setError(null);
  }, []);

  /* resume an active match after a refresh */
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`/api/match?userId=${user.id}`);
        const d = await res.json();
        if (!cancelled && d.status === "matched") enterRoom(d.match);
      } catch {
        /* offline */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [user.id, enterRoom]);

  /* poll while searching */
  useEffect(() => {
    if (phase !== "searching") return;
    const iv = setInterval(async () => {
      try {
        const res = await fetch(`/api/match?userId=${user.id}`);
        const d = await res.json();
        if (d.status === "matched") enterRoom(d.match);
      } catch {
        /* keep polling */
      }
    }, 1400);
    return () => clearInterval(iv);
  }, [phase, user.id, enterRoom]);

  /* poll messages in the room */
  useEffect(() => {
    if (phase !== "room" || !match) return;
    const iv = setInterval(async () => {
      setNow(Date.now());
      try {
        const res = await fetch(`/api/match/${match.id}/messages?me=${user.id}`);
        const d = await res.json();
        if (Array.isArray(d.messages)) {
          if (d.messages.length > prevMsgCountRef.current) {
            const latest = d.messages[d.messages.length - 1];
            if (latest && latest.senderId !== user.id) {
              sound.messagePing();
            }
            prevMsgCountRef.current = d.messages.length;
          }
          setMsgs(d.messages);
        }
      } catch {
        /* keep going */
      }
    }, 1800);
    setNow(Date.now());
    return () => clearInterval(iv);
  }, [phase, match, user.id]);

  /* rotating search lines */
  useEffect(() => {
    if (phase !== "searching") return;
    const iv = setInterval(() => setLineIdx((i) => (i + 1) % SEARCH_LINES.length), 2100);
    return () => clearInterval(iv);
  }, [phase]);

  /* autoscroll */
  useEffect(() => {
    const el = boxRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [msgs.length, phase]);

  async function start() {
    sound.diceRoll();
    setPhase("searching");
    setError(null);
    setMatch(null);
    setMsgs([]);
    setLineIdx(0);
    try {
      const res = await fetch("/api/match", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: user.id, pref }),
      });
      const d = await res.json();
      if (d.status === "matched") enterRoom(d.match);
      else if (!res.ok) {
        setError(d.error ?? "the line is jammed — try again.");
        setPhase("idle");
      }
    } catch {
      setError("the line is down. try again.");
      setPhase("idle");
    }
  }

  async function send() {
    const body = input.trim();
    if (!body || !match) return;
    sound.click();
    setInput("");
    const tempId = -Date.now();
    setMsgs((m) => [
      ...m,
      { id: tempId, senderId: user.id, body, createdAt: new Date() },
    ]);
    prevMsgCountRef.current += 1;
    try {
      const res = await fetch(`/api/match/${match.id}/send`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: user.id, body }),
      });
      const d = await res.json();
      if (res.ok && d.message) {
        setMsgs((m) => [...m.filter((x) => x.id !== tempId), d.message]);
      }
    } catch {
      /* server reconciles on next poll */
    }
  }

  async function endMatch() {
    sound.click();
    if (match) {
      await fetch(`/api/match/${match.id}/end`, { method: "POST" }).catch(() => {});
    }
    setMatch(null);
    setMsgs([]);
    setPhase("idle");
  }

  const last = msgs[msgs.length - 1];
  const typing =
    phase === "room" &&
    match?.partner.isBot === true &&
    !!last &&
    last.senderId === user.id &&
    now - new Date(last.createdAt).getTime() < 7000;

  return (
    <div className="mx-auto max-w-3xl px-5 pb-20 pt-10">
      <p className="flex items-center gap-2 font-ui text-[11px] font-bold uppercase tracking-[0.24em] text-ink-soft">
        <Dice size={16} spin={false} className="text-signal" />
        the random shuffle
      </p>
      <h1 className="mt-3 font-display text-4xl font-extrabold leading-[0.95] md:text-6xl">
        one button.
        <br />
        one <span className="text-signal">stranger.</span>
      </h1>

      <AnimatePresence mode="wait">
        {phase === "idle" && (
          <motion.div
            key="idle"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="mt-8 border-2 border-ink bg-cream p-8 text-center shadow-hard"
          >
            <motion.div
              animate={{ rotate: [0, 14, -10, 6, 0] }}
              transition={{ duration: 4, repeat: Infinity, repeatDelay: 2.4, ease: "easeInOut" }}
              className="mx-auto w-fit text-ink"
            >
              <Dice size={84} spin={false} />
            </motion.div>
            <h2 className="mt-5 font-display text-2xl font-extrabold">
              connect with an anonymous stranger.
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-ink-soft">
              Say your day, seek unvarnished advice, or listen to someone else&apos;s story.
              No profiles, no algorithm, no saved history. When you end it, the conversation dissolves.
            </p>
            {error && (
              <p className="mx-auto mt-4 w-fit border-2 border-signal bg-signal/10 px-3 py-1.5 font-ui text-xs font-bold uppercase tracking-wide text-signal">
                {error}
              </p>
            )}
            <MatchPrefs
              pref={pref}
              onPref={setPref}
              hasLocation={hasLocation}
              onLocationChange={setHasLocation}
            />
            <button
              onClick={start}
              disabled={pref !== "anyone" && !hasLocation}
              className="mt-6 border-2 border-ink bg-signal px-10 py-4 font-ui text-sm font-bold uppercase tracking-[0.18em] text-cream shadow-hard transition-all duration-150 hover:-translate-x-0.5 hover:-translate-y-0.5 active:translate-x-0 active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:translate-x-0 disabled:hover:translate-y-0"
            >
              find me a stranger
            </button>
            <p className="mt-4 font-ui text-[10px] uppercase tracking-[0.18em] text-ink-faint">
              Instant match · Unfiltered conversations · Real humans &amp; residents
            </p>
          </motion.div>
        )}

        {phase === "searching" && (
          <motion.div
            key="searching"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.35 }}
            className="mt-8 border-2 border-ink bg-ink p-10 text-center text-cream shadow-hard"
          >
            <div className="flex items-center justify-center gap-3">
              {[0, 1, 2].map((i) => (
                <motion.span
                  key={i}
                  animate={{ y: [0, -14, 0], rotate: [0, i * 40, 0] }}
                  transition={{
                    duration: 1.1,
                    repeat: Infinity,
                    delay: i * 0.18,
                    ease: "easeInOut",
                  }}
                  className={i === 1 ? "text-signal" : "text-cream"}
                >
                  <Dice size={i === 1 ? 44 : 30} spin={false} />
                </motion.span>
              ))}
            </div>
            <div className="mx-auto mt-6 h-5 w-fit overflow-hidden">
              <AnimatePresence mode="wait">
                <motion.p
                  key={lineIdx}
                  initial={{ y: 14, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: -14, opacity: 0 }}
                  transition={{ duration: 0.3 }}
                  className="font-ui text-xs uppercase tracking-[0.2em] text-cream/80"
                >
                  {SEARCH_LINES[lineIdx]}
                </motion.p>
              </AnimatePresence>
            </div>
            {pref !== "anyone" && (
              <p className="mt-3 font-ui text-[10px] uppercase tracking-[0.18em] text-cream/50">
                looking for someone {PREFS[pref].label} · {PREFS[pref].blurb}
              </p>
            )}
            <button
              onClick={() => {
                sound.click();
                setPhase("idle");
                fetch(`/api/match?userId=${user.id}`, { method: "DELETE" }).catch(() => {});
              }}
              className="mt-8 border-2 border-cream/40 px-5 py-2 font-ui text-[11px] font-bold uppercase tracking-[0.16em] text-cream/70 transition-colors hover:border-cream hover:text-cream"
            >
              let go
            </button>
          </motion.div>
        )}

        {phase === "room" && match && (
          <motion.div
            key="room"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          >
            {/* partner card */}
            <div className="mt-8 flex items-center gap-4 border-2 border-ink bg-cream p-4 shadow-hard">
              <motion.span
                initial={{ scale: 0.6, rotate: -12 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ type: "spring", stiffness: 200, damping: 14 }}
                className="grid h-14 w-14 place-items-center border-2 border-ink font-display text-2xl font-extrabold text-cream shadow-hard-sm"
                style={{ backgroundColor: match.partner.color }}
              >
                {(match.partner.displayName?.[0] || match.partner.handle[0]).toUpperCase()}
              </motion.span>
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-2 font-display text-lg font-extrabold leading-none">
                  @{match.partner.handle}
                  <span className="relative flex h-2 w-2">
                    <span className="absolute h-full w-full animate-ping-dot rounded-full bg-verd" />
                    <span className="relative h-2 w-2 rounded-full bg-verd" />
                  </span>
                </p>
                <p className="mt-1 truncate text-xs text-ink-soft">
                  {match.partner.bio || "a stranger. like you."}
                </p>
                {!match.partner.isBot && (
                  <p className="mt-1 font-ui text-[10px] font-bold uppercase tracking-[0.14em] text-verd">
                    {formatDistance(match.partner.distanceKm)}
                  </p>
                )}
              </div>
              <div className="hidden text-right sm:block">
                <p className="font-ui text-[10px] uppercase tracking-[0.16em] text-ink-faint">
                  connected
                </p>
                <p className="font-display text-sm font-bold">
                  <TimeAgo date={match.createdAt} />
                </p>
              </div>
              <button
                onClick={endMatch}
                className="border-2 border-ink px-3 py-1.5 font-ui text-[11px] font-bold uppercase tracking-[0.12em] transition-colors hover:bg-signal hover:text-cream"
              >
                end match
              </button>
            </div>

            {match.fallback && (
              <p className="mt-4 border-2 border-signal bg-signal/10 px-3 py-2 font-ui text-xs font-bold text-signal">
                nobody {PREFS[pref].label} is online right now, so a resident picked up
                instead. shuffle again in a bit to try for a real neighbour.
              </p>
            )}

            {/* chat */}
            <div className="mt-4 border-2 border-ink bg-cream shadow-hard">
              <div
                ref={boxRef}
                className="h-[380px] space-y-3 overflow-y-auto p-4"
              >
                <p className="text-center font-ui text-[10px] uppercase tracking-[0.2em] text-ink-faint">
                  — the line is live. say your day or ask for advice —
                </p>
                {msgs.map((m) => {
                  const mine = m.senderId === user.id;
                  return (
                    <motion.div
                      key={m.id}
                      initial={{ opacity: 0, y: 10, scale: 0.97 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      transition={{ duration: 0.25 }}
                      className={cls(
                        "min-w-0 max-w-[80%] border-2 border-ink px-3.5 py-2.5",
                        mine ? "ml-auto bg-ink text-cream shadow-hard-sm" : "bg-paper shadow-hard-sm",
                      )}
                    >
                      <p className="whitespace-pre-wrap break-words text-[14px] leading-relaxed">
                        {m.body}
                      </p>
                      <p
                        className={cls(
                          "mt-1 font-ui text-[9px] uppercase tracking-[0.14em] opacity-50",
                          mine && "text-right",
                        )}
                      >
                        {mine ? "you" : `@${match.partner.handle}`} · <TimeAgo date={m.createdAt} />
                      </p>
                    </motion.div>
                  );
                })}
                <AnimatePresence>
                  {typing && (
                    <motion.div
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      className="flex w-fit items-center gap-1.5 border-2 border-ink bg-paper px-3.5 py-2.5 shadow-hard-sm"
                    >
                      {[0, 1, 2].map((i) => (
                        <motion.span
                          key={i}
                          animate={{ y: [0, -4, 0] }}
                          transition={{
                            duration: 0.8,
                            repeat: Infinity,
                            delay: i * 0.15,
                          }}
                          className="h-1.5 w-1.5 rounded-full bg-ink-soft"
                        />
                      ))}
                      <span className="ml-1 font-ui text-[10px] uppercase tracking-wide text-ink-faint">
                        typing a reply
                      </span>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Icebreaker prompts */}
              <div className="flex flex-wrap items-center gap-1 border-t border-ink/15 bg-paper/50 px-3 py-1.5">
                <span className="font-ui text-[9px] uppercase tracking-[0.16em] text-ink-faint">
                  quick spark:
                </span>
                {ICEBREAKERS.map((txt, i) => (
                  <button
                    key={i}
                    onClick={() => {
                      sound.click();
                      setInput(txt);
                    }}
                    className="rounded border border-ink/20 bg-cream px-2 py-0.5 font-ui text-[10px] text-ink-soft transition-colors hover:border-ink hover:text-ink"
                  >
                    {txt}
                  </button>
                ))}
              </div>

              <div className="flex gap-2 border-t-2 border-ink p-3">
                <AutoTextarea
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    // Enter sends, Shift+Enter adds a new line
                    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                      e.preventDefault();
                      send();
                    }
                  }}
                  placeholder="say it like nobody's watching. a stranger is. (shift+enter for a new line)"
                  className="min-w-0 flex-1 resize-none border-2 border-ink/30 bg-paper px-3 py-2.5 text-sm outline-none transition-colors focus:border-ink"
                />
                <button
                  onClick={send}
                  disabled={!input.trim()}
                  className="border-2 border-ink bg-signal px-5 font-ui text-xs font-bold uppercase tracking-[0.14em] text-cream transition-all duration-150 hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:bg-ink/15 disabled:text-ink-faint"
                >
                  send
                </button>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
              <p className="font-ui text-[10px] uppercase tracking-[0.16em] text-ink-faint">
                when you end it, it&apos;s gone. both sides.
              </p>
              <button
                onClick={start}
                className="border-2 border-ink bg-ink px-4 py-2 font-ui text-[11px] font-bold uppercase tracking-[0.14em] text-cream shadow-hard-sm transition-transform hover:-translate-y-0.5"
              >
                shuffle again ↻
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
