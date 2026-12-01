import { useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { db } from "@/lib/localDb";
import { Droplets, Leaf, Plus, Scan, CalendarDays, ArrowRight, BookOpen, Sprout, Heart, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import AppLayout from "@/components/shared/AppLayout";
import { loadProgress, nextIncomplete } from "@/lib/lessons";
import WateringReminders from "@/components/shared/WateringReminders";
import { gardenOverview, healthLabel, type GardenPlantSummary } from "@/lib/gardenOverview";

const Dashboard=()=>{
  const {user}=useAuth();
  const [plants,setPlants]=useState<GardenPlantSummary[]>([]);
  const [name,setName]=useState("");
  const [lesson,setLesson]=useState<ReturnType<typeof nextIncomplete>>(null);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState("");
  const [revision,setRevision]=useState(0);
  useEffect(()=>{
    let active=true;
    const load=async()=>{
      setLoading(true);setError("");
      try {
        const [profile,rows,progress]=await Promise.all([
          db.from("profiles").select("*").eq("user_id",user.id).single(),
          db.from("user_plants").select("*").eq("user_id",user.id),
          loadProgress(user.id)
        ]);
        if(!active)return;
        if(rows.error)throw new Error(rows.error.message);
        setName(profile.data?.display_name || "");
        setPlants((rows.data || []) as GardenPlantSummary[]);
        setLesson(nextIncomplete(progress));
      } catch {
        if(active)setError("We couldn't load your garden. Try again; your saved records have not been changed.");
      } finally {if(active)setLoading(false)}
    };
    void load();
    return()=>{active=false};
  },[user.id,revision]);
  const overview=gardenOverview(plants);
  const next=[...overview.due,...overview.upcoming].slice(0,6);
  return <AppLayout><div className="max-w-6xl mx-auto space-y-7">
    <header className="pc-workspace-hero rounded-[1.75rem] bg-primary text-primary-foreground p-6 sm:p-9">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-6"><div className="min-w-0">
        <p className="text-xs uppercase font-semibold tracking-[0.18em] opacity-90">Your plant workspace</p>
        <h1 className="font-heading text-3xl sm:text-4xl font-bold mt-3 break-words">{name?"Welcome, "+name:"Make room for greener days."}</h1>
        <p className="mt-3 max-w-xl text-sm sm:text-base opacity-90">{loading?"Loading your saved garden…":error?"Your garden could not be loaded.":overview.total===0?"Add your first plant to start tracking care, notes and reminders.":overview.due.length>0?overview.due.length+" plant"+(overview.due.length===1?" is":"s are")+" due for a moisture check.":"No moisture checks are scheduled for today."}</p>
      </div><Button asChild variant="gold" className="h-12 rounded-full shrink-0"><Link to="/my-garden"><Plus/> My garden</Link></Button></div>
    </header>
    {loading?<div role="status" className="ph-panel p-7 text-muted-foreground">Loading your workspace…</div>:error?<div role="alert" className="ph-panel p-6 space-y-3"><p>{error}</p><Button variant="outline" onClick={()=>setRevision(n=>n+1)}><RefreshCw/> Try again</Button></div>:<>
      {!overview.total && <section className="ph-panel p-5 sm:p-7"><p className="ph-eyebrow">Get started</p><h2 className="font-heading mt-2 text-2xl font-bold">Build your first care routine.</h2><div className="mt-4 grid gap-3 sm:grid-cols-3">{[{label:"Add a plant",body:"Create a record for a plant you already own.",to:"/my-garden"},{label:"Find its identity",body:"Get an AI suggestion and check the species reference.",to:"/plant-identifier"},{label:"Check its symptoms",body:"Get a free seven-day plan when something looks wrong.",to:"/diagnose"}].map((item,i)=><Link key={item.to} to={item.to} className="rounded-xl border border-border p-4 hover:border-primary/50"><p className="text-xs text-primary font-semibold">STEP {i+1}</p><h3 className="mt-2 font-semibold">{item.label}</h3><p className="mt-1 text-sm text-muted-foreground">{item.body}</p><span className="mt-3 inline-flex gap-1 items-center text-sm font-semibold text-primary">Open <ArrowRight className="h-4 w-4"/></span></Link>)}</div></section>}
      <section aria-label="Garden overview" className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          {icon:Leaf,label:"Saved plants",value:overview.total},{icon:Droplets,label:"Checks due",value:overview.due.length},
          {icon:CalendarDays,label:"Upcoming",value:overview.upcoming.length},{icon:Heart,label:"User-rated plants",value:overview.rated+"/"+overview.total}
        ].map(({icon:Icon,label,value})=><div key={label} className="ph-panel p-4 sm:p-5"><span className="ph-icon"><Icon className="h-5 w-5" aria-hidden="true"/></span><p className="text-2xl sm:text-3xl font-bold mt-4">{value}</p><p className="text-sm text-muted-foreground mt-1">{label}</p></div>)}
      </section>
      <div className="grid gap-5 xl:grid-cols-[1.35fr_0.65fr]">
        <section className="ph-panel p-5 sm:p-7">
          <div className="flex flex-wrap items-start justify-between gap-3 mb-5"><div><h2 className="font-heading font-bold text-2xl">Your next checks</h2><p className="text-sm text-muted-foreground mt-1">Dates are reminders to inspect moisture, not instructions to water.</p></div><Link to="/care-calendar" className="text-primary font-semibold text-sm flex items-center gap-1">Full calendar <ArrowRight className="h-4 w-4"/></Link></div>
          {next.length===0?<div className="rounded-xl bg-muted/60 p-6 text-center"><Sprout className="mx-auto text-primary h-7 w-7"/><p className="mt-3 font-medium">{overview.total===0?"No plants yet":"No scheduled checks"}</p><Link to="/my-garden" className="mt-2 inline-block text-primary text-sm font-semibold hover:underline">Manage your garden</Link></div>:
            <div className="divide-y divide-border">{next.map(plant=><Link to={"/plant/"+encodeURIComponent(plant.id)} key={plant.id} className="flex items-center justify-between gap-3 py-4 hover:text-primary"><div className="min-w-0"><p className="font-semibold break-words">{plant.nickname}</p><p className="text-xs text-muted-foreground">{[plant.location,plant.room].filter(Boolean).join(" · ") || "Location not set"}</p></div><div className="shrink-0 text-right"><p className="text-sm font-semibold">{overview.due.some(p=>p.id===plant.id)?"Check due":new Date(plant.next_water_date!).toLocaleDateString()}</p><p className="text-xs text-muted-foreground">{healthLabel(plant.health_score)}</p></div></Link>)}</div>}
          {overview.unscheduled>0&&<p className="mt-4 text-xs text-muted-foreground">{overview.unscheduled} plant(s) have no valid reminder date.</p>}
        </section>
        <section className="ph-panel p-5 sm:p-7">
          <h2 className="font-heading text-2xl font-bold">Garden observations</h2><p className="mt-2 text-sm text-muted-foreground">Based on ratings you record, not an AI health score.</p>
          <div className="mt-6 space-y-3">
            {[{label:"Thriving",value:overview.thriving},{label:"Struggling",value:overview.struggling},{label:"Not rated",value:overview.total-overview.rated}].map(s=><div className="flex justify-between gap-4 border-b border-border pb-3 text-sm" key={s.label}><span>{s.label}</span><strong>{s.value}</strong></div>)}
          </div><Link to="/my-garden" className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline">Review plants <ArrowRight className="h-4 w-4"/></Link>
        </section>
      </div>
      <section className="grid gap-4 sm:grid-cols-3">
        {[
          {icon:Scan,label:"Identify a plant",description:"Photo or description-based suggestions.",to:"/plant-identifier"},
          {icon:BookOpen,label:"Care lessons",description:lesson?.subject || "Explore the care library.",to:lesson?"/email-sequences?course="+lesson.courseId+"&lesson="+lesson.index:"/email-sequences"},
          {icon:Leaf,label:"Free plant assessment",description:"Explore symptoms and get a seven-day plan.",to:"/diagnose"}
        ].map(({icon:Icon,label,description,to})=><Link to={to} key={label} className="ph-panel p-5 hover:border-primary/40"><span className="ph-icon"><Icon className="h-5 w-5"/></span><h3 className="font-heading font-bold text-lg mt-4">{label}</h3><p className="text-sm text-muted-foreground mt-1">{description}</p><span className="mt-3 inline-flex items-center gap-1 text-primary font-semibold text-sm">Open <ArrowRight className="h-4 w-4"/></span></Link>)}
      </section>
      <WateringReminders plants={plants.map(p=>({id:p.id,nickname:p.nickname,next_water_date:p.next_water_date||null}))}/>
    </>}
    <section className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-2xl border border-border bg-card p-5"><div><p className="font-semibold">Keep a backup of your garden.</p><p className="mt-1 text-sm text-muted-foreground">Your records are stored on this device. Export them before clearing browser data or switching devices.</p></div><Link to="/settings" className="shrink-0 inline-flex items-center gap-2 font-semibold text-primary text-sm hover:underline">Open backup settings <ArrowRight className="h-4 w-4"/></Link></section>
  </div></AppLayout>
};
export default Dashboard;
