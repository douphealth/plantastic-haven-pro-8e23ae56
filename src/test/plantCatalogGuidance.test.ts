import { describe,expect,it } from "vitest";
import { lookupCatalogPlant,catalogSourceUrl,searchCatalogPlants } from "@/lib/plantCatalog";
import { buildCarePlan,normalizeCarePlan } from "@/lib/diagnosis";
describe("species care references",()=>{
  it("matches the questionnaire's named plants without guessing from a genus",()=>{
    expect(lookupCatalogPlant("Fiddle Leaf Fig (Ficus lyrata)")?.scientific_name).toBe("Ficus lyrata");
    expect(lookupCatalogPlant("Pothos (Devil's Ivy)")?.scientific_name).toBe("Epipremnum aureum");
    expect(lookupCatalogPlant("Unknown plant")).toBeNull();
    expect(lookupCatalogPlant("Monstera")).toBeNull();
    expect(catalogSourceUrl(lookupCatalogPlant("Jade plant")!)).toContain("plants.ces.ncsu.edu");
  });
  const a={plantName:"Snake plant",mainProblem:"Slow growth or no new leaves",lightLevel:"Bright indirect",wateringFrequency:"Only when completely dry (every 3-4 weeks/monthly)",potDrainage:"Has drainage holes",soilMoisture:"Bone dry all the way down",experienceLevel:"Complete Beginner"};
  it("does not label normal dry soil in drought-tolerant plants as confirmed dehydration",()=>expect(buildCarePlan(a).title).not.toContain("Underwatering"));
  it("recognizes capitalized slow-growth symptoms in low light",()=>expect(buildCarePlan({...a,plantName:"Monstera deliciosa",soilMoisture:"Damp and moist",lightLevel:"Low light / dark corner"}).title).toContain("light"));
  it("normalizes checklist size and rejects malformed rescue days",()=>{
    expect(normalizeCarePlan({plantName:"Pothos",rescueDays:["Inspect roots"],checklistState:[true,true]})?.checklistState).toEqual([true]);
    expect(normalizeCarePlan({plantName:"Pothos",rescueDays:[{}]})).toBeNull();
  });
});

describe("species library search",()=>{
  it("matches case-insensitively by scientific name",()=>expect(searchCatalogPlants("MONSTERA DELICIOSA").map(p=>p.scientific_name)).toEqual(["Monstera deliciosa"]));
  it("matches common aliases",()=>expect(searchCatalogPlants("mother-in-law").some(p=>p.name==="Snake plant")).toBe(true));
  it("returns no invented results",()=>expect(searchCatalogPlants("not_a_species_987")).toEqual([]));
  it("returns existing references for an empty query",()=>expect(searchCatalogPlants("").length).toBeGreaterThan(0));
});
