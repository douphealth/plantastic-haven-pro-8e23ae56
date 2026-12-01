import { useEffect, useRef, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Scan, Loader2, ImagePlus, X, Leaf, BookOpen, ShieldCheck, ArrowRight } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import AppLayout from "@/components/shared/AppLayout";
import PDFExporter from "@/components/shared/PDFExporter";
import { readLicense, postApi } from "@/lib/proAccess";
import { useAuth } from "@/contexts/AuthContext";
import { WATER_INTERVALS, insertGardenPlant } from "@/lib/plantCare";
import { catalogSourceUrl, lookupCatalogPlant, matchCatalogPlant, toxicityLabel, type CatalogPlant } from "@/lib/plantCatalog";
import catalogRows from "@/data/plantCatalog.json";
import { normalizeIdentification, type Identification } from "@/lib/identification";

const resizeImage=(source:string,maxSide:number,quality:number)=>new Promise<string>((resolve,reject)=>{
  const photo=new Image();
  photo.onload=()=>{
    try {
      if(!photo.naturalWidth||!photo.naturalHeight||photo.naturalWidth*photo.naturalHeight>40_000_000)throw new Error("Choose a smaller photo.");
      const scale=Math.min(1,maxSide/Math.max(photo.naturalWidth,photo.naturalHeight));
      const canvas=document.createElement("canvas");
      canvas.width=Math.max(1,Math.round(photo.naturalWidth*scale));
      canvas.height=Math.max(1,Math.round(photo.naturalHeight*scale));
      const context=canvas.getContext("2d");
      if(!context)throw new Error("Could not prepare that photo.");
      context.fillStyle="#ffffff";context.fillRect(0,0,canvas.width,canvas.height);
      context.drawImage(photo,0,0,canvas.width,canvas.height);
      const encoded=canvas.toDataURL("image/jpeg",quality);
      if(!encoded.startsWith("data:image/jpeg;base64,")||encoded.length>1_800_000)throw new Error("The photo is too large after compression. Choose a smaller image.");
      resolve(encoded);
    }catch(error){reject(error)}
  };
  photo.onerror=()=>reject(new Error("Could not read that photo. Try a clear JPEG, PNG or WebP."));
  photo.src=source;
});
const fileToJpegDataUrl=async(file:File)=>{
  if(!["image/jpeg","image/png","image/webp"].includes(file.type))throw new Error("Use a JPEG, PNG or WebP photo.");
  if(file.size===0||file.size>8_000_000)throw new Error("Choose a non-empty photo under 8 MB.");
  const url=URL.createObjectURL(file);
  try{return await resizeImage(url,1024,0.72)}finally{URL.revokeObjectURL(url)}
};
const PlantIdentifier=()=>{
  const {user}=useAuth();
  const navigate=useNavigate();
  const {toast}=useToast();
  const [description,setDescription]=useState("");
  const [image,setImage]=useState("");
  const [result,setResult]=useState<Identification|null>(null);
  const [loading,setLoading]=useState(false);
  const [processing,setProcessing]=useState(false);
  const [saving,setSaving]=useState(false);
  const [error,setError]=useState("");
  const [intervalDays,setIntervalDays]=useState(7);
  const pending=useRef<AbortController|null>(null);
  const resultHeading=useRef<HTMLHeadingElement>(null);
  const busy=loading||processing||saving;
  const matched=result?(matchCatalogPlant(catalogRows as CatalogPlant[],result)||lookupCatalogPlant(result.name)):null;
  const source=matched?catalogSourceUrl(matched):undefined;
  useEffect(()=>()=>{pending.current?.abort();pending.current=null},[]);
  useEffect(()=>{if(result)resultHeading.current?.focus()},[result]);
  const onPhoto=async(file?:File)=>{
    if(!file||busy)return;
    setImage("");setResult(null);setError("");setProcessing(true);
    try{setImage(await fileToJpegDataUrl(file))}
    catch(e){setError(e instanceof Error?e.message:"The photo could not be prepared.")}
    finally{setProcessing(false)}
  };
  const identify=async()=>{
    if(busy||pending.current)return;
    if(!description.trim()&&!image){setError("Add a plant photo or a short description first.");return}
    const license=readLicense()?.license;
    if(!license){setError("Restore your Pro access in Settings before identifying a plant.");return}
    setError("");setResult(null);setLoading(true);
    const controller=new AbortController();pending.current=controller;
    const timeout=setTimeout(()=>controller.abort(),60000);
    try{
      const response=await postApi<unknown>("/api/identify",{license,description:description.trim(),image:image||undefined},{signal:controller.signal});
      if(pending.current!==controller)return;
      const parsed=normalizeIdentification(response.data);
      if(!parsed){
        setError(response.error||(controller.signal.aborted?"The request timed out. No automatic retry was made.":"We could not identify a plant from this input. Try a clear photo of its leaves and stems."));
        return;
      }
      const reference=matchCatalogPlant(catalogRows as CatalogPlant[],parsed);
      setIntervalDays(reference?.water_frequency_days||7);
      setResult(parsed);
    }catch{if(pending.current===controller)setError("Identification could not complete. Try again when ready.")}
    finally{clearTimeout(timeout);if(pending.current===controller){pending.current=null;setLoading(false)}}
  };
  const saveToGarden=async()=>{
    if(!result||saving||loading)return;
    setSaving(true);setError("");
    try{
      let photoUrl:string|undefined;
      if(image){try{photoUrl=await resizeImage(image,480,0.62)}catch{/* A garden record can still be saved without the photo. */}}
      const notes=[ "Unverified AI identification: "+result.name+(result.scientific_name?" ("+result.scientific_name+")":""),result.description,
        ...result.care_tips.map(t=>"AI suggestion: "+t),matched?.water_guidance?"Catalog care: "+matched.water_guidance:"",
        "Confirm the species before relying on care and toxicity information."].filter(Boolean).join("\n\n");
      const inserted=await insertGardenPlant({userId:user.id,nickname:result.name,location:"Indoor",notes,waterIntervalDays:intervalDays,plantId:matched?.id||null,photoUrl});
      if(inserted.error)throw new Error(inserted.error.message);
      toast({title:"Plant saved",description:image&&!photoUrl?"The record was saved without the photo.":"Your reminder and notes are in this browser."});
      navigate("/my-garden");
    }catch(e){setError(e instanceof Error?e.message:"The record could not be saved. Check browser storage.")}
    finally{setSaving(false)}
  };
  return <AppLayout><div className="max-w-6xl mx-auto space-y-6">
    <header className="ph-workspace-header"><p className="ph-eyebrow"><Scan className="h-4 w-4"/> Pro plant identifier</p><h1 className="font-heading text-3xl sm:text-5xl font-semibold mt-3">Meet your plant.</h1><p className="text-muted-foreground mt-3">Add a clear photo or describe the leaves, stems and growth habit. We'll suggest a likely identity and show a catalog reference when a match is available.</p></header>
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] items-start">
      <section className="ph-panel p-5 sm:p-7 space-y-5">
        <h2 className="font-heading text-xl font-bold">1. Add your plant</h2>
        <div className="rounded-2xl border-2 border-dashed border-primary/25 bg-accent/60 p-4 sm:p-6 text-center">
          {image?<div className="relative"><img src={image} alt="Your selected plant" className="mx-auto max-h-72 w-full object-contain rounded-xl"/><Button type="button" variant="outline" size="icon" className="absolute right-2 top-2 bg-background" aria-label="Remove photo" disabled={busy} onClick={()=>{setImage("");setResult(null);setError("")}}><X/></Button></div>:<><ImagePlus className="h-8 w-8 text-primary mx-auto"/><p className="font-semibold mt-3">Choose a plant photo</p><p className="text-xs text-muted-foreground mt-2">JPEG, PNG or WebP · up to 8 MB</p></>}
          <label className="mt-4 block text-sm font-medium text-left">Plant photo<input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} className="mt-2 block w-full text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-accent file:px-3 file:py-2 file:text-accent-foreground file:font-semibold" onChange={event=>{const file=event.target.files?.[0];event.target.value="";void onPhoto(file)}}/></label>
          {processing&&<p role="status" className="mt-3 text-sm text-muted-foreground">Preparing photo…</p>}
        </div>
        <label className="block text-sm font-semibold">Description (optional if you add a photo)<textarea value={description} disabled={busy} onChange={e=>{setDescription(e.target.value);setResult(null);setError("")}} maxLength={2000} rows={5} placeholder="Example: thick green leaves with yellow edges, upright growth, no visible flowers" className="block w-full mt-2 rounded-xl bg-background border border-input p-3 text-sm font-normal"/></label>
        <div className="text-right text-xs text-muted-foreground">{description.length}/2000 characters</div>
        <Button type="button" disabled={busy||(!image&&!description.trim())} onClick={identify} className="w-full min-h-12 rounded-xl" aria-busy={loading}>{loading?<><Loader2 className="animate-spin"/>Identifying…</>:<><Scan/>Identify plant</>}</Button>
        <p className="text-xs text-muted-foreground leading-relaxed">Submitted photos and descriptions are sent to the identification service. Avoid including people or personal information. Pro requests are limited; no automatic retries are made. <Link to="/privacy" className="text-primary underline">Privacy</Link></p>
      </section>
      <section className="ph-panel p-5 sm:p-7 min-w-0">
        <h2 className="font-heading text-xl font-bold mb-4">2. Review the suggestion</h2>
        {error&&<div role="alert" className="rounded-xl border border-destructive/40 bg-destructive/5 p-4 text-sm text-foreground mb-4">{error}</div>}
        {loading?<div role="status" className="py-12 text-center"><Loader2 className="h-7 w-7 animate-spin mx-auto text-primary"/><p className="mt-3 text-sm text-muted-foreground">Comparing your photo or description. This is a best-effort identification.</p></div>:!result?<div className="rounded-2xl border border-border bg-accent/50 p-7 text-center"><Leaf className="mx-auto h-9 w-9 text-primary"/><p className="mt-4 font-medium">Your result will appear here.</p><p className="mt-2 text-sm text-muted-foreground">For a useful suggestion, show the full plant and distinctive leaf details.</p></div>:<div className="space-y-5">
          <div className="rounded-xl bg-accent p-4"><p className="text-xs uppercase tracking-wide text-accent-foreground font-bold">Possible identity · not confirmed</p><h3 ref={resultHeading} tabIndex={-1} className="font-heading text-2xl font-bold mt-2 text-foreground break-words">{result.name}</h3>{result.scientific_name&&<p className="italic text-sm text-muted-foreground mt-1">{result.scientific_name}</p>}</div>
          {result.description&&<p className="text-sm leading-relaxed text-muted-foreground">{result.description}</p>}
          {matched?<div className="border border-border rounded-xl p-4 space-y-2"><p className="text-sm font-bold flex items-center gap-2 text-primary"><BookOpen className="h-4 w-4"/> Catalog reference</p><p className="font-semibold">{matched.name} · {matched.scientific_name}</p><p className="text-sm"><strong>Water:</strong> {matched.water_guidance||"Not recorded"}</p><p className="text-sm"><strong>Light:</strong> {matched.light_needs}</p><p className="text-xs text-muted-foreground">{toxicityLabel(matched)}</p>{source&&<a className="text-sm text-primary font-semibold underline" href={source} target="_blank" rel="noopener noreferrer">NC State Extension reference</a>}</div>:<div className="rounded-xl border border-border p-4 text-sm text-muted-foreground">No exact catalog match. Care and toxicity have not been verified. Confirm the species with another reliable source before acting.</div>}
          {result.care_tips.length>0&&<div><h4 className="font-semibold text-sm mb-2">AI suggestions — verify before following</h4><ul className="list-disc pl-5 text-sm text-muted-foreground space-y-2">{result.care_tips.map((tip,i)=><li key={i}>{tip}</li>)}</ul></div>}
          <div className="flex items-start gap-2 text-xs text-muted-foreground"><ShieldCheck className="h-4 w-4 shrink-0 text-primary"/>The scanner does not measure plant health or confirm whether a plant is safe for pets or children.</div>
          <div className="border-t border-border pt-4 space-y-3">
            <label className="block font-semibold text-sm">Moisture check reminder<select disabled={saving} value={intervalDays} onChange={e=>setIntervalDays(Number(e.target.value))} className="block mt-2 w-full border border-input rounded-xl bg-background p-3 text-sm font-normal">{WATER_INTERVALS.map(d=><option key={d} value={d}>Every {d} days</option>)}</select></label>
            <p className="text-xs text-muted-foreground">Reminder only: water when the plant needs it, not automatically on this date.</p>
            <Button className="w-full min-h-12 rounded-xl" type="button" disabled={busy} onClick={saveToGarden}>{saving?"Saving…":"Save suggestion to my garden"}<ArrowRight/></Button>
            <PDFExporter plant={{nickname:result.name,scientific_name:result.scientific_name,health_score:null,plants:matched,identificationUnverified:true,care_tips:result.care_tips,notes:result.description}} triggerText="Print identification report" variant="outline"/>
          </div>
        </div>}
      </section>
    </div>
  </div></AppLayout>;
};
export default PlantIdentifier;
