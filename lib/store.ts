import { getStore } from "@netlify/blobs";
import { createHash, randomUUID } from "node:crypto";
import { durationMinutes } from "./assessment";

export type Attempt = {
  id: string;
  name: string;
  email: string;
  startedAt: number;
  expiresAt: number;
  submittedAt: number | null;
  answers: Record<string, string>;
  mcqScore: number | null;
  manualScores: Record<string, number>;
  reviewerNotes: string;
  version: string;
};

// Site-wide storage persists across deploys. Strong reads avoid stale answers
// when candidates autosave and the reviewer subsequently loads their record.
// Store candidate records in Netlify's EU (Frankfurt) Blobs region.
// This does not by itself determine where all hosting logs or subprocessors operate.
export const store = () => getStore({ name: "di-assessments", consistency: "strong", region: "eu-central-1" });
const attemptKey = (id: string) => `attempts/${id}`;
const emailKey = (email: string) =>
  `emails/${createHash("sha256").update(email).digest("hex")}`;

export async function createAttempt(name: string, email: string): Promise<Attempt | null> {
  const id = randomUUID();
  const storage = store();
  const claimKey = emailKey(email);
  // Conditional creation blocks duplicate email claims, even on parallel starts.
  const { modified } = await storage.set(claimKey, id, { onlyIfNew: true });
  if (!modified) return null;
  const now = Date.now();
  const attempt: Attempt = {
    id, name, email, startedAt: now,
    expiresAt: now + durationMinutes * 60_000,
    submittedAt: null, answers: {}, mcqScore: null,
    manualScores: {}, reviewerNotes: "", version: "2",
  };
  try {
    await storage.setJSON(attemptKey(id), attempt);
    return attempt;
  } catch (error) {
    await storage.delete(claimKey).catch(() => undefined);
    throw error;
  }
}

export async function getAttempt(id: string) {
  return store().get(attemptKey(id), { type: "json" }) as Promise<Attempt | null>;
}

export async function saveAttempt(attempt: Attempt) {
  await store().setJSON(attemptKey(attempt.id), attempt);
}

export async function listAttempts() {
  const storage = store();
  const { blobs } = await storage.list({ prefix: "attempts/" });
  const attempts = await Promise.all(blobs.map((blob) =>
    storage.get(blob.key, { type: "json" }) as Promise<Attempt | null>));
  return attempts.filter((a): a is Attempt => a !== null)
    .sort((a, b) => b.startedAt - a.startedAt).slice(0, 200);
}
