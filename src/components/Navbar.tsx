import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Menu, Leaf, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetDescription, SheetTrigger } from "@/components/ui/sheet";
import { useAuth } from "@/contexts/AuthContext";

const navLinks = [{label:"Plant check",href:"/diagnose"},{label:"Care plan",href:"/care-plan"},{label:"Free PDF",href:"/free-pdf"},{label:"Guides",href:"/guides"}];
const Navbar=()=>{
  const [open,setOpen]=useState(false);
  const {pathname}=useLocation();
  const {isPro}=useAuth();
  const links=[...navLinks,{label:isPro?"My workspace":"Pro",href:isPro?"/dashboard":"/settings"}];
  return <header className="fixed top-0 inset-x-0 z-40 border-b border-border bg-background/95 backdrop-blur-md">
    <nav aria-label="Main navigation" className="mx-auto max-w-7xl px-5 sm:px-8 flex h-[68px] items-center justify-between gap-4">
      <Link to="/" className="flex items-center gap-2 shrink-0" aria-label="PlantasticHaven ProCare home">
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-primary-foreground"><Leaf className="h-5 w-5" aria-hidden="true"/></span>
        <span className="font-heading font-bold leading-none text-lg sm:text-xl">Plantastic<span className="text-primary">Haven</span><span className="block font-body text-[10px] font-medium tracking-widest uppercase text-muted-foreground">ProCare</span></span>
      </Link>
      <div className="hidden lg:flex items-center gap-5">{links.map(({label,href})=><Link key={href} to={href} aria-current={pathname===href?"page":undefined} className={pathname===href?"text-sm font-bold text-primary":"text-sm font-medium text-muted-foreground hover:text-foreground"}>{label}</Link>)}</div>
      <Button asChild className="hidden lg:inline-flex rounded-full h-11"><Link to="/diagnose">Free plant check <ArrowRight /></Link></Button>
      <Sheet open={open} onOpenChange={setOpen}><SheetTrigger asChild><Button variant="outline" size="icon" className="lg:hidden rounded-full" aria-label="Open navigation"><Menu/></Button></SheetTrigger>
        <SheetContent side="right" className="w-[min(90vw,360px)] overflow-y-auto"><SheetTitle>PlantasticHaven</SheetTitle><SheetDescription>Choose your next plant care task.</SheetDescription>
          <div className="mt-8 space-y-2">{[{label:"Home",href:"/"},...links].map(({label,href})=><Link onClick={()=>setOpen(false)} key={href} to={href} aria-current={pathname===href?"page":undefined} className={"block rounded-xl p-3 font-medium "+(pathname===href?"bg-accent text-accent-foreground":"hover:bg-muted")}>{label}</Link>)}</div>
          <Button asChild className="mt-6 w-full rounded-full h-12"><Link onClick={()=>setOpen(false)} to="/diagnose">Start free check <ArrowRight/></Link></Button>
        </SheetContent>
      </Sheet>
    </nav>
  </header>
};
export default Navbar;
