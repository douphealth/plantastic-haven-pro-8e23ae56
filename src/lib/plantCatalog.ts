import catalogRows from "@/data/plantCatalog.json";

export type CatalogPlant = {
  id: string;
  name: string;
  scientific_name: string | null;
  common_names: string[] | null;
  light_needs: string;
  water_frequency_days: number | null;
  water_guidance: string | null;
  care_source: string | null;
  toxicity_pets: boolean | null;
  toxicity_children: boolean | null;
  humidity: string | null;
  description: string | null;
  care_difficulty: string;
};
const normalizeName=(value: string)=>value.toLowerCase().replace(/[-–—]/g," ").replace(/[’']/g,"").replace(/\s+/g," ").trim();
const nameParts=(name:string)=>[name,...name.split(/[()]/)].map(normalizeName).filter(Boolean);

export function matchCatalogPlant(
  catalog: CatalogPlant[],
  candidate: { name?: string | null; scientific_name?: string | null }
): CatalogPlant | null {
  const scientific=normalizeName(candidate.scientific_name||"");
  if(scientific){
    const exact=catalog.find(p=>p.scientific_name&&normalizeName(p.scientific_name)===scientific);
    if(exact)return exact;
  }
  const parts=nameParts(candidate.name||"");
  if(!parts.length)return null;
  const matches=catalog.filter(p=>[p.name,p.scientific_name||"",...(p.common_names||[])].some(n=>parts.includes(normalizeName(n))));
  return matches.length===1?matches[0]:null;
}
export function lookupCatalogPlant(name:string):CatalogPlant|null {
  return matchCatalogPlant(catalogRows as CatalogPlant[],{name});
}
export function catalogSourceUrl(plant:Pick<CatalogPlant,"care_source">):string|undefined {
  return plant.care_source?.match(/https:\/\/plants\.ces\.ncsu\.edu\/plants\/[a-z0-9-]+\//i)?.[0];
}
export function toxicityLabel(plant: Pick<CatalogPlant, "toxicity_pets" | "toxicity_children">): string {
  const parts: string[] = [];
  if (plant.toxicity_pets) parts.push("listed as a problem for pets");
  if (plant.toxicity_children) parts.push("listed as poisonous to people");
  if (parts.length === 0) {
    return "No positive toxicity listing is recorded here. This does not establish that the plant is safe to eat.";
  }
  return `The cited source marks this plant as ${parts.join(" and ")}.`;
}

/** Search existing reference records, not generated diagnoses. */
export function searchCatalogPlants(query: string): CatalogPlant[] {
  const terms = normalizeName(query).split(" ").filter(Boolean);
  return (catalogRows as CatalogPlant[]).filter(plant => {
    const haystack = normalizeName([plant.name, plant.scientific_name || "", ...(plant.common_names || [])].join(" "));
    return terms.every(term => haystack.includes(term));
  });
}
