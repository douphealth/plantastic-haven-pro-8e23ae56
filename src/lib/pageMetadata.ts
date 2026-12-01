import data from "@/data/pageMetadata.json";
export type PageMetadata={title:string;description:string;index:boolean;canonical?:string};
export const PUBLIC_ORIGIN="https://procare.plantastichaven.com";
export function pageMetadata(pathname:string):PageMetadata{
 const path=pathname.replace(/\/+$/,"")||"/";
 return (data as Record<string,PageMetadata>)[path]||{title:path.startsWith("/plant/")?"Plant record":"Page not found",description:"PlantasticHaven ProCare",index:false};
}
export function canonicalFor(pathname:string,meta=pageMetadata(pathname)){
 return meta.index?PUBLIC_ORIGIN+(meta.canonical||pathname.replace(/\/+$/,"")||"/"):null;
}
