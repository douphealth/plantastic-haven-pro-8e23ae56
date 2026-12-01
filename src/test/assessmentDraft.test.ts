import { beforeEach, describe, expect, it } from "vitest";
import {
  ASSESSMENT_DRAFT_KEY, clearAssessmentDraft, emptyAssessment,
  normalizeAssessmentDraft, readAssessmentDraft, saveAssessmentDraft,
} from "@/lib/assessmentDraft";
import { CARE_PLAN_STORAGE_KEY } from "@/lib/diagnosis";

describe("assessment draft persistence", () => {
  beforeEach(() => localStorage.clear());

  it("restores answers and the current question after a reload", () => {
    const answers = { ...emptyAssessment("Monstera deliciosa"), mainProblem: "Yellowing leaves", lightLevel: "Bright indirect" };
    expect(saveAssessmentDraft(4, answers)).toBe(true);
    expect(readAssessmentDraft()).toMatchObject({ step: 4, answers });
  });

  it("never skips an unanswered required question", () => {
    const answers = emptyAssessment("Pothos");
    expect(saveAssessmentDraft(7, answers)).toBe(true);
    expect(readAssessmentDraft()?.step).toBe(2);
  });

  it("discards malformed JSON and unsupported versions", () => {
    localStorage.setItem(ASSESSMENT_DRAFT_KEY, "{broken");
    expect(readAssessmentDraft()).toBeNull();
    expect(normalizeAssessmentDraft({version: 2, step: 4, answers: emptyAssessment("Pothos"), updatedAt: 1})).toBeNull();
    expect(normalizeAssessmentDraft({version: 1, step: 4, answers: {plantName: "Pothos"}, updatedAt: 1})).toBeNull();
  });

  it("clears the draft without deleting an existing rescue plan", () => {
    localStorage.setItem(CARE_PLAN_STORAGE_KEY, "existing-plan");
    saveAssessmentDraft(1, emptyAssessment("Spider plant"));
    expect(clearAssessmentDraft()).toBe(true);
    expect(readAssessmentDraft()).toBeNull();
    expect(localStorage.getItem(CARE_PLAN_STORAGE_KEY)).toBe("existing-plan");
  });

  it("removes a blank draft rather than presenting a false resume option", () => {
    saveAssessmentDraft(1, emptyAssessment("Spider plant"));
    expect(saveAssessmentDraft(1, emptyAssessment())).toBe(true);
    expect(readAssessmentDraft()).toBeNull();
  });
});
