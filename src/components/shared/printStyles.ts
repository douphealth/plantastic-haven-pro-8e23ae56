export const PRINT_STYLE = `
@page { size: auto; margin: 14mm; }
@media print {
  html, body { margin: 0 !important; padding: 0 !important; background: white !important; }
  .ph-print { max-width: none !important; width: auto !important; margin: 0 !important; padding: 0 !important; box-shadow: none !important; border: 0 !important; }
  .ph-print-section { break-inside: avoid; page-break-inside: avoid; }
  .ph-print-row { break-inside: avoid; page-break-inside: avoid; }
  .ph-print-next { break-before: page; page-break-before: always; }
  .ph-print { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
}
.ph-print { font-family: Arial, Helvetica, sans-serif; color: #23332b; background: white; overflow-wrap: anywhere; }
.ph-print h1,.ph-print h2,.ph-print h3 { font-family: Georgia, "Times New Roman", serif; }
`;
export function reportTitle(name:string,suffix="care-guide") {
  const clean=name.trim().replace(/[^\p{L}\p{N}\s-]/gu,"").replace(/\s+/g,"-").slice(0,90);
  return (clean||"PlantasticHaven")+"-"+suffix;
}
export function displayDate(value?:string|null):string {
  if(!value)return "Not recorded";
  const date=new Date(value);
  return Number.isNaN(date.getTime())?"Not recorded":date.toLocaleDateString();
}
