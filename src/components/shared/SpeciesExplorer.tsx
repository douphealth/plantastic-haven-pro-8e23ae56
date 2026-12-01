import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, BookOpen, Droplets, Leaf, Search, ShieldCheck, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { catalogSourceUrl, searchCatalogPlants, toxicityLabel } from "@/lib/plantCatalog";

export default function SpeciesExplorer() {
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState("");
  const rows = useMemo(() => searchCatalogPlants(query), [query]);
  const selected = rows.find(plant => plant.id === selectedId) || rows[0];
  const source = selected ? catalogSourceUrl(selected) : undefined;
  return <section id="species-library" aria-labelledby="species-library-heading" className="mb-12 rounded-[1.75rem] border border-border bg-card p-5 sm:p-8 shadow-sm">
    <div className="max-w-2xl"><p className="ph-eyebrow"><BookOpen className="h-4 w-4" aria-hidden="true"/> Species reference library</p>
      <h2 id="species-library-heading" className="font-heading font-bold text-3xl sm:text-4xl mt-3">Know the plant. Care for its needs.</h2>
      <p className="text-sm text-muted-foreground mt-3 leading-relaxed">Explore watering, light, humidity and safety information from the existing reference catalog. Check the linked source and confirm the species before applying advice.</p>
    </div>
    <div className="mt-7 grid gap-5 md:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
      <div className="min-w-0">
        <label htmlFor="species-search" className="block text-sm font-semibold mb-2">Find a plant by common or scientific name</label>
        <div className="relative"><Search className="absolute left-3 top-3.5 h-5 w-5 text-muted-foreground pointer-events-none" aria-hidden="true"/>
          <Input id="species-search" type="search" value={query} onChange={event=>setQuery(event.target.value)} placeholder="e.g. Pothos or Monstera" className="min-h-12 rounded-xl pl-10" maxLength={120}/>
        </div>
        <p role="status" className="text-xs text-muted-foreground mt-2">{rows.length} reference {rows.length===1?"record":"records"}</p>
        <div role="group" aria-label="Matching species" className="mt-3 max-h-80 overflow-y-auto space-y-2 pr-1">
          {rows.map(plant=><button type="button" key={plant.id} aria-pressed={selected?.id===plant.id} onClick={()=>setSelectedId(plant.id)} className={"w-full text-left rounded-xl border p-3 text-sm transition-colors "+(selected?.id===plant.id?"bg-accent text-accent-foreground border-primary/40":"bg-background border-border hover:border-primary/40")}>
            <span className="block font-semibold break-words">{plant.name}</span><span className="block text-xs mt-1 italic break-words">{plant.scientific_name}</span>
          </button>)}
          {!rows.length&&<div className="rounded-xl bg-muted/50 p-4 text-sm text-muted-foreground">No matching reference. Try a different name, or start the assessment with an unknown plant.</div>}
        </div>
      </div>
      <article aria-label="Selected species care reference" className="min-w-0 rounded-2xl border border-border bg-background p-5 sm:p-6">
        {!selected?<div className="space-y-4"><Leaf className="h-8 w-8 text-primary"/><h3 className="font-heading text-xl font-semibold">No reference selected</h3><Button asChild><Link to="/diagnose">Start a plant check <ArrowRight/></Link></Button></div>:<>
          <p className="text-xs font-semibold uppercase tracking-wider text-primary">Reference profile</p>
          <h3 className="font-heading text-2xl sm:text-3xl font-bold mt-2 break-words">{selected.name}</h3>
          <p className="italic text-sm text-muted-foreground mt-1">{selected.scientific_name}</p>
          <dl className="mt-5 space-y-3">{[{label:"Watering",value:selected.water_guidance,Icon:Droplets},{label:"Light",value:selected.light_needs,Icon:Sun},{label:"Humidity",value:selected.humidity,Icon:Leaf}].map(({label,value,Icon})=><div key={label} className="border-b border-border pb-3"><dt className="flex items-center gap-2 font-semibold text-sm"><Icon className="h-4 w-4 text-primary" aria-hidden="true"/>{label}</dt><dd className="mt-2 text-sm text-muted-foreground leading-relaxed">{value||"Not recorded in the catalog."}</dd></div>)}</dl>
          <div className="mt-4 rounded-xl bg-accent p-4 text-accent-foreground"><p className="font-semibold text-sm flex items-center gap-2"><ShieldCheck className="h-4 w-4" aria-hidden="true"/> Safety note</p><p className="text-sm leading-relaxed mt-2">{toxicityLabel(selected)}</p></div>
          {source&&<a href={source} target="_blank" rel="noreferrer" className="mt-4 inline-flex gap-2 items-center text-primary font-semibold text-sm underline underline-offset-4">NC State Extension reference <ArrowRight className="h-4 w-4" aria-hidden="true"/></a>}
          <Button asChild className="w-full rounded-full min-h-12 mt-5"><Link to={"/diagnose?plant="+encodeURIComponent(selected.scientific_name||selected.name)}>Check this plant <ArrowRight aria-hidden="true"/></Link></Button>
        </>}
      </article>
    </div>
  </section>;
}
