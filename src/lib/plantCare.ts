import { db, localUserId } from "@/lib/localDb";

export const WATER_INTERVALS = [4, 7, 10, 14, 21] as const;

export function clampWaterInterval(value: unknown): number {
  const days = typeof value === "number" ? value : Number(value);
  if (!Number.isInteger(days) || days < 1 || days > 60) return 7;
  return days;
}

export function nextWaterIso(intervalDays: number, from = new Date()): string {
  const days = clampWaterInterval(intervalDays);
  return new Date(from.getTime() + days * 86_400_000).toISOString();
}

type PlantWrite = {
  user_id: string;
  nickname: string;
  location: string;
  room: string | null;
  notes: string | null;
  health_score: number | null;
  last_watered: string | null;
  next_water_date: string;
  water_interval_days?: number;
  plant_id?: string | null;
  photo_url?: string | null;
};

export async function insertGardenPlant(input: {
  userId: string;
  nickname: string;
  location: string;
  room?: string;
  notes?: string;
  waterIntervalDays: number;
  plantId?: string | null;
  photoUrl?: string | null;
}) {
  const interval = clampWaterInterval(input.waterIntervalDays);
  if (!input.nickname.trim() || input.nickname.trim().length > 180) return {data:null,error:{message:"Enter a plant name of 1–180 characters."}};
  const payload: PlantWrite = {
    user_id: input.userId,
    nickname: input.nickname.trim(),
    location: input.location,
    room: input.room || null,
    notes: input.notes || null,
    // Adding a record is not a health assessment or a watering event.
    health_score: null,
    last_watered: null,
    next_water_date: nextWaterIso(interval),
    water_interval_days: interval,
    plant_id: input.plantId || null,
    photo_url: input.photoUrl || null,
  };

  const first = await db.from("user_plants").insert(payload).select("id");
  if (!first.error) return first;
  if (!first.error.message.includes("water_interval_days")) return first;

  const { water_interval_days: _ignored, ...withoutInterval } = payload;
  return db.from("user_plants").insert(withoutInterval).select("id");
}

// These reminders are local calendar dates, not a command to irrigate.
function calendarDateAfter(days:number,now:Date) {
  const d=new Date(now);
  d.setDate(d.getDate()+days);
  return d.toISOString();
}
async function updateOwnedPlant(plantId:string,patch:Record<string,unknown>,owner=localUserId()){
  const result=await db.from("user_plants").update(patch).eq("id",plantId).eq("user_id",owner).select("*");
  if(result.error)return result;
  return result.data?.length===1?result:{data:null,error:{message:"This plant was not found in your garden."}};
}
export async function recordWatering(plantId:string,intervalDays:number,now=new Date()){
  const interval=clampWaterInterval(intervalDays);
  return updateOwnedPlant(plantId,{last_watered:now.toISOString(),last_checked:now.toISOString(),next_water_date:calendarDateAfter(interval,now),water_interval_days:interval});
}
export async function recordMoistureCheck(plantId:string,checkAgainDays:number,now=new Date()){
  // A moisture check does not change the last recorded watering or recurring interval.
  if(!Number.isInteger(checkAgainDays)||checkAgainDays<1||checkAgainDays>60)return {data:null,error:{message:"Choose a check date between 1 and 60 days from now."}};
  return updateOwnedPlant(plantId,{last_checked:now.toISOString(),next_water_date:calendarDateAfter(checkAgainDays,now)});
}
export async function updateGardenPlant(plantId:string,input:{nickname:string;location:string;room:string;notes:string;intervalDays:number;plantId:string|null;reschedule:boolean},now=new Date()){
  const nickname=input.nickname.trim();
  if(!nickname||nickname.length>180||input.location.length>160||input.room.length>180||input.notes.length>24000)return {data:null,error:{message:"Check the plant name and field lengths."}};
  const interval=clampWaterInterval(input.intervalDays);
  return updateOwnedPlant(plantId,{nickname,location:input.location.trim()||"Indoor",room:input.room.trim()||null,notes:input.notes||null,plant_id:input.plantId||null,water_interval_days:interval,...(input.reschedule?{next_water_date:calendarDateAfter(interval,now)}:{})});
}
