import { cookies } from "next/headers";
import Reviewer from "./reviewer";
import ReviewerLogin from "./reviewer-login";
import { isReviewerSession, reviewerCookie } from "@/lib/reviewer-auth";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const token = (await cookies()).get(reviewerCookie)?.value;
  if (!isReviewerSession(token)) return <ReviewerLogin />;
  return <Reviewer />;
}
