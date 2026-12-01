import { describe, expect, it } from "vitest";
import { getSymptomEntry, SYMPTOM_ENTRIES } from "@/lib/symptomEntry";
describe("symptom campaign entry",()=>{
  it("accepts only supported values and maps them to existing questionnaire answers",()=>{
    expect(getSymptomEntry("yellow")?.answer).toBe("Yellowing leaves");
    expect(getSymptomEntry("wilt")?.answer).toBe("Wilting or drooping leaves");
    expect(getSymptomEntry("brown")).toEqual(SYMPTOM_ENTRIES.brown);
  });
  it("rejects arbitrary query values and object prototype properties",()=>{
    for(const value of [null,"unknown","__proto__","constructor","<script>"])expect(getSymptomEntry(value)).toBeNull();
  });
});
