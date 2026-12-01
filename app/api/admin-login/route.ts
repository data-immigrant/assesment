import { NextResponse } from "next/server";
import { issueReviewerSession, reviewerCookie, validReviewerPassword } from "@/lib/reviewer-auth";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const data = await request.json() as { password?: unknown };
    if (typeof data.password !== "string" || !validReviewerPassword(data.password)) {
      return NextResponse.json({ error: "Incorrect reviewer password." }, { status: 401 });
    }
    const { token, maxAge } = issueReviewerSession();
    const response = NextResponse.json({ success: true });
    response.cookies.set(reviewerCookie, token, {
      httpOnly: true, secure: process.env.NODE_ENV === "production",
      sameSite: "strict", path: "/", maxAge,
    });
    return response;
  } catch {
    return NextResponse.json({ error: "Reviewer login is unavailable. Check Netlify environment variables." }, { status: 500 });
  }
}
