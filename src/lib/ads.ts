export const AD_THEMES: Record<
  string,
  { name: string; bg: string; ink: string; chip: string }
> = {
  ember: {
    name: "Ember",
    bg: "bg-signal text-cream",
    ink: "text-signal",
    chip: "bg-cream text-ink",
  },
  pine: {
    name: "Pine",
    bg: "bg-verd text-cream",
    ink: "text-verd",
    chip: "bg-cream text-ink",
  },
  cobalt: {
    name: "Cobalt",
    bg: "bg-[#2b4bc8] text-cream",
    ink: "text-[#2b4bc8]",
    chip: "bg-cream text-ink",
  },
  plum: {
    name: "Plum",
    bg: "bg-[#7c3fa8] text-cream",
    ink: "text-[#7c3fa8]",
    chip: "bg-cream text-ink",
  },
  slate: {
    name: "Ink",
    bg: "bg-ink text-cream",
    ink: "text-ink",
    chip: "bg-cream text-ink",
  },
};

export function themeOf(key: string) {
  return AD_THEMES[key] ?? AD_THEMES.ember;
}

export function moneyFromCents(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}

/** estimated revenue in dollars from a cpm (cents) and impressions */
export function estRevenue(cpmCents: number, impressions: number): number {
  return (cpmCents / 100) * (impressions / 1000);
}

export function moneyFromDollars(d: number): string {
  return d.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export const AD_PLACEMENTS = [
  {
    id: "leaderboard",
    label: "Masthead leaderboard",
    where: "top of the feed",
    share: 0.28,
  },
  {
    id: "feed",
    label: "In-feed card",
    where: "every 4th post, styled like a post",
    share: 0.34,
  },
  {
    id: "rail",
    label: "Sidebar box",
    where: "sticky, 300×250, while readers scroll",
    share: 0.2,
  },
  {
    id: "interstitial",
    label: "Match interstitial",
    where: "between a stranger and the chat",
    share: 0.18,
  },
] as const;
