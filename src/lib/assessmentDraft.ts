import type { DiagnosisAnswers } from "@/lib/diagnosis";

export const ASSESSMENT_DRAFT_KEY = "ph_assessment_draft_v1";
const fields = [
  "plantName", "mainProblem", "lightLevel", "wateringFrequency",
  "potDrainage", "soilMoisture", "experienceLevel",
] as const satisfies readonly (keyof DiagnosisAnswers)[];

export type AssessmentDraft = {
  version: 1;
  step: number;
  answers: DiagnosisAnswers;
  updatedAt: number;
};

export function emptyAssessment(plantName = ""): DiagnosisAnswers {
  return {
    plantName, mainProblem: "", lightLevel: "", wateringFrequency: "",
    potDrainage: "", soilMoisture: "", experienceLevel: "",
  };
}

/** A corrupt or older draft must never prevent starting a new assessment. */
export function normalizeAssessmentDraft(value: unknown): AssessmentDraft | null {
  if (!value || typeof value !== "object") return null;
  const draft = value as Partial<AssessmentDraft>;
  if (draft.version !== 1 || !draft.answers || typeof draft.answers !== "object"
      || !Number.isInteger(draft.step) || typeof draft.updatedAt !== "number"
      || !Number.isFinite(draft.updatedAt) || draft.updatedAt <= 0) return null;
  const answers = emptyAssessment();
  for (const field of fields) {
    const answer = draft.answers[field];
    if (typeof answer !== "string" || answer.length > 200) return null;
    answers[field] = field === "plantName" ? answer.slice(0, 120) : answer;
  }
  if (!answers.plantName.trim()) return null;
  const firstUnanswered = fields.findIndex(field => !answers[field].trim());
  const lastAvailable = firstUnanswered < 0 ? 7 : firstUnanswered + 1;
  const step = Math.max(1, Math.min(7, draft.step!, lastAvailable));
  return { version: 1, step, answers, updatedAt: draft.updatedAt };
}

export function readAssessmentDraft(): AssessmentDraft | null {
  try {
    const raw = localStorage.getItem(ASSESSMENT_DRAFT_KEY);
    return raw ? normalizeAssessmentDraft(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

export function saveAssessmentDraft(step: number, answers: DiagnosisAnswers): boolean {
  try {
    if (!answers.plantName.trim()) {
      localStorage.removeItem(ASSESSMENT_DRAFT_KEY);
      return true;
    }
    const draft = normalizeAssessmentDraft({ version: 1, step, answers, updatedAt: Date.now() });
    if (!draft) return false;
    localStorage.setItem(ASSESSMENT_DRAFT_KEY, JSON.stringify(draft));
    return true;
  } catch {
    return false;
  }
}

export function clearAssessmentDraft(): boolean {
  try {
    localStorage.removeItem(ASSESSMENT_DRAFT_KEY);
    return true;
  } catch {
    return false;
  }
}
