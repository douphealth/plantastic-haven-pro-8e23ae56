import { db } from "@/lib/localDb";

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
  const payload: PlantWrite = {
    user_id: input.userId,
    nickname: input.nickname,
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

export async function recordWatering(plantId: string, intervalDays: number) {
  const interval = clampWaterInterval(intervalDays);
  return db
    .from("user_plants")
    .update({
      last_watered: new Date().toISOString(),
      next_water_date: nextWaterIso(interval),
      water_interval_days: interval,
    })
    .eq("id", plantId);
}
