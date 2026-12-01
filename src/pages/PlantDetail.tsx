import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { db } from "@/lib/localDb";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Droplets, Sun, Heart, ArrowLeft, Plus } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import AppLayout from "@/components/shared/AppLayout";
import PDFExporter from "@/components/shared/PDFExporter";
import { recordWatering } from "@/lib/plantCare";
import { healthLabel, recordedHealth } from "@/lib/gardenOverview";

const PlantDetail = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const { toast } = useToast();
  const [plant, setPlant] = useState<any>(null);
  const [entries, setEntries] = useState<any[]>([]);
  const [newNote, setNewNote] = useState("");
  const [milestone, setMilestone] = useState("general");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user || !id) return;
    const load = async () => {
      const [plantRes, entriesRes] = await Promise.all([
        db.from("user_plants").select("*, plants(*)").eq("id", id).eq("user_id", user.id).single(),
        db.from("plant_journal_entries").select("*").eq("user_plant_id", id).eq("user_id", user.id).order("created_at", { ascending: false }),
      ]);
      setPlant(plantRes.data);
      setEntries(entriesRes.data || []);
      setLoading(false);
    };
    load();
  }, [user, id]);

  const addEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !id || !newNote.trim()) return;
    const { error } = await db.from("plant_journal_entries").insert({
      user_plant_id: id,
      user_id: user.id,
      note: newNote,
      milestone_type: milestone,
    });
    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } else {
      setNewNote("");
      const { data } = await db.from("plant_journal_entries").select("*").eq("user_plant_id", id).order("created_at", { ascending: false });
      setEntries(data || []);
    }
  };

  const waterPlant = async () => {
    if (!id) return;
    const { error } = await recordWatering(id, plant?.water_interval_days || 7);
    if (error) {
      toast({ title: "Could not record watering", description: error.message, variant: "destructive" });
      return;
    }
    toast({ title: "Watering recorded" });
    const { data } = await db.from("user_plants").select("*").eq("id", id).single();
    setPlant(data);
  };

  const setHealth = async (score: number) => {
    if (!id) return;
    const { error } = await db.from("user_plants").update({ health_score: score }).eq("id", id);
    if (error) {
      toast({ title: "Could not update health", description: error.message, variant: "destructive" });
      return;
    }
    setPlant((current: any) => current ? { ...current, health_score: score } : current);
  };

  if (loading) return <AppLayout><div className="text-center text-muted-foreground py-12">Loading...</div></AppLayout>;
  if (!plant) return <AppLayout><div className="text-center py-12"><p className="text-muted-foreground">Plant not found</p><Link to="/my-garden" className="text-primary hover:underline text-sm">Back to garden</Link></div></AppLayout>;

  return (
    <AppLayout>
      <div className="max-w-3xl mx-auto space-y-6">
        <Link to="/my-garden" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-primary">
          <ArrowLeft className="w-4 h-4" /> Back to My Garden
        </Link>

        <div className="bg-card rounded-2xl p-6 shadow-elevated border border-border">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 mb-4">
            <div>
              <h1 className="font-heading text-3xl font-bold text-card-foreground flex items-center gap-2">
                {plant.nickname} <Heart className="w-6 h-6 text-bloom" />
              </h1>
              <p className="text-muted-foreground text-sm">{plant.location}{plant.room ? ` · ${plant.room}` : ""}</p>
            </div>
            <div className="flex flex-col sm:flex-row gap-2">
              <PDFExporter 
                plant={plant} 
                journalEntries={entries} 
                triggerText="Export Care Guide" 
                variant="outline" 
              />
              <Button variant="hero" onClick={waterPlant} className="rounded-xl">
                <Droplets className="w-4 h-4 mr-2" /> Record watering
              </Button>
            </div>
          </div>

          <div className="mb-4">
            <div className="flex justify-between text-sm mb-1">
              <span className="text-muted-foreground">Your health rating</span>
              <span className="font-bold text-primary">{healthLabel(plant.health_score)}</span>
            </div>
            <div className="flex flex-wrap gap-2 mb-3">
              {[
                { label: "Struggling", score: 40 },
                { label: "Okay", score: 70 },
                { label: "Thriving", score: 90 },
              ].map((choice) => (
                <Button
                  key={choice.label}
                  type="button"
                  size="sm"
                  variant={plant.health_score === choice.score ? "hero" : "outline"}
                  className="rounded-lg h-8 text-xs"
                  onClick={() => setHealth(choice.score)}
                >
                  {choice.label}
                </Button>
              ))}
            </div>
            {recordedHealth(plant.health_score)!==null && <div className="h-2 rounded-full bg-muted overflow-hidden">
              <div className="h-full rounded-full bg-primary transition-all duration-500" style={{ width: `${plant.health_score}%` }} />
            </div>}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="p-3 rounded-xl bg-muted/50 text-center">
              <Droplets className="w-5 h-5 mx-auto mb-1 text-sky" />
              <div className="text-xs text-muted-foreground">Last Watered</div>
              <div className="text-sm font-semibold text-card-foreground">{plant.last_watered ? new Date(plant.last_watered).toLocaleDateString() : "Not recorded"}</div>
            </div>
            <div className="p-3 rounded-xl bg-muted/50 text-center">
              <Sun className="w-5 h-5 mx-auto mb-1 text-secondary" />
              <div className="text-xs text-muted-foreground">Moisture check · every {plant.water_interval_days || 7} days</div>
              <div className="text-sm font-semibold text-card-foreground">{plant.next_water_date ? new Date(plant.next_water_date).toLocaleDateString() : "Not set"}</div>
            </div>
          </div>

          {plant.plants && (
            <div className="mt-4 rounded-xl bg-muted/40 p-3 text-sm text-muted-foreground space-y-1">
              <p className="font-medium text-foreground">{plant.plants.name}{plant.plants.scientific_name ? ` · ${plant.plants.scientific_name}` : ""}</p>
              <p>Light: {plant.plants.light_needs}</p>
              {plant.plants.water_guidance && <p>Water: {plant.plants.water_guidance}</p>}
              {plant.plants.care_source && <p className="text-xs">{plant.plants.care_source}</p>}
            </div>
          )}

          {plant.notes && <p className="mt-4 text-sm text-muted-foreground bg-muted/30 p-3 rounded-xl">{plant.notes}</p>}
        </div>

        {/* Journal */}
        <div className="bg-card rounded-2xl p-6 shadow-card border border-border">
          <h2 className="font-heading text-xl font-semibold text-card-foreground mb-4">Plant journal</h2>
          <form onSubmit={addEntry} className="flex flex-col sm:flex-row gap-2 mb-4">
            <select
              value={milestone}
              onChange={(event) => setMilestone(event.target.value)}
              aria-label="Journal entry type"
              className="h-10 rounded-md border border-input bg-background px-3 text-sm"
            >
              <option value="general">Note</option>
              <option value="growth">Growth</option>
              <option value="bloom">Bloom</option>
              <option value="repot">Repot</option>
              <option value="propagation">Propagation</option>
              <option value="issue">Issue</option>
            </select>
            <Input value={newNote} onChange={(e) => setNewNote(e.target.value)} placeholder="Add a note..." className="flex-1" />
            <Button type="submit" variant="hero" size="sm" className="rounded-lg">
              <Plus className="w-4 h-4" />
            </Button>
          </form>
          {entries.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-4">No journal entries yet. Start documenting your plant's journey!</p>
          ) : (
            <div className="space-y-3">
              {entries.map((entry) => (
                <div key={entry.id} className="p-3 rounded-xl bg-muted/30 border border-border">
                  <p className="text-sm text-card-foreground">{entry.note}</p>
                  <div className="flex items-center gap-2 mt-2">
                    {entry.milestone_type && (
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-accent text-accent-foreground uppercase font-medium">{entry.milestone_type}</span>
                    )}
                    <span className="text-[10px] text-muted-foreground">{new Date(entry.created_at).toLocaleDateString()}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  );
};

export default PlantDetail;
