import fs from "fs";
import path from "path";
import { getTableName } from "drizzle-orm";

export interface UserItem {
  id: number;
  handle: string;
  displayName: string | null;
  bio: string | null;
  color: string;
  isBot: boolean;
  createdAt: Date;
  lat?: number | null;
  lng?: number | null;
  locationUpdatedAt?: Date | null;
  plan?: string;
  proUntil?: Date | null;
}

export interface PostItem {
  id: number;
  userId: number;
  title: string;
  body: string;
  tag: string;
  upvotes: number;
  createdAt: Date;
}

export interface VoteItem {
  postId: number;
  userId: number;
  createdAt: Date;
}

export interface CommentItem {
  id: number;
  postId: number;
  userId: number;
  body: string;
  createdAt: Date;
}

export interface MatchQueueItem {
  userId: number;
  since: Date;
  pref?: string;
  lat?: number | null;
  lng?: number | null;
  seenAt?: Date;
}

export interface MatchItem {
  id: number;
  userA: number;
  userB: number;
  status: "active" | "saved" | "ended";
  keepA?: boolean;
  keepB?: boolean;
  pinnedAtA?: Date | null;
  pinnedAtB?: Date | null;
  favA?: boolean;
  favB?: boolean;
  createdAt: Date;
  endedAt: Date | null;
}

export interface MessageItem {
  id: number;
  matchId: number;
  senderId: number;
  body: string;
  kind?: string;
  fileId?: string | null;
  mime?: string | null;
  size?: number | null;
  durationSec?: number | null;
  expiresAt?: Date | null;
  createdAt: Date;
}

export interface GameItem {
  id: number;
  matchId: number;
  type: string;
  status: string;
  p0: number;
  p1: number;
  state: string;
  winnerId: number | null;
  result: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface BusinessItem {
  id: number;
  ownerId: number;
  name: string;
  tagline: string;
  category: string;
  keywords: string;
  link: string;
  cta: string;
  scope: string;
  city: string | null;
  lat: number | null;
  lng: number | null;
  radiusKm: number | null;
  enabled: boolean;
  impressions: number;
  clicks: number;
  createdAt: Date;
}

export interface AdItem {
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
  createdAt: Date;
}

export interface DatabaseState {
  users: UserItem[];
  posts: PostItem[];
  votes: VoteItem[];
  comments: CommentItem[];
  matchQueue: MatchQueueItem[];
  matches: MatchItem[];
  messages: MessageItem[];
  ads: AdItem[];
  games: GameItem[];
  businesses: BusinessItem[];
}

const DATA_DIR = path.join(process.cwd(), ".data");
const STORE_PATH = path.join(DATA_DIR, "random_store.json");

function initialData(): DatabaseState {
  const now = Date.now();
  const min = 60 * 1000;
  const hr = 60 * min;

  const users: UserItem[] = [
    {
      id: 1,
      handle: "mara_09",
      displayName: "Mara",
      bio: "night-shift baker. 34. fits 23 people into 24 hours",
      color: "#FF4D12",
      isBot: true,
      createdAt: new Date(now - 48 * hr),
    },
    {
      id: 2,
      handle: "jules.wav",
      displayName: "Jules",
      bio: "sound engineer. recovering insomniac",
      color: "#14574A",
      isBot: true,
      createdAt: new Date(now - 48 * hr),
    },
    {
      id: 3,
      handle: "tessa_k",
      displayName: "Tessa",
      bio: "hikes every weekend. bad at small talk, great at big walks",
      color: "#E8A33D",
      isBot: true,
      createdAt: new Date(now - 48 * hr),
    },
    {
      id: 4,
      handle: "kojo_moves",
      displayName: "Kojo",
      bio: "day trader who lost the plot. now pours lattes",
      color: "#3157D0",
      isBot: true,
      createdAt: new Date(now - 48 * hr),
    },
    {
      id: 5,
      handle: "ivy.bloom",
      displayName: "Ivy",
      bio: "nurse on nights. will listen to anything, twice",
      color: "#8A4FBF",
      isBot: true,
      createdAt: new Date(now - 48 * hr),
    },
    {
      id: 6,
      handle: "sam_the_third",
      displayName: "Sam",
      bio: "runs in the morning, regrets in the afternoon",
      color: "#C43A6B",
      isBot: false,
      createdAt: new Date(now - 36 * hr),
    },
    {
      id: 7,
      handle: "noelle.runs",
      displayName: "Noelle",
      bio: "just quit the job i've had for six years",
      color: "#14574A",
      isBot: false,
      createdAt: new Date(now - 30 * hr),
    },
  ];

  const posts: PostItem[] = [
    {
      id: 1,
      userId: 7,
      title: "sent my resignation after six years. hands still shaking.",
      body: "the letter is out. desk, window seat, six years of tuesdays. what does a person actually do with a free tuesday at 9am? the coffee machine at work will notice i'm gone.",
      tag: "advice",
      upvotes: 18,
      createdAt: new Date(now - 38 * min),
    },
    {
      id: 2,
      userId: 1,
      title: "the 4am delivery truck played opera the whole time it unloaded",
      body: "our driver plays vinyl while the pallets come in. the sourdough and pavarotti arrived together this morning. i have never once started a shift in better shape.",
      tag: "story",
      upvotes: 23,
      createdAt: new Date(now - 2 * hr),
    },
    {
      id: 3,
      userId: 3,
      title: "someone on the trail called my walking pace 'aggressive'",
      body: "14km in under five hours is fast?? i was just walking. i think i finally understand why i prefer trees. they do not have opinions about my cadence.",
      tag: "vent",
      upvotes: 12,
      createdAt: new Date(now - 4 * hr),
    },
    {
      id: 4,
      userId: 2,
      title: "recorded three hours of rain on the balcony and deleted all of it",
      body: "the waveform looked so good. now the room is just a room again. who has ever lost the one copy of something they were sure they would keep forever?",
      tag: "story",
      upvotes: 9,
      createdAt: new Date(now - 6 * hr),
    },
    {
      id: 5,
      userId: 5,
      title: "my mom has been 'resting' six months after her fall",
      body: "she says she's fine. the pharmacy calls me instead of her. i am a nurse and i cannot seem to fix my own mother. how do you love someone who refuses to be helped?",
      tag: "advice",
      upvotes: 21,
      createdAt: new Date(now - 9 * hr),
    },
    {
      id: 6,
      userId: 6,
      title: "ran 5k today. cried at the car park. good tears",
      body: "the dog kept pulling me forward and honestly i stopped calculating pace and just followed. i have no idea what i did right, but i did it.",
      tag: "win",
      upvotes: 16,
      createdAt: new Date(now - 22 * hr),
    },
    {
      id: 7,
      userId: 3,
      title: "should i take the job that pays 40% more and is 500km away?",
      body: "the money is the whole pitch, except the trees here are the whole pitch too. i cannot have both and i keep waking up at 3am to think about it. help.",
      tag: "advice",
      upvotes: 7,
      createdAt: new Date(now - 26 * hr),
    },
    {
      id: 8,
      userId: 4,
      title: "poured my 10,000th latte and nobody's blood pressure spiked",
      body: "the shop's anniversary is next week. the machine and i finally get along. my old self, the one who traded options, is still in here but he mostly just waters the plants now.",
      tag: "win",
      upvotes: 14,
      createdAt: new Date(now - 30 * hr),
    },
  ];

  const comments: CommentItem[] = [
    {
      id: 1,
      postId: 1,
      userId: 5,
      body: "congrats on the letter AND for asking. a free tuesday is for the groceries you don't need and a very long walk. take both.",
      createdAt: new Date(now - 25 * min),
    },
    {
      id: 2,
      postId: 1,
      userId: 4,
      body: "did exactly this. week one is chaos, week two is freedom. your hands will stop before you're done deciding the rest.",
      createdAt: new Date(now - 18 * min),
    },
    {
      id: 3,
      postId: 1,
      userId: 1,
      body: "bake something at 9am tomorrow. that's your first 'what do i do' answer, and it's a good one.",
      createdAt: new Date(now - 9 * min),
    },
    {
      id: 4,
      postId: 2,
      userId: 3,
      body: "pavarotti and sourdough is the only valid shift starter. i would convert to nights.",
      createdAt: new Date(now - 90 * min),
    },
    {
      id: 5,
      postId: 2,
      userId: 2,
      body: "i want to work there for the soundtrack alone.",
      createdAt: new Date(now - 70 * min),
    },
    {
      id: 6,
      postId: 3,
      userId: 1,
      body: "'aggressive' is what walkers say about each other to feel something.",
      createdAt: new Date(now - 3 * hr),
    },
    {
      id: 7,
      postId: 3,
      userId: 6,
      body: "trees don't comment on your pace. correct audience, i'll say that.",
      createdAt: new Date(now - 2 * hr),
    },
    {
      id: 8,
      postId: 4,
      userId: 5,
      body: "oh no. does the cloud trash still have it? (it does not.)",
      createdAt: new Date(now - 5 * hr),
    },
    {
      id: 9,
      postId: 4,
      userId: 4,
      body: "re-record it in your head, slowly, like a ceremony. that's the only backup.",
      createdAt: new Date(now - 4 * hr),
    },
    {
      id: 10,
      postId: 5,
      userId: 7,
      body: "the pharmacy calling you is her way of asking. maybe let them be her voice.",
      createdAt: new Date(now - 8 * hr),
    },
    {
      id: 11,
      postId: 5,
      userId: 2,
      body: "you don't have to fix her. just keep showing up. that's the intervention.",
      createdAt: new Date(now - 7 * hr),
    },
    {
      id: 12,
      postId: 6,
      userId: 3,
      body: "the dog was the coach the whole time. you just followed, and following is the whole sport.",
      createdAt: new Date(now - 20 * hr),
    },
    {
      id: 13,
      postId: 6,
      userId: 1,
      body: "good tears at the car park are the most honest kind. frame the map.",
      createdAt: new Date(now - 19 * hr),
    },
    {
      id: 14,
      postId: 7,
      userId: 4,
      body: "500km of trees — is that a dealbreaker or a feature? asking for a barista.",
      createdAt: new Date(now - 24 * hr),
    },
    {
      id: 15,
      postId: 7,
      userId: 5,
      body: "40% more is real. trees here are real. you can't have both, but the regrets are different sizes. weigh those.",
      createdAt: new Date(now - 23 * hr),
    },
  ];

  const ads: AdItem[] = [
    {
      id: 1,
      name: "Paper Plane Coffee",
      tagline: "hand-roasted on the night shift. 40% off your first bag.",
      cta: "grab a bag",
      link: "https://example.com/ppc",
      theme: "ember",
      cpm: 350,
      impressions: 12480,
      clicks: 214,
      enabled: true,
      createdAt: new Date(now - 5 * 24 * hr),
    },
    {
      id: 2,
      name: "Northlight Records",
      tagline: "indie tapes pressed on real tape. ships worldwide.",
      cta: "browse the catalog",
      link: "https://example.com/northlight",
      theme: "cobalt",
      cpm: 520,
      impressions: 8420,
      clicks: 163,
      enabled: true,
      createdAt: new Date(now - 4 * 24 * hr),
    },
    {
      id: 3,
      name: "Sundown Radio",
      tagline: "the live station that only plays the songs you almost forgot.",
      cta: "tune in free",
      link: "https://example.com/sundown",
      theme: "plum",
      cpm: 280,
      impressions: 6130,
      clicks: 97,
      enabled: true,
      createdAt: new Date(now - 3 * 24 * hr),
    },
    {
      id: 4,
      name: "Fern & Frame",
      tagline: "wall art by hikers who saw things worth framing.",
      cta: "see the new drop",
      link: "https://example.com/fernframe",
      theme: "pine",
      cpm: 410,
      impressions: 3890,
      clicks: 71,
      enabled: true,
      createdAt: new Date(now - 2 * 24 * hr),
    },
    {
      id: 5,
      name: "Kite Travel Co.",
      tagline: "book the trip you've been 'researching' for three years.",
      cta: "plan it in 5 min",
      link: "https://example.com/kite",
      theme: "slate",
      cpm: 640,
      impressions: 1975,
      clicks: 42,
      enabled: true,
      createdAt: new Date(now - 24 * hr),
    },
  ];

  const matches: MatchItem[] = [
    {
      id: 1,
      userA: 6,
      userB: 1,
      status: "ended",
      createdAt: new Date(now - 14 * hr),
      endedAt: new Date(now - 13 * hr),
    },
    {
      id: 2,
      userA: 7,
      userB: 4,
      status: "ended",
      createdAt: new Date(now - 10 * hr),
      endedAt: new Date(now - 9 * hr),
    },
    {
      id: 3,
      userA: 6,
      userB: 5,
      status: "ended",
      createdAt: new Date(now - 5 * hr),
      endedAt: new Date(now - 4 * hr),
    },
  ];

  const messages: MessageItem[] = [
    {
      id: 1,
      matchId: 1,
      senderId: 6,
      body: "hey. my day felt long before noon.",
      createdAt: new Date(now - 14 * hr),
    },
    {
      id: 2,
      matchId: 1,
      senderId: 1,
      body: "flour on my apron, 3am music playing. what made it feel long?",
      createdAt: new Date(now - 14 * hr + 20 * 1000),
    },
    {
      id: 3,
      matchId: 1,
      senderId: 6,
      body: "just overthinking every single conversation from yesterday. does that ever stop?",
      createdAt: new Date(now - 14 * hr + 60 * 1000),
    },
    {
      id: 4,
      matchId: 1,
      senderId: 1,
      body: "not completely, but you learn to knead it like dough and leave it on the counter. nobody remembers your stumble as sharply as you do.",
      createdAt: new Date(now - 14 * hr + 110 * 1000),
    },
  ];

  return {
    users,
    posts,
    votes: [],
    comments,
    matchQueue: [],
    matches,
    messages,
    ads,
    games: [],
    businesses: [],
  };
}

class Store {
  private data: DatabaseState;
  private saveTimeout: NodeJS.Timeout | null = null;

  constructor() {
    this.data = this.load();
  }

  private load(): DatabaseState {
    try {
      if (fs.existsSync(STORE_PATH)) {
        const raw = fs.readFileSync(STORE_PATH, "utf-8");
        const parsed = JSON.parse(raw);
        // Revive date objects
        const reviveDates = (arr: any[]) =>
          arr.map((item) => {
            const out: any = { ...item };
            for (const k of Object.keys(out)) {
              if (
                typeof out[k] === "string" &&
                /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/.test(out[k])
              ) {
                out[k] = new Date(out[k]);
              }
            }
            return out;
          });

        return {
          users: reviveDates(parsed.users || []),
          posts: reviveDates(parsed.posts || []),
          votes: reviveDates(parsed.votes || []),
          comments: reviveDates(parsed.comments || []),
          matchQueue: reviveDates(parsed.matchQueue || []),
          matches: reviveDates(parsed.matches || []),
          messages: reviveDates(parsed.messages || []),
          ads: reviveDates(parsed.ads || []),
          games: reviveDates(parsed.games || []),
          businesses: reviveDates(parsed.businesses || []),
        };
      }
    } catch (e) {
      console.warn("Could not load local db store, initializing fresh seed:", e);
    }
    const fresh = initialData();
    this.persistSync(fresh);
    return fresh;
  }

  private persistSync(data: DatabaseState) {
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      fs.writeFileSync(STORE_PATH, JSON.stringify(data, null, 2), "utf-8");
    } catch (e) {
      console.error("Failed to write to local db store:", e);
    }
  }

  public save() {
    if (this.saveTimeout) clearTimeout(this.saveTimeout);
    this.saveTimeout = setTimeout(() => {
      this.persistSync(this.data);
    }, 100);
  }

  public get users() {
    return this.data.users;
  }
  public get posts() {
    return this.data.posts;
  }
  public get votes() {
    return this.data.votes;
  }
  public get comments() {
    return this.data.comments;
  }
  public get matchQueue() {
    return this.data.matchQueue;
  }
  public get matches() {
    return this.data.matches;
  }
  public get messages() {
    return this.data.messages;
  }
  public get ads() {
    return this.data.ads;
  }
  public get games() {
    return this.data.games;
  }
  public get businesses() {
    return this.data.businesses;
  }
}

// Global singleton store for local execution
const globalForStore = globalThis as typeof globalThis & {
  __randomLocalStore?: Store;
};

export const store = globalForStore.__randomLocalStore ?? new Store();
if (process.env.NODE_ENV !== "production") {
  globalForStore.__randomLocalStore = store;
}

