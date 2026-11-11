import { promises as fs } from "node:fs";
import path from "node:path";

/** Uploaded photos and voice notes live here (next to the local store). */
export const UPLOAD_DIR = path.join(process.cwd(), ".data", "uploads");
const ID_RE = /^[0-9a-f]{32}$/;

export const newFileId = () => crypto.randomUUID().replace(/-/g, "");
export const isFileId = (s: string) => ID_RE.test(s);

export function filePath(id: string): string {
  if (!isFileId(id)) throw new Error("bad file id"); // blocks path traversal
  return path.join(UPLOAD_DIR, id);
}

export async function saveFile(id: string, bytes: Uint8Array): Promise<void> {
  await fs.mkdir(UPLOAD_DIR, { recursive: true });
  await fs.writeFile(filePath(id), bytes);
}

export async function removeFile(id: string | null | undefined): Promise<void> {
  if (!id || !isFileId(id)) return;
  await fs.unlink(filePath(id)).catch(() => {});
}
