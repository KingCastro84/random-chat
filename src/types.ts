export type UserRow = {
  id: number;
  handle: string;
  displayName: string | null;
  bio: string | null;
  color: string;
  isBot: boolean;
  createdAt: Date;
  /** the viewer's own approximate location (null = not shared) */
  lat?: number | null;
  lng?: number | null;
  plan?: string | null;
  proUntil?: Date | string | null;
};

export type PostComment = {
  id: number;
  handle: string;
  color: string;
  body: string;
  createdAt: Date;
};

export type FeedPost = {
  id: number;
  title: string;
  body: string;
  tag: string;
  upvotes: number;
  createdAt: Date;
  handle: string;
  color: string;
  displayName: string | null;
  myVoted: boolean;
  comments: PostComment[];
};

export type AdRow = {
  id: number;
  name: string;
  tagline: string;
  cta: string;
  link: string;
  theme: string;
  cpm: number;
  impressions: number;
  clicks: number;
  enabled: boolean;
};

export type MatchPartner = {
  id: number;
  handle: string;
  displayName: string | null;
  bio: string | null;
  color: string;
  isBot: boolean;
  /** rounded/bucketed distance in km; null if either side hides their location */
  distanceKm: number | null;
};

export type MatchInfo = {
  id: number;
  partner: MatchPartner;
  createdAt: Date;
  /** true when no human fit the chosen distance and a resident picked up instead */
  fallback?: boolean;
};

export type ChatMessage = {
  id: number;
  senderId: number;
  body: string;
  createdAt: Date | string;
  kind?: "text" | "image" | "voice";
  /** private URL of the attachment (only the two people in the chat can open it) */
  fileUrl?: string | null;
  mime?: string | null;
  durationSec?: number | null;
  /** when set, the message deletes itself at this moment */
  expiresAt?: Date | string | null;
};

export type GameView = {
  id: number;
  type: "tictactoe" | "chess" | "ludo" | "tag" | "crazy8";
  status: "invited" | "active" | "finished";
  mySeat: 0 | 1;
  /** true if I sent the invitation */
  iInvited: boolean;
  /** whose action is next (null when over) */
  turnSeat: 0 | 1 | null;
  /** the engine's state, already redacted for me (no peeking at their cards) */
  state: any;
  /** set once finished: winnerSeat null = draw */
  result: { winnerSeat: 0 | 1 | null; reason: string } | null;
};

export type ThreadSummary = {
  id: number;
  partnerHandle: string;
  partnerColor: string;
  preview: string;
  lastAt: string;
  pinnedAt: string | null;
  favorite: boolean;
};

export type SearchHit = {
  id: number;
  matchId: number;
  partnerHandle: string;
  partnerColor: string;
  snippet: string;
  createdAt: string;
  mine: boolean;
};

export type BusinessRow = {
  id: number;
  name: string;
  tagline: string;
  category: string;
  keywords: string;
  link: string;
  cta: string;
  scope: string;
  city: string | null;
  radiusKm: number | null;
  enabled: boolean;
  impressions: number;
  clicks: number;
};
