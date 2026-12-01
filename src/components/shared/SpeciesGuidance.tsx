import { BookOpen } from "lucide-react";
import { catalogSourceUrl, lookupCatalogPlant, toxicityLabel } from "@/lib/plantCatalog";
const SpeciesGuidance=({name}:{name:string})=>{
  const plant=lookupCatalogPlant(name);
  if(!plant)return <section className="ph-panel p-5 text-sm text-muted-foreground"><h3 className="font-heading font-bold text-foreground mb-2">Species not verified</h3><p>We could not match this name to the current care catalog. The assessment uses your answers; confirm the plant's identity before following species-specific instructions.</p></section>;
  const source=catalogSourceUrl(plant);
  return <section className="ph-panel p-5 sm:p-6 space-y-3">
    <div className="flex items-center gap-2 text-primary font-semibold text-sm"><BookOpen className="h-5 w-5" aria-hidden="true"/> Catalog reference</div>
    <h3 className="font-heading text-xl font-bold">{plant.name}{plant.scientific_name&&<span className="block text-sm italic text-muted-foreground font-normal mt-1">{plant.scientific_name}</span>}</h3>
    <p className="text-sm text-muted-foreground">Typical care for the name you selected, not confirmation of the plant's identity. Follow the immediate assessment first if the plant is stressed.</p>
    <div className="grid gap-3 sm:grid-cols-2 text-sm"><div className="rounded-xl bg-muted/50 p-4"><h4 className="font-semibold mb-1">Water</h4><p>{plant.water_guidance||"No species-specific guidance recorded."}</p></div><div className="rounded-xl bg-muted/50 p-4"><h4 className="font-semibold mb-1">Light</h4><p>{plant.light_needs}</p></div></div>
    <p className="text-xs leading-relaxed text-muted-foreground">{toxicityLabel(plant)}</p>
    {source&&<a href={source} target="_blank" rel="noopener noreferrer" className="text-sm font-semibold text-primary hover:underline">NC State Extension plant reference</a>}
  </section>;
};
export default SpeciesGuidance;
