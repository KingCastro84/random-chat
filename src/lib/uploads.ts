import { LIMITS, fmtDuration, type Plan } from "./plans";

export const IMAGE_MIMES = ["image/jpeg", "image/png", "image/webp", "image/gif"];
export const VOICE_MIMES = [
  "audio/webm",
  "audio/ogg",
  "audio/mp4",
  "audio/mpeg",
  "audio/wav",
  "audio/x-m4a",
  "audio/aac",
];

/** generous ceiling (160 kbps) so a voice file can't be a disguised huge upload */
export const VOICE_BYTES_PER_SEC = 20_000;
const MB = 1024 * 1024;

/** "audio/webm;codecs=opus" -> "audio/webm" */
export function baseMime(m: string): string {
  return String(m || "").split(";")[0].trim().toLowerCase();
}

export function extFor(mime: string): string {
  const m = baseMime(mime);
  return (
    {
      "image/jpeg": "jpg",
      "image/png": "png",
      "image/webp": "webp",
      "image/gif": "gif",
      "audio/webm": "webm",
      "audio/ogg": "ogg",
      "audio/mp4": "m4a",
      "audio/mpeg": "mp3",
      "audio/wav": "wav",
    } as Record<string, string>
  )[m] ?? "bin";
}

export type UploadCheck = { ok: true } | { ok: false; error: string; upgrade?: boolean };

/** Shared by the browser (instant feedback) and the server (the real check). */
export function validateUpload(i: {
  kind: "image" | "voice";
  mime: string;
  size: number;
  durationSec?: number;
  plan: Plan;
}): UploadCheck {
  const lim = LIMITS[i.plan];
  const mime = baseMime(i.mime);
  const upsell = i.plan === "free";
  const capBytes = lim.imageMB * MB;

  if (!Number.isFinite(i.size) || i.size <= 0) return { ok: false, error: "that file is empty" };

  if (i.kind === "image") {
    if (!IMAGE_MIMES.includes(mime)) {
      return { ok: false, error: "photos must be JPG, PNG, WebP or GIF" };
    }
    if (i.size > capBytes) {
      return {
        ok: false,
        upgrade: upsell,
        error: `photos can be up to ${lim.imageMB} MB${
          upsell ? ` — Pro allows ${LIMITS.pro.imageMB} MB` : ""
        }`,
      };
    }
    return { ok: true };
  }

  // voice
  if (!VOICE_MIMES.includes(mime)) return { ok: false, error: "that audio format isn't supported" };
  const d = Number(i.durationSec);
  if (!Number.isFinite(d) || d <= 0) return { ok: false, error: "missing recording length" };
  if (d > lim.voiceSec + 2) {
    return {
      ok: false,
      upgrade: upsell,
      error: `voice notes can be up to ${fmtDuration(lim.voiceSec)}${
        upsell ? ` — Pro allows ${fmtDuration(LIMITS.pro.voiceSec)}` : ""
      }`,
    };
  }
  const voiceCap = Math.min(capBytes, (lim.voiceSec + 2) * VOICE_BYTES_PER_SEC);
  if (i.size > voiceCap) {
    return { ok: false, upgrade: upsell, error: "that recording is too large" };
  }
  return { ok: true };
}

/** Real image type from the first bytes (don't trust the browser's claim). */
export function sniffImage(b: Uint8Array): string | null {
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b.length >= 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return "image/png";
  if (b.length >= 4 && b[0] === 0x47 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x38) return "image/gif";
  if (
    b.length >= 12 &&
    b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 &&
    b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50
  ) return "image/webp";
  return null;
}
