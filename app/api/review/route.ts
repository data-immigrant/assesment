import type { NextRequest } from "next/server";
import { getQuestionsForVersion } from "@/lib/assessment";
import { getAttempt, listAttempts, saveAttempt } from "@/lib/store";
import { isReviewerSession, reviewerCookie } from "@/lib/reviewer-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const json = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
const authorized = (request: NextRequest) => isReviewerSession(request.cookies.get(reviewerCookie)?.value);

export async function GET(request: NextRequest) {
  if (!authorized(request)) return json({ error: "Reviewer access required." }, 403);
  try {
    return json({ attempts: await listAttempts() });
  } catch {
    return json({ error: "Could not load assessment responses." }, 500);
  }
}

export async function PATCH(request: NextRequest) {
  if (!authorized(request)) return json({ error: "Reviewer access required." }, 403);
  try {
    const body = await request.json() as { id?: unknown; scores?: unknown; notes?: unknown };
    if (typeof body.id !== "string" || !/^[0-9a-f-]{36}$/.test(body.id)) return json({ error: "Invalid attempt." }, 400);
    if (typeof body.notes !== "string" || body.notes.length > 2000 || !body.scores || typeof body.scores !== "object" || Array.isArray(body.scores)) {
      return json({ error: "Invalid grading data." }, 400);
    }
    const attempt = await getAttempt(body.id);
    if (!attempt || attempt.submittedAt === null) return json({ error: "Submitted assessment not found." }, 404);
    const validIds = new Set(getQuestionsForVersion(attempt.version).filter((q) => q.type !== "mcq").map((q) => q.id));
    const scores = body.scores as Record<string, unknown>;
    for (const [id, value] of Object.entries(scores)) {
      if (!validIds.has(id) || !Number.isInteger(value) || Number(value) < 0 || Number(value) > 10) {
        return json({ error: "Scores must be whole numbers from 0 to 10." }, 400);
      }
    }
    attempt.manualScores = scores as Record<string, number>;
    attempt.reviewerNotes = body.notes;
    await saveAttempt(attempt);
    return json({ saved: true });
  } catch {
    return json({ error: "Unable to save review." }, 500);
  }
}
