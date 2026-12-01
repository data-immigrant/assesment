import { NextResponse } from "next/server";
import { reviewerCookie } from "@/lib/reviewer-auth";

export const runtime = "nodejs";

export async function POST() {
  const response = NextResponse.json({ success: true });
  response.cookies.set(reviewerCookie, "", { maxAge: 0, path: "/" });
  return response;
}
