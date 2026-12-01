import {readFile,writeFile} from "node:fs/promises";
const origin="https://procare.plantastichaven.com";
const pages=JSON.parse(await readFile(new URL("../src/data/pageMetadata.json",import.meta.url),"utf8"));
const dist=new URL("../dist/",import.meta.url);
const shell=await readFile(new URL("index.html",dist),"utf8");
const escape=s=>String(s).replace(/&/g,"&amp;").replace(/"/g,"&quot;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
function build(path,meta){
 const title=meta.title+" | PlantasticHaven ProCare";
 const canonical=meta.index?origin+(meta.canonical||path):null;
 let html=shell.replace(/<title>[\s\S]*?<\/title>/i,"<title>"+escape(title)+"</title>")
 .replace(/<meta\s+name="description"[^>]*>/i,'<meta name="description" content="'+escape(meta.description)+'">')
 .replace(/<meta\s+property="og:title"[^>]*>/i,'<meta property="og:title" content="'+escape(title)+'">')
 .replace(/<meta\s+property="og:description"[^>]*>/i,'<meta property="og:description" content="'+escape(meta.description)+'">')
 .replace(/<meta\s+name="twitter:title"[^>]*>/i,'<meta name="twitter:title" content="'+escape(title)+'">')
 .replace(/<meta\s+name="twitter:description"[^>]*>/i,'<meta name="twitter:description" content="'+escape(meta.description)+'">')
 .replace(/<meta\s+property="og:url"[^>]*>/i,canonical?'<meta property="og:url" content="'+escape(canonical)+'">':"")
 .replace(/<link\s+rel="canonical"[^>]*>/i,"")
 .replace(/<meta\s+name="robots"[^>]*>/i,"");
 const additions=canonical?'<link rel="canonical" href="'+escape(canonical)+'">':'<meta name="robots" content="noindex, nofollow">';
 return html.replace("</head>",additions+"\n  </head>");
}
for(const [path,meta] of Object.entries(pages)){
 const name=path==="/"?"index.html":path.slice(1)+".html";
 await writeFile(new URL(name,dist),build(path,meta),"utf8");
}
const urls=Object.entries(pages).filter(([,meta])=>meta.index&&!meta.canonical).map(([path])=>origin+path);
await writeFile(new URL("sitemap.xml",dist),'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+urls.map(url=>"  <url><loc>"+escape(url)+"</loc></url>").join("\n")+"\n</urlset>\n","utf8");
console.log("Generated page-specific HTML for "+Object.keys(pages).length+" routes and "+urls.length+" sitemap URLs.");
