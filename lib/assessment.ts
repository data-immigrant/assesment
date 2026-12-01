export type Section = "architecture" | "engineering" | "case";
export type Question = {
  id: string;
  section: Section;
  type: "mcq" | "short" | "essay";
  title: string;
  options?: string[];
  guidance?: string;
  points: number;
};

export const durationMinutes = 105;
export const questions: Question[] = [
  {
    id: "q1", section: "architecture", type: "mcq", points: 5,
    title: "Which sequence best describes how Data Immigrant translates environmental observations into wider value?",
    options: ["Field evidence → technology and tools → public impact", "Marketing → fundraising → field inspection", "Software procurement → packaging → resale", "Community events → customer data → survey replacement"],
  },
  {
    id: "q2", section: "architecture", type: "mcq", points: 5,
    title: "Which statement best distinguishes OKFarmer from OKTech?",
    options: ["OKFarmer is the publication and storytelling layer; OKTech develops digital products and infrastructure.", "OKFarmer is a cloud provider; OKTech is a field survey company.", "Both are simply names for the same mobile application.", "OKFarmer owns certification schemes; OKTech issues regulatory approvals."],
  },
  {
    id: "q3", section: "architecture", type: "mcq", points: 5,
    title: "A producer corrects a soil-test result after a sustainability claim has already appeared in LabelLens. Which record design best preserves the claim's auditability?",
    options: ["Keep immutable claim versions, cited evidence, validation-policy versions and the correction status.", "Replace the published claim with the corrected wording and keep only the latest source URL.", "Retain a timestamped history of wording changes, but discard superseded evidence to reduce storage.", "Record the certification identifier and rely entirely on the issuer to retain the claim's decision history."],
  },
  {
    id: "q4", section: "architecture", type: "mcq", points: 5,
    title: "An EMBAL-style field survey shows 18% more biodiversity observations in the second season. What should DI check before treating that figure as ecological improvement?",
    options: ["Whether site coverage, season, sampling effort, field protocol, observer effects and missing records are comparable.", "Whether both seasons contain the same total number of submitted rows, regardless of site coverage.", "Whether a dashboard can reproduce the 18% increase without errors in its chart calculations.", "Whether the second survey uses newer devices; recent hardware is sufficient to explain improved precision."],
  },
  {
    id: "q5", section: "architecture", type: "mcq", points: 5,
    title: "Within the current DI technology strategy, how does GRS BUD contribute?",
    options: ["Developer communities, Labs, open-source collaboration and venture-building", "Issuing official biodiversity certifications", "Replacing all independent community organisers", "Operating as the sole legal entity for DI's work"],
  },
  {
    id: "q6", section: "architecture", type: "mcq", points: 5,
    title: "DI's experimental Green AI Assessment compares two runs on the same task: A uses 100 Wh with 93% accepted outputs; B uses 80 Wh with 88%. The minimum quality threshold is 90%, and the carbon factor is missing. Which conclusion is defensible?",
    options: ["B reduces measured operational energy by 20%, but fails the quality gate; carbon impact is unknown and it should not be approved as an improvement.", "B is 20% more sustainable and should be approved because operational energy is the priority metric.", "B's carbon footprint is at least 20% lower; the quality reduction can be addressed after approval.", "Neither the energy change nor the quality difference can be reported until a carbon factor is supplied."],
  },
  {
    id: "q7", section: "engineering", type: "short", points: 10,
    title: "Sketch a minimal software/data flow from an agricultural field observation to a farmer-facing explanation of an environmental claim.",
    guidance: "Identify inputs, validation, storage, provenance and the user interface. Keep your answer to 120–180 words.",
  },
  {
    id: "q8", section: "engineering", type: "short", points: 10,
    title: "A surveyor uploads an observation twice because the connection fails mid-sync. How would your API prevent duplicate records while allowing safe retries?",
    guidance: "Include one concrete technical mechanism and an example of a failure condition. 100–150 words.",
  },
  {
    id: "q9", section: "engineering", type: "short", points: 10,
    title: "A producer disputes a label claim after its source data changes. What should the system record to make the earlier decision auditable?",
    guidance: "Think about record versions, attribution, timestamps, evidence and user communication. 100–150 words.",
  },
  {
    id: "q10", section: "engineering", type: "short", points: 10,
    title: "A baseline AI service uses 100 kWh for 1,000 accepted outputs. A variant uses 80 kWh for 900 accepted outputs. Calculate energy per accepted output for each and the percentage change. What two limitations must DI document before making a carbon-reduction claim?",
    guidance: "Show your calculations, distinguish raw energy from quality-normalised efficiency, and identify two evidence or methodology limitations. Approx. 120–180 words.",
  },
  {
    id: "q11", section: "case", type: "essay", points: 10,
    title: "Product and architecture: what would you build first, and why?",
    guidance: "Propose a lightweight MVP, its core data model, consent/access controls and an architecture that works with intermittent rural connectivity. Approx. 200–300 words.",
  },
  {
    id: "q12", section: "case", type: "essay", points: 10,
    title: "Community development: how would you design with the people affected?",
    guidance: "Describe your engagement method, local skills development, farmer agency, inclusion risks and two measurable outcomes. Approx. 200–300 words.",
  },
  {
    id: "q13", section: "case", type: "essay", points: 10,
    title: "Partnerships and execution: how would you move from pilot to a viable programme?",
    guidance: "Assign partner responsibilities, propose a 90-day plan, distinguish confirmed revenue from prospective support, and identify key risks. Approx. 200–300 words.",
  },
];

// Keep the original question text associated with the existing Version 1 attempts.
// The stable q1–q13 IDs preserve scoring and responses across both editions.
const versionOneOverrides: Record<string, Partial<Question>> = {
  q3: {
    title: "A farmer wants to explain a sustainability label and show where its supporting claims came from. Which DI initiative is the most relevant starting point?",
    options: ["LabelLens within OKTech", "An unrelated advertising dashboard", "A replacement for EU certification authorities", "A surveyors-only payroll system"],
  },
  q4: {
    title: "Which fieldwork activity is most closely associated with biodiversity in agricultural landscapes?",
    options: ["EMBAL", "User-interface A/B testing", "A customer satisfaction poll", "A payment reconciliation batch"],
  },
  q6: {
    title: "A partner asks whether being part of an EU research ecosystem automatically makes them a contracted DI client. What is the most responsible answer?",
    options: ["No; ecosystem proximity, a partnership conversation and a signed contract are different relationships.", "Yes; all named institutions are paying DI customers.", "Yes, if the organisation appears on a public website.", "Contracts are unnecessary when the project has environmental impact."],
  },
  q10: {
    title: "Name two practical ways to reduce the environmental footprint of this software without weakening reliability, and explain how you would measure them.",
    guidance: "Give specific engineering actions and metrics. 100–150 words.",
  },
};

export const legacyQuestions: Question[] = questions.map((question) => ({
  ...question,
  ...(versionOneOverrides[question.id] ?? {}),
}));
export function getQuestionsForVersion(version: string | null | undefined): Question[] {
  return version === "1" ? legacyQuestions : questions;
}

export const caseStudy = {
  title: "The Living Fields Partnership",
  kicker: "Fictional scenario · agritech × community × partnerships",
  paragraphs: [
    "A regional agricultural cooperative works with 45 smallholder and family farms across three rural communities. Its members want to document soil-health practices, biodiversity observations and inputs used in production. However, farm data is scattered across paper notebooks and disconnected spreadsheets; connectivity is unreliable, and many members worry their records could be used against them or commercialised without consent.",
    "A local university offers student research support, a municipality offers meeting space, and an agritech company is interested in sponsoring a demonstration. None has signed a funding agreement. The cooperative asks Data Immigrant to explore a 90-day pilot that farmers can actually use, and that explains environmental claims in accessible language. The cooperative can nominate six farmer representatives and two young community facilitators to co-design the pilot.",
    "The opportunity is promising, but the team has limited development capacity, no guaranteed commercial revenue and a responsibility to avoid overstating scientific certainty. Your task is to join the technical, social and partnership considerations into a credible first step.",
  ],
};

export const sections = [
  { id: "architecture", label: "DI architecture", detail: "6 multiple-choice questions", minutes: 30 },
  { id: "engineering", label: "Engineering judgement", detail: "4 short-answer questions", minutes: 25 },
  { id: "case", label: "Living Fields case study", detail: "3 applied written responses", minutes: 50 },
] as const;
