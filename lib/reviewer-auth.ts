import { createHash, createHmac, timingSafeEqual } from "node:crypto";

export const reviewerCookie = "di_reviewer_session";
const lifetimeSeconds = 8 * 60 * 60;

function secrets() {
  const password = process.env.ADMIN_PASSWORD;
  const key = process.env.SESSION_SIGNING_KEY;
  if (!password || password.length < 12 || !key || key.length < 32) {
    throw new Error("Configure a strong ADMIN_PASSWORD and SESSION_SIGNING_KEY in Netlify.");
  }
  return { password, key };
}

function equals(a: string, b: string) {
  const aHash = createHash("sha256").update(a).digest();
  const bHash = createHash("sha256").update(b).digest();
  return timingSafeEqual(aHash, bHash);
}

export function validReviewerPassword(candidate: string) {
  return equals(candidate, secrets().password);
}

function signature(expires: string) {
  return createHmac("sha256", secrets().key).update(`reviewer:${expires}`).digest("hex");
}

export function issueReviewerSession() {
  const expires = String(Math.floor(Date.now() / 1000) + lifetimeSeconds);
  return { token: `${expires}.${signature(expires)}`, maxAge: lifetimeSeconds };
}

export function isReviewerSession(token?: string) {
  if (!token) return false;
  const [expires, sig, unexpected] = token.split(".");
  if (unexpected || !expires || !sig || !/^\d{10}$/.test(expires)) return false;
  if (Number(expires) <= Math.floor(Date.now() / 1000)) return false;
  return equals(sig, signature(expires));
}
