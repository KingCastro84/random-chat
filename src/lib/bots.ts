import type { UserRow } from "@/types";

/**
 * The "residents" — always-on strangers.
 * Handles must match the seeded users in the database.
 */
export const BOT_HANDLES = [
  "mara_09",
  "jules.wav",
  "tessa_k",
  "kojo_moves",
  "ivy.bloom",
] as const;

type Line = [string, string?];

const OPENERS: Record<string, Line[]> = {
  mara_09: [
    ["hi. i just finished a 12-hour shift and my hands still smell like butter", "tell me one true thing about your day"],
    ["okay, a stranger. i like this better than the quiet", "what's the loudest part of your day so far?"],
  ],
  "jules.wav": [
    ["hey. my studio is silent tonight so my brain is very loud", "what are you listening to in your head right now?"],
    ["you made it. i needed a voice that wasn't mine in here", "give me the short version of today"],
  ],
  tessa_k: [
    ["hi hi. i hiked 14km today and now i owe people conversation", "what did you survive today?"],
    ["a stranger at random. honestly, fair", "where are you — in the city or somewhere quieter?"],
  ],
  kojo_moves: [
    ["yo. i'm making lattes and pretending i still have a 401k", "what's on your mind, stranger?"],
    ["hey. best strangers i've ever met are the ones who show up at midnight", "what's the weirdest thing that happened to you this week?"],
  ],
  "ivy.bloom": [
    ["hi. night shift just ended and the world is very quiet", "you can say the real thing. i'm listening"],
    ["another human, wonderful. the ward has too many stories and not enough voices", "what's weighing on you today?"],
  ],
};

const GREETINGS: Line[] = [
  ["oh, hi. i was just staring at my ceiling, so good timing", "okay — what's the one thing you'd tell a friend about today?"],
  ["hey hey. you're a stranger and i already trust you a little. that's the whole point here", "give me the unedited version of your day"],
  ["hi. no context needed, that's the deal", "so what happened? the good, the bad, or the boring-but-true"],
];

const ADVICE: Line[] = [
  ["okay, advice time. here's mine: you don't have to decide it tonight. decide what you'll do before you sleep, and do that first", "what's the version of this that you're hoping for?"],
  ["i'd do the thing that keeps the door open. not the one that slams anything shut", "which option would you regret more if you did nothing at all?"],
  ["brutal but useful: write down the two outcomes and which one you can live with. the answer's usually in which regret feels smaller", "and who's the one person who'd tell you the truth if you asked?"],
  ["stranger's take: you keep saying 'should'. find the sentence where it becomes 'want'. the answer lives in that word", "so — what would you do if nobody could find out either way?"],
  ["i've been wrong about these things before and survived it. the move that works: smallest reversible step. not the grand one", "what's the smallest step?"],
];

const SAD: Line[] = [
  ["oh. i'm sorry it's one of those days. stay a sec, no rush", "what part of it was the heaviest?"],
  ["that sounds heavy. you don't have to perform being okay with me, you're a stranger", "have you eaten anything today that wasn't for fuel? even a banana counts"],
  ["i hear you. some days just land wrong and that's valid", "what's one thing that made today 1% less bad?"],
];

const WORK: Line[] = [
  ["work is where half our days go to die. what specifically broke today?", "does it feel like the job, or the people in the job?"],
  ["a boss did something, i can tell. i don't even need the details to say: you're not overreacting", "have you said any of this to another human at work? even once?"],
];

const FOOD: Line[] = [
  ["food talk is the correct talk", "defend your last meal. go"],
  ["i respect a day that has a food moment. what's next on the menu?"],
];

const LOVE: Line[] = [
  ["oh, the heart stuff. the hardest file format in the world", "do you miss them, or do you miss being wanted?"],
  ["stranger's perspective, zero stake: you can be right and still hurt, and both at once", "when did it start feeling like a lot?"],
];

const MONEY: Line[] = [
  ["the money talk. okay. first — what's actually fixed and what's actually scary?", "i promise it's more of the second than you think"],
  ["stranger solidarity: nobody's numbers are a catastrophe from the outside, even when they feel like one inside", "what's the one number you're avoiding looking at?"],
];

const QUESTION_BACK: Line[] = [
  ["good question. flipping it: what would you tell me if i said the same thing to you?"],
  ["i don't know, honestly. but here's my question back — what does the part of you that's tired want?"],
  ["honestly? i'd flip it: which version of this makes the next week easier, not the next hour?"],
];

const DEFAULTS: Line[] = [
  ["hmm, wait for it — i think what you're actually saying is you needed a witness. there. witnessed", "what happens next in the story?"],
  ["i'm keeping that. tell me more — the part before that happened, if you want", "what did you tell yourself it would be like?"],
  ["okay that's a full day. i mean that — most people get three strangers to say 'a day' and stop", "if tonight was a chapter, what's it called so far?"],
  ["i don't give relationship advice but i give random-stranger validation: that's fair to feel", "what's one small thing you're actually looking forward to?"],
  ["noted, filed, understood. you said it out loud to a stranger and the internet kept your secret", "so — what's the plan for the rest of the day, if any?"],
  ["i'd say that to myself if i was you. which is high praise from a random stranger, trust me", "what's the one thing that would make this week okay?"],
];

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

const has = (t: string, ...words: string[]) => words.some((w) => t.includes(w));

export function botOpeners(handle: string): Line[] {
  return OPENERS[handle] ?? GREETINGS;
}

export function botReply(handle: string, text: string): Line {
  const t = ` ${text.toLowerCase()} `;
  const isQuestion = text.trim().endsWith("?");

  let bank: Line[] | null = null;
  if (
    has(t, "advice", "what should i", "should i", "help me", "what do you think i", "options")
  )
    bank = ADVICE;
  else if (has(t, "sad", "down", "tired", "exhaust", "stress", "cry", "anxious", "overwhelm", "depress", "heavy"))
    bank = SAD;
  else if (has(t, "work", "job", "boss", "office", "meeting", "fired", "laid off", "shift", "deadline"))
    bank = WORK;
  else if (has(t, "food", "coffee", "dinner", "lunch", "ate", "hungry", "pizza", "bake"))
    bank = FOOD;
  else if (has(t, "love", "ex ", "boyfriend", "girlfriend", "breakup", "dating", "partner", "crush", "relationship"))
    bank = LOVE;
  else if (has(t, "money", "rent", "broke", "paycheck", "debt", "bills"))
    bank = MONEY;
  else if (isQuestion) bank = QUESTION_BACK;
  else bank = DEFAULTS;

  return pick(bank);
}

/** pick a resident to match with */
export function randomBot(users: UserRow[]): UserRow {
  const bots = users.filter((u) => BOT_HANDLES.includes(u.handle as (typeof BOT_HANDLES)[number]));
  if (bots.length === 0) return users[Math.floor(Math.random() * users.length)];
  return pick(bots);
}
