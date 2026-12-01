import { useState } from "react";
import { Droplets, CalendarClock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { recordMoistureCheck, recordWatering } from "@/lib/plantCare";
import { useToast } from "@/hooks/use-toast";
export default function MoistureCheckActions({id,interval=7,onSaved}:{id:string;interval?:number;onSaved:()=>void|Promise<void>}){
  const [busy,setBusy]=useState(false);
  const [days,setDays]=useState(2);
  const {toast}=useToast();
  const act=async(watered:boolean)=>{
    if(busy)return;
    setBusy(true);
    try{
      const result=watered?await recordWatering(id,interval):await recordMoistureCheck(id,days);
      if(result.error)throw new Error(result.error.message);
      await onSaved();
      toast({title:watered?"Watering recorded":"Moisture check recorded",description:watered?"Next check scheduled.":`Check again in ${days} day(s). No watering was recorded.`});
    }catch(error){toast({title:"Could not update plant",description:error instanceof Error?error.message:"Try again.",variant:"destructive"})}
    finally{setBusy(false)}
  };
  return <div className="space-y-3">
    <Button type="button" disabled={busy} className="w-full sm:w-auto min-h-11 rounded-xl" onClick={()=>act(true)}><Droplets className="h-4 w-4"/> Record watering</Button>
    <div className="flex flex-wrap items-end gap-2">
      <label className="text-xs font-medium text-muted-foreground">Check again in<select value={days} disabled={busy} onChange={e=>setDays(Number(e.target.value))} className="block h-10 mt-1 rounded-lg border border-input bg-background px-2 text-sm text-foreground">{[1,2,3,4,7,10,14,21].map(d=><option key={d} value={d}>{d} {d===1?"day":"days"}</option>)}</select></label>
      <Button type="button" variant="outline" disabled={busy} onClick={()=>act(false)} className="min-h-10 rounded-xl whitespace-normal"><CalendarClock className="h-4 w-4"/> Checked, no water</Button>
    </div>
    <p className="text-xs text-muted-foreground">Record watering only after you have watered. If soil is still moist, schedule a new check instead.</p>
  </div>
}
