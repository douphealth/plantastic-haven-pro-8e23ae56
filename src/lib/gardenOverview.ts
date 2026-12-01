export type GardenPlantSummary = {
  id: string;
  nickname: string;
  next_water_date?: string | null;
  health_score?: number | null;
  room?: string | null;
  location?: string | null;
  last_watered?: string | null;
};
export function recordedHealth(score: unknown): number | null {
  // 100 was a legacy default rather than an observation. The explicit health
  // rating buttons record 40, 70 or 90.
  return score === 40 || score === 70 || score === 90 ? score : null;
}
export function healthLabel(score: unknown): string {
  const rating=recordedHealth(score);
  return rating===40?"Struggling":rating===70?"Okay":rating===90?"Thriving":"Not rated";
}
export function gardenOverview<T extends GardenPlantSummary>(plants: T[], now=new Date()) {
  const today=new Date(now.getFullYear(),now.getMonth(),now.getDate()).getTime();
  const tomorrow=new Date(now.getFullYear(),now.getMonth(),now.getDate()+1).getTime();
  const validDate=(value?:string|null)=>value?new Date(value).getTime():NaN;
  const scheduled=plants.filter(p=>Number.isFinite(validDate(p.next_water_date))).sort((a,b)=>validDate(a.next_water_date)-validDate(b.next_water_date));
  const due=scheduled.filter(p=>validDate(p.next_water_date)<tomorrow);
  const overdue=due.filter(p=>validDate(p.next_water_date)<today);
  const todayChecks=due.filter(p=>validDate(p.next_water_date)>=today);
  const upcoming=scheduled.filter(p=>validDate(p.next_water_date)>=tomorrow);
  const ratings=plants.map(p=>recordedHealth(p.health_score)).filter((v):v is number=>v!==null);
  return {total:plants.length,due,overdue,todayChecks,upcoming,unscheduled:plants.length-scheduled.length,
    rated:ratings.length,thriving:ratings.filter(v=>v===90).length,struggling:ratings.filter(v=>v===40).length};
}
