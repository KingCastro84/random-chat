export type UserRow = {
  id: number;
  handle: string;
  displayName: string | null;
  bio: string | null;
  color: string;
  isBot: boolean;
  createdAt: Date;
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
};

export type MatchInfo = {
  id: number;
  partner: MatchPartner;
  createdAt: Date;
};

export type ChatMessage = {
  id: number;
  senderId: number;
  body: string;
  createdAt: Date;
};
