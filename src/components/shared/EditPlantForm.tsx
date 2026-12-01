import { useEffect,useState } from "react";
import { db } from "@/lib/localDb";
import { clampWaterInterval, updateGardenPlant } from "@/lib/plantCare";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { CatalogPlant } from "@/lib/plantCatalog";
type EditablePlant={id:string;nickname:string;location?:string|null;room?:string|null;notes?:string|null;water_interval_days?:number;plant_id?:string|null};
export default function EditPlantForm({plant,onCancel,onSaved}:{plant:EditablePlant;onCancel:()=>void;onSaved:()=>void|Promise<void>}){
  const [catalog,setCatalog]=useState<CatalogPlant[]>([]);
  const [nickname,setNickname]=useState(plant.nickname);
  const [location,setLocation]=useState(plant.location||"Indoor");
  const [room,setRoom]=useState(plant.room||"");
  const [notes,setNotes]=useState(plant.notes||"");
  const [plantId,setPlantId]=useState(plant.plant_id||"");
  const [interval,setInterval]=useState(clampWaterInterval(plant.water_interval_days));
  const [reschedule,setReschedule]=useState(false);
  const [saving,setSaving]=useState(false);
  const [error,setError]=useState("");
  useEffect(()=>{let active=true;db.from("plants").select("*").order("name").then(r=>{if(active)setCatalog(r.data||[])});return()=>{active=false}},[]);
  const submit=async(e:React.FormEvent)=>{
    e.preventDefault();if(saving)return;setSaving(true);setError("");
    try{const r=await updateGardenPlant(plant.id,{nickname,location,room,notes,intervalDays:interval,plantId:plantId||null,reschedule});if(r.error)throw new Error(r.error.message);await onSaved();}
    catch(error){setError(error instanceof Error?error.message:"Could not save your changes.")}
    finally{setSaving(false)}
  };
  return <form onSubmit={submit} className="ph-panel p-5 space-y-4">
    <h2 className="font-heading text-xl font-bold">Edit plant details</h2>
    <div className="grid gap-3 sm:grid-cols-2">
      <label className="text-sm font-semibold">Plant name<Input value={nickname} maxLength={180} required onChange={e=>setNickname(e.target.value)} className="mt-1"/></label>
      <label className="text-sm font-semibold">Location<Input value={location} maxLength={160} onChange={e=>setLocation(e.target.value)} className="mt-1"/></label>
      <label className="text-sm font-semibold">Room<Input value={room} maxLength={180} onChange={e=>setRoom(e.target.value)} className="mt-1"/></label>
      <label className="text-sm font-semibold">Catalog species<select value={plantId} onChange={e=>setPlantId(e.target.value)} className="mt-1 h-10 w-full rounded-md border border-input bg-background px-2"><option value="">Not confirmed / not in catalog</option>{plantId&&!catalog.some(p=>p.id===plantId)&&<option value={plantId}>Existing catalog reference</option>}{catalog.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
      <label className="text-sm font-semibold">Routine check interval (days)<Input type="number" value={interval} min={1} max={60} required onChange={e=>setInterval(Number(e.target.value))} className="mt-1"/></label>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={reschedule} onChange={e=>setReschedule(e.target.checked)}/> Schedule next check from today</label>
    </div>
    <label className="block text-sm font-semibold">Notes<textarea value={notes} onChange={e=>setNotes(e.target.value)} maxLength={24000} rows={5} className="mt-1 w-full rounded-lg border border-input bg-background p-3 font-normal"/></label>
    <p className="text-xs text-muted-foreground">Editing does not change the last watering or observation. The existing next check is preserved unless you choose to reschedule.</p>
    {error&&<p role="alert" className="text-sm text-destructive">{error}</p>}
    <div className="flex flex-wrap gap-2"><Button type="submit" disabled={saving}>{saving?"Saving…":"Save changes"}</Button><Button type="button" variant="outline" disabled={saving} onClick={onCancel}>Cancel</Button></div>
  </form>
}
