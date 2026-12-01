import { cleanAnswers, scoreMcq } from "@/lib/grading";
import { createAttempt, getAttempt, saveAttempt, type Attempt } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const json = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
const validToken = (value: unknown): value is string =>
  typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(value);
const publicSession = (attempt: Attempt) => ({
  id: attempt.id, name: attempt.name, email: attempt.email,
  startedAt: attempt.startedAt, expiresAt: attempt.expiresAt,
  submittedAt: attempt.submittedAt, answers: attempt.answers, version: attempt.version,
});

export async function POST(request: Request) {
  try {
    const body = await request.json() as { name?: unknown; email?: unknown };
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    if (name.length < 2 || name.length > 120 || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return json({ error: "Enter your full name and a valid email address." }, 400);
    }
    const attempt = await createAttempt(name, email);
    if (!attempt) return json({ error: "An assessment has already been started with this email address. Resume it using the same browser, or contact the assessment coordinator." }, 409);
    return json(publicSession(attempt), 201);
  } catch {
    return json({ error: "We couldn't start the assessment. Please try again." }, 500);
  }
}

export async function GET(request: Request) {
  const id = new URL(request.url).searchParams.get("id");
  if (!validToken(id)) return json({ error: "Invalid session." }, 400);
  try {
    const attempt = await getAttempt(id);
    if (!attempt) return json({ error: "Assessment session not found." }, 404);
    if (attempt.submittedAt === null && Date.now() >= attempt.expiresAt) {
      attempt.mcqScore = scoreMcq(attempt.answers, attempt.version);
      attempt.submittedAt = attempt.expiresAt;
      await saveAttempt(attempt);
    }
    return json(publicSession(attempt));
  } catch {
    return json({ error: "The session is temporarily unavailable." }, 500);
  }
}

export async function PUT(request: Request) {
  try {
    const body = await request.json() as { id?: unknown; answers?: unknown };
    if (!validToken(body.id)) return json({ error: "Invalid session." }, 400);
    const attempt = await getAttempt(body.id);
    if (!attempt) return json({ error: "Session not found." }, 404);
    if (attempt.submittedAt !== null || Date.now() >= attempt.expiresAt) return json({ error: "The session has closed or expired." }, 409);
    attempt.answers = cleanAnswers(body.answers, attempt.version);
    await saveAttempt(attempt);
    return json({ saved: true });
  } catch (error) {
    if (error instanceof Error && /Invalid answers|too long|option is invalid/.test(error.message)) return json({ error: error.message }, 400);
    return json({ error: "Could not save your answers. Please retry." }, 500);
  }
}

export async function PATCH(request: Request) {
  try {
    const body = await request.json() as { id?: unknown; answers?: unknown };
    if (!validToken(body.id)) return json({ error: "Invalid session." }, 400);
    const attempt = await getAttempt(body.id);
    if (!attempt) return json({ error: "Session not found." }, 404);
    if (attempt.submittedAt !== null) return json({ submitted: true, submittedAt: attempt.submittedAt });
    const now = Date.now();
    // A one-minute grace period lets an in-flight browser submission arrive.
    // After that, finalise the most recently saved draft without accepting new work.
    if (now <= attempt.expiresAt + 60_000) attempt.answers = cleanAnswers(body.answers, attempt.version);
    attempt.mcqScore = scoreMcq(attempt.answers, attempt.version);
    attempt.submittedAt = Math.min(now, attempt.expiresAt + 60_000);
    await saveAttempt(attempt);
    return json({ submitted: true, submittedAt: attempt.submittedAt });
  } catch (error) {
    if (error instanceof Error && /Invalid answers|too long|option is invalid/.test(error.message)) return json({ error: error.message }, 400);
    return json({ error: "Submission failed. Please retry." }, 500);
  }
}
