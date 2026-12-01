import { Link, useLocation } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { LayoutDashboard, Leaf, Calendar, Scan, Settings, Menu, Mail, ArrowLeft, Sprout } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetDescription, SheetTrigger } from "@/components/ui/sheet";
const navItems=[{to:"/dashboard",label:"Overview",icon:LayoutDashboard},{to:"/my-garden",label:"My garden",icon:Leaf},{to:"/care-calendar",label:"Care calendar",icon:Calendar},{to:"/plant-identifier",label:"Plant identifier",icon:Scan},{to:"/email-sequences",label:"Care lessons",icon:Mail},{to:"/settings",label:"Settings",icon:Settings}];
const AppLayout=({children}:{children:ReactNode})=>{
  const {pathname}=useLocation();
  const {email}=useAuth();
  const [open,setOpen]=useState(false);
  const links=<nav aria-label="Pro workspace" className="space-y-1.5">{navItems.map(({to,label,icon:Icon})=>{
    const active=pathname===to||(to==="/my-garden"&&pathname.startsWith("/plant/"));
    return <Link key={to} to={to} onClick={()=>setOpen(false)} aria-current={active?"page":undefined} className={"flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold "+(active?"bg-primary text-primary-foreground":"text-muted-foreground hover:bg-accent hover:text-accent-foreground")}><Icon className="h-5 w-5 shrink-0" aria-hidden="true"/>{label}</Link>
  })}</nav>;
  return <div className="ph-workspace min-h-screen lg:grid lg:grid-cols-[255px_minmax(0,1fr)]">
    <aside className="ph-workspace-aside hidden lg:flex lg:sticky lg:top-0 lg:h-screen flex-col border-r border-border p-5 overflow-y-auto">
      <Link to="/" className="mb-9 flex items-center gap-3"><span className="ph-icon"><Sprout className="h-5 w-5"/></span><div><p className="font-heading text-lg font-bold">PlantasticHaven</p><p className="text-xs text-muted-foreground">Pro workspace</p></div></Link>
      <p className="ph-eyebrow mb-3 px-3">Workspace</p>{links}
      <div className="mt-auto pt-6 space-y-3"><Link to="/" className="flex gap-2 items-center text-sm font-medium text-muted-foreground hover:text-primary"><ArrowLeft className="h-4 w-4"/> Free tools</Link><p className="text-xs text-muted-foreground break-all">{email || "Pro workspace"}</p><p className="text-xs text-muted-foreground">Garden records stay in this browser.</p></div>
    </aside>
    <div className="min-w-0">
      <header className="flex lg:hidden items-center justify-between gap-3 border-b border-border bg-card px-4 py-3"><Link to="/" className="flex items-center gap-2 font-heading font-bold"><Sprout className="text-primary h-5 w-5"/>PlantasticHaven</Link>
        <Sheet open={open} onOpenChange={setOpen}><SheetTrigger asChild><Button variant="outline" size="icon" aria-label="Open workspace menu"><Menu/></Button></SheetTrigger><SheetContent side="left" className="w-[min(90vw,340px)] overflow-y-auto"><SheetTitle>Pro workspace</SheetTitle><SheetDescription>Your garden and care tools</SheetDescription><div className="mt-6">{links}</div><Link onClick={()=>setOpen(false)} to="/" className="mt-6 flex items-center gap-2 text-sm text-primary"><ArrowLeft className="h-4 w-4"/>Free tools</Link></SheetContent></Sheet>
      </header>
      <main id="main-content" className="min-w-0 px-4 py-6 sm:p-7 lg:p-10">{children}</main>
    </div>
  </div>
};
export default AppLayout;
