import { useRef } from "react";
import { Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useReactToPrint } from "react-to-print";
import { useToast } from "@/hooks/use-toast";
import { healthLabel } from "@/lib/gardenOverview";
import { toxicityLabel, type CatalogPlant } from "@/lib/plantCatalog";
import { PRINT_STYLE, reportTitle, displayDate } from "./printStyles";

export interface PDFPlantData {
  nickname: string;
  scientific_name?: string | null;
  location?: string | null;
  room?: string | null;
  health_score?: number | null;
  last_watered?: string | null;
  last_checked?: string | null;
  next_water_date?: string | null;
  notes?: string | null;
  difficulty?: string | null;
  light?: string | null;
  water?: string | null;
  toxicity?: string | null;
  care_tips?: string[];
  plants?: CatalogPlant | null;
  identificationUnverified?: boolean;
}
interface PDFExporterProps {
  plant: PDFPlantData;
  journalEntries?: Array<{note:string;created_at:string;milestone_type?:string}>;
  triggerText?: string;
  variant?: "primary" | "outline" | "hero" | "ghost" | "gold";
  size?: "default" | "sm" | "lg" | "icon";
}
const PDFExporter=({plant,journalEntries=[],triggerText="Print care guide",variant="hero",size="default"}:PDFExporterProps)=>{
  const report=useRef<HTMLElement>(null);
  const {toast}=useToast();
  const print=useReactToPrint({contentRef:report,documentTitle:()=>reportTitle(plant.nickname),pageStyle:PRINT_STYLE,
    onPrintError:()=>toast({title:"Print preview unavailable",description:"Try again in a browser that supports printing or Save as PDF.",variant:"destructive"})
  });
  const species=plant.plants;
  const light=species?.light_needs || plant.light || "Not recorded. Confirm the plant identity.";
  const water=species?.water_guidance || plant.water || "Check root-zone moisture and confirm the species before watering.";
  const toxicity=species?toxicityLabel(species):plant.toxicity||"Not verified. Keep unknown plants away from children and pets until identified.";
  const tips=Array.isArray(plant.care_tips)?plant.care_tips.filter(t=>typeof t==="string"&&t.trim()):[];
  return <>
    <Button type="button" variant={variant==="primary"?"hero":variant} size={size} onClick={()=>print()} className="rounded-xl whitespace-normal" aria-label={triggerText} title={size==="icon"?triggerText:undefined}><Printer aria-hidden="true"/>{size!=="icon"&&triggerText}</Button>
    <div style={{display:"none"}}>
      <article ref={report} className="ph-print" style={{padding:24,fontSize:13,lineHeight:1.55}}>
        <header style={{borderBottom:"3px solid #285942",paddingBottom:18,marginBottom:20}}>
          <p style={{fontSize:10,fontWeight:700,letterSpacing:2,color:"#285942"}}>PLANTASTICHAVEN / PROCARE</p>
          <h1 style={{fontSize:30,margin:"10px 0 0",lineHeight:1.1}}>{plant.nickname}</h1>
          <p style={{fontSize:14,color:"#5a6c61",marginTop:8}}>{species?.scientific_name||plant.scientific_name||"Plant identity not confirmed"}</p>
          <p style={{fontSize:12,color:"#5a6c61"}}>{plant.identificationUnverified?"AI identification suggestion — not a confirmed species or health diagnosis":"Garden care report"} · {new Date().toLocaleDateString()}</p>
        </header>
        <section className="ph-print-section" style={{padding:16,background:"#f2f6f1",border:"1px solid #d6e2d5",borderRadius:10,marginBottom:16}}>
          <h2 style={{fontSize:20,margin:"0 0 10px"}}>Care record</h2>
          <dl style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>
            {[
              ["Location",[plant.location,plant.room].filter(Boolean).join(" · ")||"Not recorded"],
              ["Your health observation",healthLabel(plant.health_score)],
              ["Last recorded watering",displayDate(plant.last_watered)],
              ["Last moisture check",displayDate(plant.last_checked)],
              ["Next moisture check",displayDate(plant.next_water_date)]
            ].map(([label,value])=><div key={label}><dt style={{fontSize:11,color:"#526458"}}>{label}</dt><dd style={{fontWeight:600,margin:0}}>{value}</dd></div>)}
          </dl>
        </section>
        <section style={{marginBottom:16}}>
          <h2 style={{fontSize:22,marginBottom:8}}>Care reference</h2>
          {[
            ["Light",light],["Water",water],["Toxicity",toxicity]
          ].map(([label,value])=><div className="ph-print-row" key={label} style={{padding:"10px 0",borderBottom:"1px solid #d6e2d5"}}><h3 style={{fontSize:14,margin:0,color:"#285942"}}>{label}</h3><p style={{margin:"4px 0"}}>{value}</p></div>)}
          <p style={{fontSize:11,color:"#526458",marginTop:8}}>Check soil moisture before watering. Dates are reminders, not instructions. {species?.care_source||"Confirm the plant identity and reference information before acting."}</p>
        </section>
        {tips.length>0&&<section style={{marginBottom:16}}><h2 style={{fontSize:20}}>Suggested care steps</h2><p style={{fontSize:11,color:"#526458"}}>{plant.identificationUnverified?"Unverified AI suggestions; compare them with the catalog or another reliable source.":"Notes supplied for this report."}</p><ul style={{paddingLeft:20}}>{tips.map((tip,i)=><li className="ph-print-row" key={i} style={{marginBottom:6}}>{tip}</li>)}</ul></section>}
        {plant.notes&&<section style={{marginBottom:16}}><h2 style={{fontSize:20}}>Notes</h2><p style={{whiteSpace:"pre-wrap"}}>{plant.notes}</p></section>}
        {journalEntries.length>0&&<section style={{marginBottom:20}}><h2 style={{fontSize:20}}>Recent journal entries</h2>{journalEntries.slice(0,10).map((entry,i)=><div className="ph-print-row" key={i} style={{padding:"8px 0",borderBottom:"1px solid #d6e2d5"}}><p style={{fontSize:11,color:"#526458"}}>{displayDate(entry.created_at)} · {entry.milestone_type||"Observation"}</p><p style={{whiteSpace:"pre-wrap"}}>{entry.note}</p></div>)}{journalEntries.length>10&&<p style={{fontSize:11,color:"#526458"}}>Showing 10 recent entries.</p>}</section>}
        <section className="ph-print-section" style={{border:"1.5px dashed #7e9a85",borderRadius:8,padding:15,marginTop:24}}>
          <p style={{fontSize:10,color:"#526458",letterSpacing:1}}>OPTIONAL PRINTABLE POT LABEL</p>
          <h2 style={{fontSize:20,margin:"5px 0"}}>{plant.nickname}</h2>
          <p style={{fontSize:12}}>{species?.scientific_name||plant.scientific_name||"Unconfirmed identity"} · {plant.identificationUnverified?"Verify identification":healthLabel(plant.health_score)}</p>
          <p style={{fontSize:11}}>Moisture check: {displayDate(plant.next_water_date)} · Water only when needed.</p>
        </section>
        <footer style={{marginTop:20,borderTop:"1px solid #d6e2d5",paddingTop:10,fontSize:10,color:"#526458"}}>PlantasticHaven ProCare · Personal gardening reference · procare.plantastichaven.com</footer>
      </article>
    </div>
  </>;
};
export { PDFExporter };
export default PDFExporter;
