import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, BookOpen, CheckCircle2, Droplets, Leaf, Sun } from "lucide-react";
import { buildCarePlan, type DiagnosisAnswers } from "@/lib/diagnosis";
import { catalogSourceUrl, lookupCatalogPlant } from "@/lib/plantCatalog";
import { Button } from "@/components/ui/button";

const examples = [
  { label: "Wilting + wet soil", plantName: "Monstera deliciosa", mainProblem: "Wilting or drooping leaves", soilMoisture: "Always soggy, wet, or muddy", lightLevel: "Bright indirect" },
  { label: "Wilting + dry soil", plantName: "Monstera deliciosa", mainProblem: "Wilting or drooping leaves", soilMoisture: "Bone dry all the way down", lightLevel: "Bright indirect" },
  { label: "Yellow leaves + low light", plantName: "Monstera deliciosa", mainProblem: "Yellowing leaves", soilMoisture: "Damp and moist", lightLevel: "Low light / dark corner" },
] as const;

export default function CarePreview() {
  const [selected, setSelected] = useState(0);
  const example = examples[selected];
  const plan = useMemo(() => {
    const answers: DiagnosisAnswers = {
      plantName: example.plantName, mainProblem: example.mainProblem,
      soilMoisture: example.soilMoisture, lightLevel: example.lightLevel,
      potDrainage: "Has drainage holes", wateringFrequency: "Once a week (regularly)",
      experienceLevel: "Complete Beginner",
    };
    return buildCarePlan(answers);
  }, [example]);
  const plant = lookupCatalogPlant(example.plantName);
  const source = plant ? catalogSourceUrl(plant) : undefined;
  return (
    <section aria-labelledby="care-preview-heading" className="pc-preview mx-auto max-w-7xl px-5 sm:px-8 py-14 md:py-24">
      <div className="grid gap-8 lg:grid-cols-[0.8fr_1.2fr] lg:items-start">
        <div className="max-w-xl">
          <p className="ph-eyebrow"><Leaf className="h-4 w-4" aria-hidden="true" /> Try the actual care engine</p>
          <h2 id="care-preview-heading" className="mt-4 font-heading text-3xl sm:text-5xl font-bold leading-tight">Same symptom.<br/><span className="text-primary">Different care.</span></h2>
          <p className="mt-5 text-muted-foreground leading-relaxed">Wilting is not a watering instruction. Compare three example assessments and see how the advice changes with the conditions you report.</p>
          <div className="mt-6 grid gap-2" role="group" aria-label="Example plant conditions">
            {examples.map((item, i) => <button type="button" key={item.label} onClick={() => setSelected(i)} aria-pressed={selected === i}
              className={"pc-scenario flex min-h-14 items-center gap-3 rounded-xl border px-4 py-3 text-left font-semibold text-sm transition-colors " + (selected === i ? "bg-primary text-primary-foreground border-primary" : "bg-card text-foreground border-border hover:border-primary/50")}>
              {i === 2 ? <Sun className="h-5 w-5 shrink-0" aria-hidden="true"/> : <Droplets className="h-5 w-5 shrink-0" aria-hidden="true"/>}
              <span className="flex-1">{item.label}</span>
              {selected === i && <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true"/>}
            </button>)}
          </div>
          <p className="mt-4 text-xs text-muted-foreground">Illustrative examples only; no data is saved and no AI request is made.</p>
        </div>
        <article className="pc-report overflow-hidden rounded-[1.75rem] border border-border bg-card text-card-foreground" aria-label="Example care plan">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4 sm:px-7">
            <span className="flex items-center gap-2 font-semibold text-sm"><Leaf className="h-5 w-5 text-primary" aria-hidden="true"/> Care report</span>
            <span className="rounded-full bg-accent text-accent-foreground px-3 py-1 text-xs font-semibold">Example · not a diagnosis</span>
          </div>
          <div className="p-5 sm:p-7 space-y-5" aria-live="polite">
            <div><p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{example.plantName}</p><h3 className="mt-2 font-heading text-2xl sm:text-3xl font-bold">{plan.title}</h3><p className="mt-3 text-sm leading-relaxed text-muted-foreground">{plan.description}</p></div>
            <div className="rounded-xl bg-accent text-accent-foreground p-4"><p className="font-semibold text-sm">What to check today</p><p className="mt-2 text-sm leading-relaxed">{plan.whatToDoToday}</p></div>
            <div><p className="font-semibold">Your first three steps</p><ol className="mt-3 space-y-3">{plan.rescueDays.slice(0,3).map((day,i)=><li key={i} className="flex gap-3 items-start text-sm"><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-muted font-semibold">{i+1}</span><span className="pt-1 leading-relaxed">{day}</span></li>)}</ol></div>
            {plant && <div className="rounded-xl border border-border p-4 text-sm"><p className="flex gap-2 font-semibold"><BookOpen className="h-4 w-4 mt-0.5 text-primary shrink-0" aria-hidden="true"/> Species reference</p><p className="mt-2 leading-relaxed text-muted-foreground">{plant.water_guidance}</p>{source && <a href={source} target="_blank" rel="noreferrer" className="mt-2 inline-block font-semibold text-primary underline underline-offset-4">NC State Extension reference</a>}</div>}
            <Button asChild className="w-full min-h-12 rounded-full"><Link to="/diagnose">Get my own seven-day plan <ArrowRight aria-hidden="true"/></Link></Button>
          </div>
        </article>
      </div>
    </section>
  );
}
