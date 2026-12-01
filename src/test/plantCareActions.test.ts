import {beforeEach,describe,it,expect} from "vitest";
import {db,localUserId} from "@/lib/localDb";
import {insertGardenPlant,recordMoistureCheck,recordWatering,updateGardenPlant} from "@/lib/plantCare";
describe("plant care actions",()=>{
 beforeEach(()=>localStorage.clear());
 const read=async(id:string)=>(await db.from("user_plants").select("*").eq("id",id).single()).data;
 it("records a check without inventing a watering event or changing the routine",async()=>{
  const owner=localUserId();
  const r=await insertGardenPlant({userId:owner,nickname:"Fern",location:"Indoor",waterIntervalDays:7});
  const id=r.data[0].id;
  const now=new Date("2026-12-01T10:00:00Z");
  expect((await recordMoistureCheck(id,2,now)).error).toBeNull();
  const row=await read(id);
  expect(row.last_watered).toBeNull();expect(row.last_checked).toBe(now.toISOString());expect(row.water_interval_days).toBe(7);
  expect(new Date(row.next_water_date).getDate()).toBe(new Date(now.getFullYear(),now.getMonth(),now.getDate()+2).getDate());
  expect((await recordWatering(id,7,now)).error).toBeNull();
  expect((await read(id)).last_watered).toBe(now.toISOString());
 });
 it("preserves watering and next check when editing details and prevents updates to other local owners",async()=>{
  const owner=localUserId();
  const r=await insertGardenPlant({userId:owner,nickname:"Pothos",location:"Indoor",waterIntervalDays:7});
  const id=r.data[0].id;const before=await read(id);
  expect((await updateGardenPlant(id,{nickname:"New name",location:"Office",room:"Desk",notes:"Observed",intervalDays:14,plantId:null,reschedule:false})).error).toBeNull();
  const after=await read(id);expect(after.nickname).toBe("New name");expect(after.next_water_date).toBe(before.next_water_date);expect(after.last_watered).toBeNull();
  const other=await db.from("user_plants").insert({user_id:"other",nickname:"Other"}).select("id");
  expect((await recordMoistureCheck(other.data[0].id,2)).error).not.toBeNull();
  expect((await recordMoistureCheck(id,0)).error).not.toBeNull();
 });
});
