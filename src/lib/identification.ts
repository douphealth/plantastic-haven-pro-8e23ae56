export type Identification={
  name:string;
  scientific_name:string;
  description:string;
  care_tips:string[];
  difficulty:string;
  light:string;
  water:string;
};
const bounded=(value:unknown,max=1200)=>typeof value==="string"?value.trim().slice(0,max):"";
export function normalizeIdentification(value:unknown):Identification|null {
  if(!value||typeof value!=="object")return null;
  const r=value as Record<string,unknown>;
  const name=bounded(r.name,160);
  if(!name||/^(unknown(?: plant)?|unidentified|not a plant|unable to identify|no plant identified|n\/?a)$/i.test(name))return null;
  return {name,scientific_name:bounded(r.scientific_name,160),description:bounded(r.description,1600),
    care_tips:Array.isArray(r.care_tips)?r.care_tips.map(t=>bounded(t,600)).filter(Boolean).slice(0,8):[],
    difficulty:bounded(r.difficulty,80),light:bounded(r.light,500),water:bounded(r.water,500)};
}
