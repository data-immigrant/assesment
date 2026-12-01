import { getQuestionsForVersion } from "./assessment";

const correct: Record<string, string> = {
  q1: "Field evidence → technology and tools → public impact",
  q2: "OKFarmer is the publication and storytelling layer; OKTech develops digital products and infrastructure.",
  q3: "Keep immutable claim versions, cited evidence, validation-policy versions and the correction status.",
  q4: "Whether site coverage, season, sampling effort, field protocol, observer effects and missing records are comparable.",
  q5: "Developer communities, Labs, open-source collaboration and venture-building",
  q6: "B reduces measured operational energy by 20%, but fails the quality gate; carbon impact is unknown and it should not be approved as an improvement.",
};

const originalCorrect: Record<string, string> = {
  ...correct,
  q3: "LabelLens within OKTech",
  q4: "EMBAL",
  q6: "No; ecosystem proximity, a partnership conversation and a signed contract are different relationships.",
};

export function scoreMcq(answers: Record<string, string>, version = "2"): number {
  const key = version === "1" ? originalCorrect : correct;
  return getQuestionsForVersion(version).filter((question) => question.type === "mcq")
    .reduce((sum, question) => sum + (answers[question.id] === key[question.id] ? question.points : 0), 0);
}

export function cleanAnswers(candidate: unknown, version = "2"): Record<string, string> {
  if (!candidate || typeof candidate !== "object" || Array.isArray(candidate)) throw new Error("Invalid answers.");
  const raw = candidate as Record<string, unknown>;
  const safe: Record<string, string> = {};
  for (const question of getQuestionsForVersion(version)) {
    const value = raw[question.id];
    if (value === undefined || value === null || value === "") continue;
    if (typeof value !== "string" || value.length > 10000) throw new Error("Answer is too long or invalid.");
    if (question.type === "mcq" && !question.options?.includes(value)) throw new Error("An option is invalid.");
    safe[question.id] = value;
  }
  return safe;
}
