import { describe, expect, it } from "vitest";
import { gardenOverview, healthLabel, recordedHealth } from "@/lib/gardenOverview";
describe("garden overview",()=>{
  it("counts every plant rather than the first five and separates due dates",()=>{
    const now=new Date(2026,10,30,12);
    const yesterday=new Date(2026,10,29,12).toISOString();
    const laterToday=new Date(2026,10,30,18).toISOString();
    const tomorrow=new Date(2026,11,1,12).toISOString();
    const rows=[...Array.from({length:7},(_,i)=>({id:String(i),nickname:"Plant "+i,next_water_date:yesterday})),{id:"today",nickname:"Today",next_water_date:laterToday},{id:"future",nickname:"Future",next_water_date:tomorrow},{id:"bad",nickname:"Bad date",next_water_date:"invalid"}];
    const v=gardenOverview(rows,now);
    expect(v.total).toBe(10);expect(v.due.length).toBe(8);expect(v.overdue.length).toBe(7);expect(v.todayChecks.length).toBe(1);expect(v.upcoming.length).toBe(1);expect(v.unscheduled).toBe(1);
  });
  it("never counts the legacy default 100 or absent values as an observation",()=>{
    const rows=[100,null,90,40,70].map((health_score,i)=>({id:String(i),nickname:"Plant",health_score}));
    expect(gardenOverview(rows).rated).toBe(3);
    expect(recordedHealth(100)).toBeNull();expect(healthLabel(null)).toBe("Not rated");expect(healthLabel(90)).toBe("Thriving");
  });
});
