import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ArrowUpRight, BookOpen, CalendarDays, CheckCircle2, ChevronDown, Droplets, FileText, Leaf, Scan, ShieldCheck, Sprout, Sun } from "lucide-react";
import { readStoredCarePlan } from "@/lib/diagnosis";
import { useAuth } from "@/contexts/AuthContext";
import { SYMPTOM_ENTRIES } from "@/lib/symptomEntry";
import Navbar from "@/components/Navbar";
import PricingSection from "@/components/PricingSection";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import heroPlants from "@/assets/hero-plants.jpg";
import monstera from "@/assets/plant-monstera.jpg";
import pothos from "@/assets/plant-pothos.jpg";
import fiddle from "@/assets/plant-fiddle.jpg";

const concerns = [
  {key:"yellow", image:monstera, alt:"Monstera foliage", detail:"Explore moisture, light and root conditions."},
  {key:"wilt", image:pothos, alt:"Pothos foliage", detail:"Check the root zone before adding more water."},
  {key:"brown", image:fiddle, alt:"Fiddle-leaf fig foliage", detail:"Look beyond dry air to other possible causes."}
] as const;

const questions = [
  ["Is the plant assessment really free?","Yes. The seven-question assessment, rescue checklist, guides and free PDF are available without signing up or entering a card."],
  ["Can the free check identify a plant from a photo?","No. The free assessment uses your answers. Photo or description-based identification is a Pro feature, and its result is a best guess."],
  ["Where are my plants and notes stored?","Your free checklist and Pro garden records are saved in this browser when storage is available. The AI identifier sends submitted information to the identification service. See the privacy policy for details."],
  ["Do reminders tell me when I must water?","No. They remind you to check the plant. Water only when the root-zone moisture and the plant's needs indicate it is appropriate."],
  ["Do I need a subscription?","Pro is offered as a one-time purchase. No recurring subscription is required for this offer."]
];

export default function Index() {
  const { isPro } = useAuth();
  const [savedPlant, setSavedPlant] = useState("");
  useEffect(() => { setSavedPlant(readStoredCarePlan()?.plantName || ""); }, []);
  const tools = [
    { icon: Leaf, title:"Plant rescue", body:"Explore likely causes from your answers and get a seven-day plan.", href:"/diagnose", label:"Free", action:"Check my plant" },
    { icon: FileText, title:"Printable care guide", body:"Keep your care checklist and personal observations offline.", href:"/free-pdf", label:"Free", action:"Preview a guide" },
    { icon: BookOpen, title:"Care library", body:"Understand soil, light, water and common plant issues.", href:"/guides", label:"Free", action:"Explore guides" },
    { icon: Sprout, title:"My garden", body:"Keep plant records, notes and observations together on this device.", href:isPro?"/my-garden":"/settings", label:"Pro", action:isPro?"Open garden":"Explore Pro" },
    { icon: CalendarDays, title:"Care calendar", body:"Plan moisture checks and record when you actually water.", href:isPro?"/care-calendar":"/settings", label:"Pro", action:isPro?"Open calendar":"Explore Pro" },
    { icon: Scan, title:"AI plant identifier", body:"Explore possible species from a photo or description, then verify the suggestion.", href:isPro?"/plant-identifier":"/settings", label:"Pro", action:isPro?"Open identifier":"Explore Pro" },
  ];
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Navbar />
      <main id="main-content" className="flex-1 pt-24">
        <section className="ph-shell pb-12 md:pb-20">
          <div className="ph-hero">
            <div className="ph-hero-copy">
              <p className="ph-eyebrow"><Sprout className="h-4 w-4" aria-hidden="true"/> Your plant rescue companion</p>
              <h1 className="ph-display mt-5">Happier plants.<br/><em>Less guesswork.</em></h1>
              <p className="mt-5 max-w-lg text-base sm:text-lg leading-relaxed text-muted-foreground">Yellow leaves, wilting or brown tips? Find out what to check first and get a free, personalized seven-day rescue plan.</p>
              <div className="mt-7 flex flex-col sm:flex-row lg:flex-col xl:flex-row gap-3">
                <Button asChild size="lg" className="min-h-14 rounded-full px-6 text-base font-semibold whitespace-normal"><Link to="/diagnose">Start free plant check <ArrowRight aria-hidden="true"/></Link></Button>
                <Button asChild variant="outline" size="lg" className="min-h-14 rounded-full px-6 font-semibold whitespace-normal"><Link to={savedPlant?"/care-plan":"/free-pdf"}>{savedPlant?"Continue my plan":"See a sample care guide"}</Link></Button>
              </div>
              <div className="mt-5 flex flex-wrap gap-x-4 gap-y-2 text-sm text-muted-foreground">
                {["No account","No card","Seven questions"].map(t=><span key={t} className="flex items-center gap-1.5"><CheckCircle2 className="h-4 w-4 text-primary shrink-0" aria-hidden="true"/>{t}</span>)}
              </div>
              {isPro&&<Link className="mt-5 inline-flex items-center gap-2 font-semibold text-primary hover:underline" to="/dashboard">Open my Pro workspace <ArrowRight className="h-4 w-4"/></Link>}
            </div>
            <div className="ph-hero-visual">
              <img src={heroPlants} alt="Green houseplants in an indoor setting" className="absolute inset-0 w-full h-full object-cover" fetchPriority="high" decoding="async"/>
              <div className="ph-hero-shade"/>
              <div className="ph-image-label"><span className="h-2 w-2 rounded-full bg-[#d6e5ad]"/><span>Observe. Understand. Care.</span></div>
              <div className="ph-report-card">
                <div className="flex items-center justify-between gap-2">
                  <p className="ph-eyebrow"><Leaf className="h-4 w-4"/> Example assessment</p>
                  <span className="rounded-full bg-accent px-2.5 py-1 text-[10px] font-semibold text-accent-foreground">Free</span>
                </div>
                <h2 className="font-heading text-2xl sm:text-3xl font-semibold mt-3">Wilting with damp soil?</h2>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">Wilting does not always mean thirst. Inspect the root zone and drainage before adding water.</p>
                <div className="mt-4 border-t border-border pt-3 flex items-center gap-2 text-xs font-medium text-foreground"><Droplets className="h-4 w-4 text-primary shrink-0"/> Check below the surface first.</div>
                <Link to="/diagnose?symptom=wilt" className="mt-4 flex items-center justify-between gap-3 text-sm font-bold text-primary">Explore this symptom <ArrowUpRight className="w-4 h-4 shrink-0"/></Link>
              </div>
            </div>
          </div>
        </section>

        <section className="ph-shell pb-16 md:pb-24" aria-labelledby="symptom-title">
          <div className="ph-section-head"><div><p className="ph-eyebrow">01 / Start with a symptom</p><h2 id="symptom-title" className="ph-section-title mt-3">What's happening to your plant?</h2></div><p className="max-w-sm text-sm leading-relaxed text-muted-foreground">Choose the concern that brought you here. You can change your answer during the check.</p></div>
          <div className="grid gap-3 sm:grid-cols-3">
            {concerns.map(({key,image,alt,detail})=><Link key={key} to={"/diagnose?symptom="+key} className="ph-concern group">
              <img src={image} alt={alt} loading="lazy" decoding="async" className="ph-concern-image"/>
              <div className="min-w-0 flex-1"><h3 className="font-heading text-xl font-bold">{SYMPTOM_ENTRIES[key].label}</h3><p className="mt-1 text-sm leading-relaxed text-muted-foreground">{detail}</p></div>
              <span className="ph-arrow group-hover:bg-primary group-hover:text-primary-foreground"><ArrowUpRight className="h-4 w-4" aria-hidden="true"/></span>
            </Link>)}
          </div>
          <Link to="/diagnose" className="mt-5 inline-flex items-center gap-2 font-semibold text-sm text-primary hover:underline">Something else? See all symptoms <ArrowRight className="h-4 w-4"/></Link>
        </section>

        <section className="ph-method">
          <div className="ph-shell py-12 md:py-20 grid gap-10 lg:grid-cols-[0.8fr_1.2fr] items-start">
            <div><p className="text-xs uppercase tracking-[.18em] font-semibold text-[#d9e8bb]">02 / How it works</p><h2 className="font-heading text-3xl md:text-5xl font-semibold mt-4 leading-tight">A little clarity changes everything.</h2><p className="mt-4 text-sm sm:text-base leading-relaxed text-[#e1ebdd] max-w-md">Start with what you can observe, not a guess. Your result explains a plausible cause, what to inspect, and the next seven days of care.</p><Button asChild variant="gold" className="mt-7 min-h-12 rounded-full"><Link to="/diagnose">Find my next step <ArrowRight/></Link></Button></div>
            <div className="space-y-0">
              {[
                {icon:Leaf,title:"Tell us what you see",body:"Identify the plant if you can, choose symptoms, and answer questions about light, soil and watering."},
                {icon:Sun,title:"Understand the likely cause",body:"Get a questionnaire-based assessment, a suggested first action and a catalog reference when available."},
                {icon:CalendarDays,title:"Follow a seven-day plan",body:"Check your progress daily and save a printable guide. No need to install an app."},
              ].map(({icon:Icon,title,body},i)=><article key={title} className="ph-method-step"><span className="ph-method-number">0{i+1}</span><div className="min-w-0"><h3 className="font-heading text-xl sm:text-2xl font-semibold">{title}</h3><p className="text-sm text-[#e1ebdd] mt-2 leading-relaxed">{body}</p></div><Icon className="h-6 w-6 text-[#d9e8bb] shrink-0" aria-hidden="true"/></article>)}
            </div>
          </div>
        </section>

        <section className="ph-shell py-16 md:py-24" aria-labelledby="tool-title">
          <div className="ph-section-head"><div><p className="ph-eyebrow">03 / Care for the long run</p><h2 id="tool-title" className="ph-section-title mt-3">From rescue to routine.</h2></div><p className="max-w-sm text-sm leading-relaxed text-muted-foreground">Useful tools for the plant in front of you and the collection you want to grow.</p></div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {tools.map(({icon:Icon,title,body,href,label,action})=><article key={title} className="ph-panel ph-tool-card p-5 sm:p-6 flex flex-col"><div className="flex justify-between items-center"><span className="ph-icon"><Icon className="h-5 w-5" aria-hidden="true"/></span><span className={"rounded-full text-xs font-semibold px-3 py-1 "+(label==="Pro"?"bg-accent text-accent-foreground":"bg-muted text-muted-foreground")}>{label}</span></div><h3 className="mt-5 text-2xl font-heading font-semibold">{title}</h3><p className="mt-2 flex-1 text-sm leading-relaxed text-muted-foreground">{body}</p><Link to={href} className="mt-5 flex items-center justify-between gap-3 font-semibold text-sm text-primary hover:underline">{action}<ArrowUpRight className="w-4 h-4 shrink-0"/></Link></article>)}
          </div>
          {savedPlant&&<div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-primary/20 bg-accent p-5"><div><p className="ph-eyebrow">Your saved plan</p><p className="font-heading text-xl font-bold break-words mt-1">{savedPlant}</p></div><Button asChild><Link to="/care-plan">Continue plan <ArrowRight/></Link></Button></div>}
        </section>

        <PricingSection/>
        <section className="ph-shell py-16 md:py-24">
          <div className="grid gap-8 lg:grid-cols-[0.75fr_1.25fr]">
            <div><p className="ph-eyebrow">04 / Good to know</p><h2 className="ph-section-title mt-3">Care with confidence.</h2><p className="text-muted-foreground mt-3 leading-relaxed">Clear guidance, honest limits and no subscription surprises.</p></div>
            <div className="divide-y divide-border border-y border-border">{questions.map(([q,a])=><details key={q} className="ph-faq group"><summary className="flex cursor-pointer items-start justify-between gap-4 font-semibold leading-relaxed text-foreground">{q}<ChevronDown className="w-5 h-5 shrink-0 text-primary transition-transform group-open:rotate-180" aria-hidden="true"/></summary><p className="mt-3 text-sm leading-relaxed text-muted-foreground pr-5">{a}</p></details>)}</div>
          </div>
          <div className="mt-10 flex items-start gap-3 rounded-2xl bg-accent p-5 text-sm text-accent-foreground"><ShieldCheck className="h-5 w-5 shrink-0" aria-hidden="true"/><p>Plant care guidance, not a laboratory diagnosis. <Link className="font-semibold underline" to="/privacy">Privacy</Link> · <Link className="font-semibold underline" to="/terms">Terms</Link></p></div>
        </section>
      </main>
      <Footer/>
    </div>
  );
}
