import { useMemo, useState } from "react";
import { ArrowUpRight, Droplets, Leaf, Sun } from "lucide-react";
import { buildCarePlan, type DiagnosisAnswers } from "@/lib/diagnosis";
import { catalogSourceUrl, lookupCatalogPlant } from "@/lib/plantCatalog";
import plantPlate from "@/assets/plant-monstera.jpg";

const samplePlant = "Monstera deliciosa";
const plant = lookupCatalogPlant(samplePlant);
const source = plant && catalogSourceUrl(plant);

const examples = [
  { label: "Wilting + wet soil", shortLabel: "Wet soil", signal: "Wilting leaves", soil: "Soggy", light: "Bright indirect", mainProblem: "Wilting or drooping leaves", soilMoisture: "Always soggy, wet, or muddy", lightLevel: "Bright indirect", tone: "wet", firstCheck: "Inspect soil moisture, drainage and any standing water." },
  { label: "Wilting + dry soil", shortLabel: "Dry soil", signal: "Wilting leaves", soil: "Bone dry", light: "Bright indirect", mainProblem: "Wilting or drooping leaves", soilMoisture: "Bone dry all the way down", lightLevel: "Bright indirect", tone: "dry", firstCheck: "Confirm the root zone is dry before you water." },
  { label: "Yellow leaves + low light", shortLabel: "Low light", signal: "Yellowing leaves", soil: "Damp", light: "Low light", mainProblem: "Yellowing leaves", soilMoisture: "Damp and moist", lightLevel: "Low light / dark corner", tone: "dim", firstCheck: "Compare this spot with the plant’s light needs before moving it." },
] as const;

export default function CarePreview() {
  const [selected, setSelected] = useState(0);
  const example = examples[selected];
  const plan = useMemo(() => {
    const answers: DiagnosisAnswers = {
      plantName: samplePlant, mainProblem: example.mainProblem,
      soilMoisture: example.soilMoisture, lightLevel: example.lightLevel,
      potDrainage: "Has drainage holes", wateringFrequency: "Once a week (regularly)",
      experienceLevel: "Complete Beginner",
    };
    return buildCarePlan(answers);
  }, [example]);

  return (
    <section className="pc-desk-lab" aria-labelledby="care-preview-heading" data-example={example.tone}>
      <div className="pc-desk-lab-head">
        <div><p className="pc-desk-kicker">Interactive example</p><h2 tabIndex={-1} id="care-preview-heading">The observation desk</h2></div>
        <Leaf size={22} aria-hidden="true" />
      </div>
      <div className="pc-desk-plate">
        <div className="pc-desk-plate-figure">
          <img src={plantPlate} alt="" width="512" height="512" fetchPriority="high" decoding="async" />
          <span className="pc-desk-plate-label">Specimen 01</span>
        </div>
        <div className="pc-desk-plate-data">
          <p className="pc-desk-species">Example plant <i>{samplePlant}</i></p>
          <dl>
            <div><dt>Leaves</dt><dd>{example.signal}</dd></div>
            <div><dt>Soil</dt><dd>{example.soil}</dd></div>
            <div><dt>Light</dt><dd>{example.light}</dd></div>
          </dl>
        </div>
      </div>
      <p className="pc-desk-compare" id="pc-desk-compare">Change the conditions. See how the advice changes.</p>
      <div className="pc-desk-switch" role="group" aria-labelledby="pc-desk-compare">
        {examples.map((item, i) => {
          const Icon = i === 2 ? Sun : Droplets;
          return <button type="button" key={item.label} aria-label={item.label} aria-pressed={selected === i} onClick={() => setSelected(i)} aria-controls="pc-desk-result">
            <Icon size={16} aria-hidden="true" /> {item.shortLabel}
          </button>;
        })}
      </div>
      <article id="pc-desk-result" className="pc-desk-result" aria-label="Example care plan">
        <div aria-live="polite" aria-atomic="true">
          <p className="pc-desk-kicker">Example result</p>
          <h3>{plan.title}</h3>
          <p className="pc-desk-check-first"><strong>First check:</strong> {example.firstCheck}</p>
        </div>
        <details>
          <summary>Why this advice? <ArrowUpRight size={15} aria-hidden="true" /></summary>
          <div className="pc-desk-example-notes">
            <p>{plan.description}</p>
            <p><strong>What to do today:</strong> {plan.whatToDoToday}</p>
            {plant && <p><strong>Species reference:</strong> {plant.water_guidance} {source && <a href={source} target="_blank" rel="noreferrer">NC State Extension reference</a>}</p>}
          </div>
        </details>
      </article>
      <p className="pc-desk-lab-caption">The same care tool as the free check. No answers saved in this example.</p>
    </section>
  );
}
