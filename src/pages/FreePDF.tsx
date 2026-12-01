import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Printer, ArrowRight, Leaf, Check, FileText } from "lucide-react";
import { useReactToPrint } from "react-to-print";
import { buildCarePlan, readStoredCarePlan } from "@/lib/diagnosis";
import { lookupCatalogPlant, toxicityLabel } from "@/lib/plantCatalog";
import { PRINT_STYLE, reportTitle } from "@/components/shared/printStyles";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/use-toast";
const palettes=[{name:"Forest",color:"#285942",light:"#eff5ef"},{name:"Warm clay",color:"#94543a",light:"#faf1ec"},{name:"Ocean",color:"#245c85",light:"#edf4fa"},{name:"Plum",color:"#8a4167",light:"#faf0f5"}] as const;
const FreePDF=()=>{
  const [{plan,sample}]=useState(()=>{
    const saved=readStoredCarePlan();
    if(saved)return {plan:saved,sample:false};
    return {sample:true,plan:{...buildCarePlan({plantName:"Monstera deliciosa",mainProblem:"Yellowing leaves",lightLevel:"Bright indirect",wateringFrequency:"Once a week (regularly)",potDrainage:"Has drainage holes",soilMoisture:"Always soggy, wet, or muddy",experienceLevel:"Complete Beginner"}),reportId:"PH-SAMPLE"}};
  });
  const [paletteIndex,setPaletteIndex]=useState(0);
  const [notes,setNotes]=useState("");
  const ref=useRef<HTMLElement>(null);
  const {toast}=useToast();
  const palette=palettes[paletteIndex];
  const species=lookupCatalogPlant(plan.plantName);
  const print=useReactToPrint({contentRef:ref,documentTitle:()=>reportTitle(plan.plantName,sample?"sample-care-guide":"rescue-plan"),pageStyle:PRINT_STYLE,onPrintError:()=>toast({title:"Print preview unavailable",description:"Try printing from a desktop browser or choose Save as PDF in the print dialog.",variant:"destructive"})});
  return <div className="min-h-screen flex flex-col bg-background"><Navbar/><main id="main-content" className="flex-1 pt-24 pb-16">
    <div className="mx-auto max-w-7xl px-4 sm:px-7">
      <header className="mb-8 ph-workspace-header"><p className="ph-eyebrow"><FileText className="h-4 w-4"/> Printable report</p><h1 className="font-heading text-3xl sm:text-5xl font-semibold mt-3">Take your care plan offline.</h1><p className="text-muted-foreground mt-3">Customize a plant rescue guide, print it, or use your browser's Save as PDF option. No email or account needed.</p></header>
      {sample&&<div role="status" className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 border border-primary/20 rounded-xl bg-accent"><p className="text-sm text-accent-foreground"><strong>Sample guide.</strong> Complete the free assessment for a report tailored to your own answers.</p><Button asChild size="sm"><Link to="/diagnose">Start plant check <ArrowRight/></Link></Button></div>}
      <div className="grid gap-6 lg:grid-cols-[minmax(230px,0.65fr)_minmax(0,1.35fr)] items-start">
        <aside className="ph-panel p-5 space-y-5">
          <div><h2 className="font-heading text-xl font-bold">Customize your guide</h2><p className="text-sm text-muted-foreground mt-1">The preview updates as you make changes.</p></div>
          <fieldset><legend className="text-sm font-semibold mb-3">Accent color</legend><div className="grid grid-cols-2 gap-2">
            {palettes.map((p,i)=><button type="button" key={p.name} aria-pressed={paletteIndex===i} onClick={()=>setPaletteIndex(i)} className={"rounded-xl p-3 border flex items-center gap-2 text-sm text-left "+(paletteIndex===i?"border-primary bg-accent":"border-border")}><span className="h-5 w-5 shrink-0 rounded-full" style={{background:p.color}}/>{p.name}{paletteIndex===i&&<Check className="h-3 w-3 ml-auto"/>}</button>)}
          </div></fieldset>
          <label className="block text-sm font-semibold">Your notes <textarea value={notes} onChange={e=>setNotes(e.target.value)} maxLength={2000} placeholder="Recent changes, observations, or care notes…" rows={5} className="mt-2 block w-full bg-background rounded-xl border border-input p-3 text-sm font-normal"/></label>
          <p className="text-xs text-muted-foreground">{notes.length}/2000 characters</p>
          <Button type="button" className="w-full min-h-12 rounded-xl" onClick={()=>print()}><Printer/> Print / Save as PDF</Button>
          <p className="text-xs text-muted-foreground leading-relaxed">The PDF is produced by your browser, not uploaded. Select Save as PDF in the print dialog if available.</p>
          <Link to={sample?"/diagnose":"/care-plan"} className="block text-sm font-semibold text-primary hover:underline">{sample?"Create my own plan":"Return to my checklist"}</Link>
        </aside>
        <section aria-label="Report preview" className="ph-report-preview min-w-0 border border-border rounded-2xl p-3 sm:p-6">
          <div className="flex flex-wrap justify-between gap-2 mb-4 text-xs text-muted-foreground"><span className="font-semibold uppercase tracking-wide">Live preview</span><span>Print-friendly layout · flows across pages</span></div>
          <article ref={ref} className="ph-print bg-white rounded-xl shadow-sm p-5 sm:p-8 lg:p-10" style={{fontFamily:"Arial, Helvetica, sans-serif",fontSize:13,lineHeight:1.55,color:"#23332b",overflowWrap:"anywhere"}}>
            <header style={{borderBottom:"3px solid "+palette.color,paddingBottom:16,marginBottom:20}}>
              <p style={{color:palette.color,fontWeight:700,fontSize:10,letterSpacing:2}}>PLANTASTICHAVEN / PROCARE</p>
              <h2 style={{fontFamily:"Georgia, serif",fontSize:30,lineHeight:1.15,marginTop:10}}>{plan.plantName}</h2>
              <p style={{fontSize:14,color:"#526458",marginTop:5}}>{sample?"Example seven-day rescue plan":"Your seven-day rescue plan"}</p>
              <p style={{fontSize:11,color:"#526458",marginTop:8}}>Report {plan.reportId} · {plan.date}</p>
            </header>
            <section className="ph-print-section" style={{background:palette.light,borderLeft:"4px solid "+palette.color,padding:15,borderRadius:6,marginBottom:20}}>
              <h3 style={{fontFamily:"Georgia, serif",fontSize:20,marginBottom:6}}>What to check today</h3><p>{plan.whatToDoToday}</p>
            </section>
            <section style={{marginBottom:20}}><h3 style={{fontFamily:"Georgia, serif",fontSize:21,color:palette.color,marginBottom:7}}>{plan.title}</h3><p>{plan.description}</p><p style={{fontSize:11,color:"#526458",marginTop:8}}>Based on questionnaire answers, not a confirmed diagnosis. Verify the signs before treatment.</p></section>
            <section style={{marginBottom:22}}><h3 style={{fontFamily:"Georgia, serif",fontSize:21,color:palette.color,marginBottom:7}}>Seven-day rescue checklist</h3>
              {plan.rescueDays.map((day,i)=><div className="ph-print-row" key={i} style={{display:"flex",gap:10,padding:"10px 0",borderBottom:"1px solid #dce5dc"}}><span aria-hidden="true" style={{flexShrink:0,width:16,height:16,border:"1px solid "+palette.color,marginTop:3,textAlign:"center",fontSize:12}}>{plan.checklistState[i]?"✓":""}</span><div><strong>Day {i+1}</strong><p style={{marginTop:3}}>{day}</p></div></div>)}
            </section>
            <section style={{marginBottom:20}}><h3 style={{fontFamily:"Georgia, serif",fontSize:21,color:palette.color}}>Growing conditions</h3>{[["Water",plan.wateringAdvice],["Light",plan.lightAdvice],["Soil and container",plan.soilPotAdvice]].map(([label,value])=><div className="ph-print-row" key={label} style={{padding:"9px 0",borderBottom:"1px solid #dce5dc"}}><strong>{label}</strong><p style={{marginTop:4}}>{value}</p></div>)}</section>
            {species&&<section className="ph-print-section" style={{background:palette.light,padding:15,borderRadius:6,marginBottom:20}}><h3 style={{fontFamily:"Georgia, serif",fontSize:19,color:palette.color}}>Catalog care for {species.name}</h3><p style={{fontStyle:"italic"}}>{species.scientific_name}</p><p style={{marginTop:7}}><strong>Water:</strong> {species.water_guidance||"Not recorded."}</p><p><strong>Light:</strong> {species.light_needs}</p><p style={{marginTop:7}}>{toxicityLabel(species)}</p><p style={{fontSize:10,color:"#526458",marginTop:6}}>{species.care_source}</p></section>}
            {plan.mistakes.length>0&&<section style={{marginBottom:20}}><h3 style={{fontFamily:"Georgia, serif",fontSize:20,color:palette.color}}>Mistakes to avoid</h3><ul style={{paddingLeft:20,marginTop:8,listStyleType:"disc"}}>{plan.mistakes.map((m,i)=><li className="ph-print-row" key={i} style={{marginBottom:5}}>{m}</li>)}</ul></section>}
            <section className="ph-print-section" style={{marginTop:22,marginBottom:20}}><h3 style={{fontFamily:"Georgia, serif",fontSize:21,color:palette.color}}>Four-week observation tracker</h3><p style={{fontSize:11,color:"#526458",margin:"5px 0 12px"}}>Mark days when you inspect the plant. These are check boxes, not scheduled watering days. Record watering only when actually needed.</p><div style={{display:"grid",gridTemplateColumns:"repeat(7,minmax(0,1fr))",gap:5}}>{Array.from({length:28},(_,i)=><div key={i} style={{border:"1px solid #cbd8cc",padding:"7px 2px",textAlign:"center",borderRadius:4,fontSize:10}}>{i+1}<div style={{width:12,height:12,border:"1px solid "+palette.color,margin:"5px auto 0"}}/></div>)}</div></section>
            <section style={{marginBottom:20}}><h3 style={{fontFamily:"Georgia, serif",fontSize:20,color:palette.color}}>My observations</h3>{notes&&<p style={{whiteSpace:"pre-wrap",marginTop:8}}>{notes}</p>}{Array.from({length:4},(_,i)=><div key={i} style={{borderBottom:"1px solid #dce5dc",height:26}}/>)}</section>
            <footer style={{borderTop:"1px solid #dce5dc",paddingTop:12,fontSize:10,color:"#526458",display:"flex",justifyContent:"space-between",gap:8}}><span>PlantasticHaven · Personal care reference</span><span>procare.plantastichaven.com</span></footer>
          </article>
        </section>
      </div>
      <div className="mt-8 flex gap-3 items-center text-sm text-muted-foreground"><Leaf className="h-5 w-5 shrink-0 text-primary"/>The report is guidance for observation and care, not a guarantee of recovery.</div>
    </div>
  </main><Footer/></div>
};
export default FreePDF;
