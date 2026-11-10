import { distanceKm, type Coords } from "./geo";

/**
 * "You wrote about a problem a local business can solve" — matching engine.
 *
 * Deliberately simple and explainable (no model, nothing stored): each category
 * has signal words/phrases; a business adds its own keywords. A suggestion needs
 * real evidence (score >= MIN_SCORE) and always tells the user WHY it appeared.
 */
export const CATEGORIES: Array<{ id: string; label: string; signals: string[] }> = [
  { id: "mechanic", label: "Car & mechanic", signals: ["car broke down", "broke down", "breakdown", "flat tire", "flat tyre", "puncture", "engine", "brakes", "brake", "dead battery", "battery died", "towing", "tow truck", "mechanic", "oil change", "car trouble", "check engine", "transmission", "clutch", "radiator", "overheating", "motorbike", "motorcycle", "tyre", "tire", "car"] },
  { id: "phone-repair", label: "Phone & laptop repair", signals: ["cracked screen", "screen cracked", "phone broke", "phone is broken", "broken phone", "phone repair", "battery draining", "laptop", "won't turn on", "wont turn on", "water damage", "dropped my phone", "charging port", "slow computer", "blue screen", "hacked", "phone", "computer"] },
  { id: "therapy", label: "Therapy & counselling", signals: ["panic attack", "anxiety", "anxious", "depressed", "depression", "therapy", "therapist", "counselling", "counseling", "burnout", "burned out", "overwhelmed", "lonely", "grief", "grieving", "trauma", "mental health", "can't cope", "cant cope", "stressed", "stress"] },
  { id: "sleep", label: "Sleep & mattresses", signals: ["can't sleep", "cant sleep", "insomnia", "sleepless", "mattress", "back pain", "neck pain", "wake up tired", "pillow", "bed", "sleep"] },
  { id: "legal", label: "Legal help", signals: ["lawyer", "attorney", "lawsuit", "sue", "evicted", "eviction", "landlord", "custody", "divorce", "contract", "fired unfairly", "wrongful", "legal", "court", "immigration", "inheritance", "visa"] },
  { id: "finance", label: "Money & finance", signals: ["debt", "loan", "owe", "budget", "savings", "mortgage", "taxes", "tax", "investing", "credit score", "can't pay", "cant pay", "bills", "insurance", "bankrupt", "i'm broke", "im broke", "flat broke", "so broke", "rent"] },
  { id: "health", label: "Health & clinics", signals: ["toothache", "dentist", "doctor", "injury", "injured", "fever", "cough", "headache", "rash", "clinic", "hospital", "prescription", "checkup", "pregnant", "allergy", "infection", "sick", "pain"] },
  { id: "fitness", label: "Fitness & wellness", signals: ["weight loss", "lose weight", "out of shape", "personal trainer", "gym", "workout", "fitness", "yoga", "diet", "nutrition", "unfit"] },
  { id: "food", label: "Food & catering", signals: ["meal prep", "catering", "birthday cake", "dinner party", "takeout", "order food", "baking", "cake", "hungry", "cooking"] },
  { id: "moving", label: "Moving & relocation", signals: ["moving house", "moving out", "relocating", "relocate", "movers", "new apartment", "new place", "packing", "storage"] },
  { id: "cleaning", label: "Cleaning & laundry", signals: ["cockroaches", "declutter", "clutter", "laundry", "cleaning", "cleaner", "mold", "mould", "pests", "messy", "dirty"] },
  { id: "home-repair", label: "Home repair", signals: ["power outage", "locked out", "internet down", "broken fridge", "water heater", "plumbing", "plumber", "electrician", "carpenter", "painting", "wiring", "leak", "roof", "fridge", "wifi", "lock"] },
  { id: "education", label: "Tutoring & courses", signals: ["failing class", "thesis", "tutor", "exam", "exams", "homework", "assignment", "essay", "lesson", "course", "certificate", "studying", "study"] },
  { id: "career", label: "Career & CV help", signals: ["job interview", "career change", "job hunt", "job search", "laid off", "salary negotiation", "unemployed", "linkedin", "resume", "cv", "promotion", "quit my job", "new job"] },
  { id: "pets", label: "Pets & vets", signals: ["dog walker", "my dog", "my cat", "puppy", "kitten", "grooming", "fleas", "vet", "pet"] },
  { id: "events", label: "Events & weddings", signals: ["wedding", "party planning", "birthday party", "baby shower", "graduation", "engagement", "anniversary", "photographer", "venue", "decor", "event"] },
  { id: "beauty", label: "Beauty & grooming", signals: ["haircut", "barber", "salon", "makeup", "braids", "facial", "nails", "acne", "skin", "hair"] },
  { id: "travel", label: "Travel & visas", signals: ["vacation", "passport", "tourist", "safari", "flight", "holiday", "booking", "hotel", "travel", "trip", "visa"] },
  { id: "tech", label: "Web, apps & design", signals: ["landing page", "online store", "social media", "marketing", "ecommerce", "branding", "startup", "website", "logo", "seo", "freelance"] },
  { id: "transport", label: "Delivery & transport", signals: ["courier", "delivery", "shipping", "parcel", "package", "luggage", "taxi", "ride", "lift"] },
];

export const categoryLabel = (id: string) => CATEGORIES.find((c) => c.id === id)?.label ?? id;

export type BizLite = {
  id: number;
  name: string;
  tagline: string;
  category: string;
  keywords: string;
  link: string;
  cta: string;
  scope: string; // online | local
  lat?: number | null;
  lng?: number | null;
  radiusKm?: number | null;
  city?: string | null;
  impressions: number;
};

export type Suggestion = {
  id: number;
  name: string;
  tagline: string;
  cta: string;
  link: string;
  category: string;
  scope: string;
  city: string | null;
  /** short, human reason shown to the user, e.g. you mentioned “brakes” */
  reason: string;
};

export const MIN_SCORE = 3;
const INTENT = /\b(need|needs|looking for|anyone know|recommend|can'?t|cannot|won'?t|broke|broken|help|struggling|how do i|where can i|stuck|fix|trouble|worried|problem)\b/;

export function normalize(text: string): string {
  return ` ${text.toLowerCase().replace(/[’‘]/g, "'").replace(/[^a-z0-9' ]+/g, " ").replace(/\s+/g, " ").trim()} `;
}

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** whole-word/phrase match that tolerates simple endings (leak -> leaking, brake -> brakes) */
export function has(hay: string, term: string): boolean {
  const t = normalize(term).trim();
  if (!t) return false;
  return new RegExp(`(?:^| )${esc(t)}(?:s|es|ed|ing)?(?= |$)`).test(hay.trim());
}

export function parseKeywords(raw: string): string[] {
  return raw.split(/[,\n]/).map((k) => k.trim().toLowerCase()).filter((k) => k.length >= 2 && k.length <= 40).slice(0, 12);
}

/** can this business serve someone at `where`? online = anyone; local = within radius */
export function serves(b: BizLite, where: Coords | null): boolean {
  if (b.scope !== "local") return true;
  if (!where || b.lat == null || b.lng == null || !b.radiusKm) return false;
  const km = distanceKm(where, { lat: b.lat, lng: b.lng });
  return km !== null && km <= b.radiusKm;
}

export function suggestBusinesses(
  text: string,
  list: BizLite[],
  where: Coords | null,
  max = 2,
): Suggestion[] {
  if (text.trim().length < 12) return [];
  const hay = normalize(text);
  const intent = INTENT.test(hay.trim());
  const scored: Array<{ b: BizLite; score: number; matched: string[] }> = [];

  for (const b of list) {
    if (!serves(b, where)) continue;
    const cat = CATEGORIES.find((c) => c.id === b.category);
    const matched: string[] = [];
    let score = 0;
    for (const sig of cat?.signals ?? []) {
      if (has(hay, sig)) { score += sig.includes(" ") ? 3 : 2; matched.push(sig); }
    }
    for (const kw of parseKeywords(b.keywords)) {
      if (has(hay, kw)) { score += 3; matched.unshift(kw); }
    }
    // evidence must stand on its own; stated intent only helps RANKING, never qualifies a weak match
    if (score >= MIN_SCORE) scored.push({ b, score: score + (intent ? 1 : 0), matched });
  }

  scored.sort((x, y) => y.score - x.score || x.b.impressions - y.b.impressions || x.b.id - y.b.id);

  const out: Suggestion[] = [];
  for (const { b, matched } of scored) {
    out.push({
      id: b.id, name: b.name, tagline: b.tagline, cta: b.cta, link: b.link,
      category: categoryLabel(b.category), scope: b.scope, city: b.city ?? null,
      reason: `you mentioned “${matched[0]}”`,
    });
    if (out.length >= max) break;
  }
  return out;
}
