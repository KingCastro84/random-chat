const ITEMS = [
  "no faces required",
  "1 stranger at a time",
  "be kind — it's someone's whole day",
  "matches dissolve when you do",
  "100% human, 0% algorithm",
  "a new face every shuffle",
  "say your day out loud",
  "strangers have heard it all, they stay",
];

export function Ticker() {
  return (
    <div className="overflow-hidden border-y-2 border-ink bg-ink text-cream">
      <div className="flex w-max animate-marquee whitespace-nowrap py-2">
        {[0, 1].map((half) => (
          <span key={half} className="flex items-center" aria-hidden={half === 1}>
            {ITEMS.map((it, i) => (
              <span
                key={i}
                className="flex items-center gap-3 px-4 font-ui text-[11px] uppercase tracking-[0.2em]"
              >
                <span className="text-signal">✳</span>
                {it}
              </span>
            ))}
          </span>
        ))}
      </div>
    </div>
  );
}
