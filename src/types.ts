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
  createdAt: Date;
};
