// Explicit, allowlisted campaign entry points. Never trust arbitrary query text.
export const SYMPTOM_ENTRIES = {
  yellow: { label: "Yellow leaves", answer: "Yellowing leaves", heading: "Why are the leaves turning yellow?" },
  wilt: { label: "Wilting leaves", answer: "Wilting or drooping leaves", heading: "Why is your plant wilting?" },
  brown: { label: "Brown tips", answer: "Brown leaf tips/edges", heading: "Why are the leaf tips turning brown?" },
} as const;
export type SymptomEntry = (typeof SYMPTOM_ENTRIES)[keyof typeof SYMPTOM_ENTRIES];
export function getSymptomEntry(value: string | null): SymptomEntry | null {
  if (!value || !Object.prototype.hasOwnProperty.call(SYMPTOM_ENTRIES, value)) return null;
  return SYMPTOM_ENTRIES[value as keyof typeof SYMPTOM_ENTRIES];
}
