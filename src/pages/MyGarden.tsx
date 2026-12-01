import { useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { db } from "@/lib/localDb";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus, Droplets, Trash2, X } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import AppLayout from "@/components/shared/AppLayout";
import PDFExporter from "@/components/shared/PDFExporter";
import { Link } from "react-router-dom";
import { WATER_INTERVALS, insertGardenPlant, recordWatering } from "@/lib/plantCare";
import { healthLabel, recordedHealth } from "@/lib/gardenOverview";
import { toxicityLabel, type CatalogPlant } from "@/lib/plantCatalog";

const MyGarden = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [plants, setPlants] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [catalog, setCatalog] = useState<CatalogPlant[]>([]);
  const [form, setForm] = useState({
    nickname: "",
    location: "Indoor",
    room: "",
    notes: "",
    waterIntervalDays: 7,
    plantId: "",
  });
  const [deleting, setDeleting] = useState<string | null>(null);
  const [adding,setAdding]=useState(false);
  const [query,setQuery]=useState("");
  const [filter,setFilter]=useState("all");
  const [loadError,setLoadError]=useState("");

  const fetchPlants = async () => {
    if (!user) return;
    const { data, error } = await db
      .from("user_plants")
      .select("*, plants(*)")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });
    setLoadError(error?.message||"");
    setPlants(data || []);
    setLoading(false);
  };

  useEffect(() => { fetchPlants(); }, [user]);

  useEffect(() => {
    db
      .from("plants")
      .select("id, name, scientific_name, common_names, light_needs, water_frequency_days, water_guidance, care_source, toxicity_pets, toxicity_children, humidity, description, care_difficulty")
      .order("name")
      .then(({ data }) => setCatalog((data || []) as CatalogPlant[]));
  }, []);

  const selectedCatalog = catalog.find((plant) => plant.id === form.plantId) || null;

  const chooseSpecies = (plantId: string) => {
    const species = catalog.find((plant) => plant.id === plantId);
    setForm((current) => ({
      ...current,
      plantId,
      nickname: current.nickname || species?.name || "",
      waterIntervalDays: species?.water_frequency_days || current.waterIntervalDays,
    }));
  };

  const addPlant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || adding) return;
    setAdding(true);
    const { error } = await insertGardenPlant({
      userId: user.id,
      nickname: form.nickname,
      location: form.location,
      room: form.room,
      notes: form.notes,
      waterIntervalDays: form.waterIntervalDays,
      plantId: form.plantId || null,
    });
    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Plant added" });
      setForm({ nickname: "", location: "Indoor", room: "", notes: "", waterIntervalDays: 7, plantId: "" });
      setShowAdd(false);
      fetchPlants();
    }
    setAdding(false);
  };

  const deletePlant = async (id: string) => {
    if(deleting||!window.confirm("Remove this plant from your garden? Its existing journal records remain in your backup."))return;
    setDeleting(id);
    const {error}=await db.from("user_plants").delete().eq("id", id).eq("user_id",user.id);
    if(error)toast({title:"Could not remove plant",description:error.message,variant:"destructive"});
    else toast({ title: "Plant removed" });
    setDeleting(null);
    fetchPlants();
  };

  const waterPlant = async (id: string, intervalDays?: number) => {
    const { error } = await recordWatering(id, intervalDays || 7);
    if (error) {
      toast({ title: "Could not record watering", description: error.message, variant: "destructive" });
      return;
    }
    toast({ title: "Watering recorded" });
    fetchPlants();
  };

  const visiblePlants=plants.filter(p=>[p.nickname,p.room,p.location,p.plants?.name].filter(Boolean).join(" ").toLowerCase().includes(query.trim().toLowerCase())&&(filter==="all"||(filter==="due"&&p.next_water_date&&new Date(p.next_water_date)<=new Date())||(filter==="unrated"&&recordedHealth(p.health_score)===null)));
  return (
    <AppLayout>
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-heading text-3xl font-bold text-foreground">My Garden</h1>
            <p className="text-muted-foreground text-sm">{plants.length} plant{plants.length !== 1 ? "s" : ""} on your shelf</p>
          </div>
          <Button variant="hero" onClick={() => setShowAdd(true)} className="rounded-xl">
            <Plus className="w-4 h-4 mr-2" /> Add Plant
          </Button>
        </div>

        {loadError&&<p role="alert" className="text-sm text-destructive">{loadError}</p>}
        {!loading&&plants.length>0&&<div className="ph-panel p-4 flex flex-col sm:flex-row gap-3"><label className="flex-1 text-sm font-semibold">Search garden<Input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Name, room, species…" className="mt-1"/></label><label className="text-sm font-semibold">Show<select value={filter} onChange={e=>setFilter(e.target.value)} className="mt-1 block h-10 w-full rounded-md border border-input bg-background px-3"><option value="all">All plants</option><option value="due">Checks due now</option><option value="unrated">Not rated</option></select></label></div>}
        {showAdd && (
          <form onSubmit={addPlant} className="bg-card rounded-2xl p-6 shadow-elevated border border-border space-y-4 animate-fade-in-up">
            <div className="flex justify-between items-center">
              <h2 className="font-heading text-xl font-semibold">Add New Plant</h2>
              <button type="button" aria-label="Close add plant form" onClick={() => setShowAdd(false)}><X className="w-5 h-5 text-muted-foreground" /></button>
            </div>
            <div className="space-y-2">
              <Label htmlFor="species">Species from the catalog</Label>
              <select
                id="species"
                value={form.plantId}
                onChange={(event) => chooseSpecies(event.target.value)}
                className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm"
              >
                <option value="">Not in the catalog</option>
                {catalog.map((plant) => (
                  <option key={plant.id} value={plant.id}>
                    {plant.name}{plant.scientific_name ? ` (${plant.scientific_name})` : ""}
                  </option>
                ))}
              </select>
              {selectedCatalog && (
                <div className="rounded-xl bg-muted/50 p-3 text-xs text-muted-foreground space-y-1">
                  <p><span className="font-medium text-foreground">Light: </span>{selectedCatalog.light_needs}</p>
                  <p><span className="font-medium text-foreground">Water: </span>{selectedCatalog.water_guidance}</p>
                  <p>{toxicityLabel(selectedCatalog)}</p>
                  {selectedCatalog.care_source && <p>{selectedCatalog.care_source}</p>}
                </div>
              )}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="garden-name">Nickname *</Label>
                <Input id="garden-name" maxLength={180} value={form.nickname} onChange={(e) => setForm({ ...form, nickname: e.target.value })} placeholder="e.g. Monty" required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="garden-location">Location</Label>
                <select id="garden-location" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm">
                  <option>Indoor</option>
                  <option>Outdoor</option>
                  <option>Balcony</option>
                  <option>Office</option>
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="garden-room">Room</Label>
                <Input id="garden-room" maxLength={180} value={form.room} onChange={(e) => setForm({ ...form, room: e.target.value })} placeholder="e.g. Living room" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="garden-notes">Notes</Label>
                <Input id="garden-notes" maxLength={2000} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Any notes..." />
              </div>
              <div className="space-y-2">
                <Label htmlFor="water-interval">Reminder every</Label>
                <select
                  id="water-interval"
                  value={form.waterIntervalDays}
                  onChange={(e) => setForm({ ...form, waterIntervalDays: Number(e.target.value) })}
                  className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm"
                >
                  {WATER_INTERVALS.map((days) => (
                    <option key={days} value={days}>{days} days</option>
                  ))}
                </select>
                <p className="text-xs text-muted-foreground">
                  {selectedCatalog?.water_frequency_days
                    ? "This number is the interval published by the catalog source. You can change the reminder."
                    : "The catalog does not publish a number of days for this plant, so this reminder interval is your choice."}
                </p>
              </div>
            </div>
            <Button type="submit" variant="hero" disabled={adding||!form.nickname.trim()} className="rounded-xl">{adding?"Adding…":"Add to Garden"}</Button>
          </form>
        )}

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="bg-card rounded-2xl p-5 border border-border animate-pulse">
                <div className="h-5 bg-muted rounded w-2/3 mb-2" />
                <div className="h-3 bg-muted rounded w-1/2 mb-4" />
                <div className="h-2 bg-muted rounded w-full mb-4" />
                <div className="h-8 bg-muted rounded w-1/3" />
              </div>
            ))}
          </div>
        ) : plants.length === 0 ? (
          <div className="text-center py-16 bg-card rounded-2xl shadow-card border border-border">
            <div className="text-5xl mb-4">🌿</div>
            <h2 className="font-heading text-2xl font-semibold text-card-foreground mb-2">Your garden is empty</h2>
            <p className="text-muted-foreground mb-6">Add your first plant to get started!</p>
            <Button variant="hero" onClick={() => setShowAdd(true)} className="rounded-xl">
              <Plus className="w-4 h-4 mr-2" /> Add Your First Plant
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {visiblePlants.length===0&&<p className="text-sm text-muted-foreground col-span-full">No plants match your search.</p>}
            {visiblePlants.map((plant) => {
              const needsWater = plant.next_water_date && new Date(plant.next_water_date) <= new Date();
              return (
                <div key={plant.id} className="bg-card rounded-2xl p-5 shadow-card border border-border hover:shadow-elevated transition-all group">
                  {typeof plant.photo_url==="string"&&/^data:image\/(jpeg|png|webp);base64,/.test(plant.photo_url)&&<img src={plant.photo_url} alt={"Photo of "+plant.nickname} className="w-full h-36 object-cover rounded-xl mb-3" loading="lazy"/>}
                  <div className="flex justify-between items-start mb-3">
                    <Link to={`/plant/${plant.id}`} className="flex-1 min-w-0">
                      <h3 className="font-heading text-lg font-semibold text-card-foreground group-hover:text-primary transition-colors break-words">{plant.nickname}</h3>
                      <p className="text-xs text-muted-foreground">{plant.location}{plant.room ? ` · ${plant.room}` : ""}</p>
                    </Link>
                    <button
                      onClick={() => deletePlant(plant.id)}
                      disabled={deleting === plant.id}
                      aria-label={"Delete " + plant.nickname}
                      className="text-muted-foreground hover:text-destructive transition-colors disabled:opacity-50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="mb-3">
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-muted-foreground">Your observation</span>
                      <span className={`font-bold ${plant.health_score >= 80 ? "text-primary" : plant.health_score >= 50 ? "text-secondary" : "text-bloom"}`}>{healthLabel(plant.health_score)}</span>
                    </div>
                    {recordedHealth(plant.health_score)!==null && <div className="h-1.5 rounded-full bg-muted overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${plant.health_score >= 80 ? "bg-primary" : plant.health_score >= 50 ? "bg-secondary" : "bg-bloom"}`}
                        style={{ width: `${plant.health_score}%` }}
                      />
                    </div>}
                  </div>

                  <div className="flex flex-wrap gap-2 items-center justify-between">
                    <div className="text-xs text-muted-foreground">
                      {plant.last_watered ? `Watered ${new Date(plant.last_watered).toLocaleDateString()}` : "No watering recorded"}
                    </div>
                    <Button size="sm" variant={needsWater ? "hero" : "outline"} onClick={() => waterPlant(plant.id, plant.water_interval_days)} className="rounded-lg text-xs h-8">
                      <Droplets className="w-3 h-3 mr-1" /> Record watering
                    </Button>
                  </div>

                  <div className="flex justify-between items-center mt-3 pt-2 border-t border-border/80">
                    <Link to={`/plant/${plant.id}`} className="text-xs text-primary hover:underline font-semibold">
                      View Details →
                    </Link>
                    <PDFExporter 
                      plant={plant} 
                      triggerText="Print care guide" 
                      variant="ghost" 
                      size="icon"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </AppLayout>
  );
};

export default MyGarden;
