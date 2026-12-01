import { store } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const reviewerConfigured = Boolean(
    process.env.ADMIN_PASSWORD && process.env.ADMIN_PASSWORD.length >= 12 &&
    process.env.SESSION_SIGNING_KEY && process.env.SESSION_SIGNING_KEY.length >= 32,
  );
  let storageReady = false;
  try {
    await store().get("__di_healthcheck__");
    storageReady = true;
  } catch {
    // Missing Netlify Blobs context or unavailable storage.
  }
  const ready = storageReady && reviewerConfigured;
  return Response.json(
    { status: ready ? "ready" : "needs_configuration" },
    { status: ready ? 200 : 503, headers: { "Cache-Control": "no-store" } },
  );
}
