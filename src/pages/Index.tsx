import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, BookOpen, CalendarDays, CheckCircle2, FileText, Leaf, Scan, ShieldCheck, Sprout } from "lucide-react";
import { readStoredCarePlan } from "@/lib/diagnosis";
import { readAssessmentDraft } from "@/lib/assessmentDraft";
import { useAuth } from "@/contexts/AuthContext";
import Navbar from "@/components/Navbar";
import PricingSection from "@/components/PricingSection";
import Footer from "@/components/Footer";
import CarePreview from "@/components/shared/CarePreview";
import { Button } from "@/components/ui/button";
import heroPlants from "@/assets/hero-plants.jpg";

const Index = () => {
  const { isPro } = useAuth();
  const [savedPlant, setSavedPlant] = useState("");
  const [draft] = useState(readAssessmentDraft);
  useEffect(() => { setSavedPlant(readStoredCarePlan()?.plantName || ""); }, []);
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Navbar />
      <main id="main-content" className="flex-1 pt-24 pc-landing">
        <section className="pc-hero mx-auto max-w-7xl px-5 sm:px-8 pb-12 md:pb-20">
          <div className="grid items-center gap-9 lg:grid-cols-[1fr_1fr] lg:gap-14">
            <div className="py-4 lg:py-12">
              <p className="ph-eyebrow"><Sprout className="h-4 w-4" aria-hidden="true" /> PlantasticHaven ProCare</p>
              <h1 className="mt-5 max-w-3xl font-heading text-[clamp(2.8rem,5.5vw,5.5rem)] font-bold leading-[1.02] tracking-[-0.045em] text-foreground">
                Happier plants.<br/><span className="text-primary">Clearer care.</span>
              </h1>
              <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted-foreground">
                Stop guessing what your houseplant needs. Explore likely causes of yellow leaves, wilting or brown tips, then get a clear seven-day action plan built around your answers.
              </p>
              <div className="mt-8 flex flex-col sm:flex-row gap-3">
                <Button asChild size="lg" className="min-h-14 rounded-full px-7 font-semibold text-base whitespace-normal">
                  <Link to="/diagnose">{draft ? "Continue free plant check" : "Start free plant check"} <ArrowRight aria-hidden="true" /></Link>
                </Button>
                <Button asChild variant="outline" size="lg" className="min-h-14 rounded-full px-7 font-semibold whitespace-normal">
                  <Link to={savedPlant ? "/care-plan" : "/free-pdf"}>{savedPlant ? "Continue my plan" : "See a sample care guide"}</Link>
                </Button>
              </div>
              <div className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted-foreground">
                {["No account", "No card", "Seven questions"].map(t=><span key={t} className="flex items-center gap-1.5"><CheckCircle2 className="h-4 w-4 text-primary" aria-hidden="true"/>{t}</span>)}
              </div>
              {draft && <p className="mt-4 text-sm text-muted-foreground">Saved assessment for <strong className="text-foreground">{draft.answers.plantName}</strong> · Question {draft.step} of 7</p>}
              {isPro && <Link className="mt-6 inline-flex gap-2 items-center font-semibold text-primary hover:underline" to="/dashboard">Open my Pro workspace <ArrowRight className="h-4 w-4"/></Link>}
            </div>
            <div className="pc-hero-image relative overflow-hidden rounded-[2rem] border border-border bg-muted min-h-[330px]">
              <img src={heroPlants} alt="Green houseplants in an indoor setting" className="absolute inset-0 h-full w-full object-cover" fetchPriority="high" decoding="async" />
              <div className="relative flex min-h-[390px] sm:min-h-[470px] lg:min-h-[590px] items-end p-4 sm:p-7 bg-gradient-to-t from-black/70 via-transparent to-black/10">
                <div className="w-full max-w-sm rounded-2xl bg-card p-5 sm:p-6 shadow-elevated text-card-foreground">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-primary"><Leaf className="h-4 w-4" aria-hidden="true"/> Example assessment</div>
                  <h2 className="font-heading text-2xl font-semibold mt-3">Wilting with damp soil?</h2>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">Wilting does not always mean thirst. Check drainage and moisture below the surface before adding water.</p>
                  <Link to="/diagnose" className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-primary hover:underline">Check your plant <ArrowRight className="h-4 w-4"/></Link>
                </div>
              </div>
            </div>
          </div>
        </section>
        <section className="border-y border-border bg-card/60">
          <div className="mx-auto max-w-7xl px-5 sm:px-8 grid gap-5 py-9 sm:grid-cols-3">
            {[
              { icon: Leaf, title:"Understand symptoms", body:"Compare soil, light, drainage and watering to explore plausible causes." },
              { icon: CalendarDays, title:"Make a practical plan", body:"Get a seven-day checklist and check progress at your own pace." },
              { icon: FileText, title:"Keep your care guide", body:"Customize the printable report and save it as a PDF on your device." }
            ].map(({icon: Icon,title,body},i)=><article key={title} className="flex items-start gap-4"><div className="ph-icon"><Icon className="h-5 w-5" aria-hidden="true"/></div><div><p className="text-xs text-muted-foreground font-medium">0{i+1}</p><h2 className="font-heading text-lg font-bold mt-1">{title}</h2><p className="text-sm leading-relaxed text-muted-foreground mt-1">{body}</p></div></article>)}
          </div>
        </section>
        <CarePreview />
        <section className="mx-auto max-w-7xl px-5 sm:px-8 py-16 md:py-24">
          <div className="max-w-2xl mb-9"><p className="ph-eyebrow">From rescue to routine</p><h2 className="mt-3 font-heading text-3xl md:text-4xl font-bold">A care toolkit that grows with you.</h2><p className="mt-3 text-muted-foreground">Start with a free rescue plan. When you are ready, organize your whole collection in the Pro workspace.</p></div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[
              { icon: Leaf, title:"Plant rescue", body:"Seven questions, likely causes and what to do next.", href:"/diagnose", label:"Free", action:"Start assessment" },
              { icon: FileText, title:"Printable care guide", body:"Keep your own checklist, notes and care information offline.", href:"/free-pdf", label:"Free", action:"Open PDF preview" },
              { icon: BookOpen, title:"Care library", body:"Search the species reference catalog and explore practical care lessons.", href:"/guides", label:"Free", action:"Read guides" },
              { icon: Sprout, title:"My garden", body:"Save plant records and keep notes for your collection on this device.", href:isPro?"/my-garden":"/settings", label:"Pro", action:isPro?"Open garden":"Explore Pro" },
              { icon: CalendarDays, title:"Care calendar", body:"See upcoming care checks and record when you actually water.", href:isPro?"/care-calendar":"/settings", label:"Pro", action:isPro?"Open calendar":"Explore Pro" },
              { icon: Scan, title:"AI plant identifier", body:"Use a photo or description to explore likely species. Confirm the result before relying on it.", href:isPro?"/plant-identifier":"/settings", label:"Pro", action:isPro?"Open identifier":"Explore Pro" },
            ].map(({icon:Icon,title,body,href,label,action})=><article key={title} className="pc-tool ph-panel p-6 flex flex-col"><div className="flex justify-between items-center"><span className="ph-icon"><Icon className="h-5 w-5" aria-hidden="true"/></span><span className="text-xs font-semibold tracking-wide text-muted-foreground">{label}</span></div><h3 className="mt-5 text-xl font-heading font-bold">{title}</h3><p className="mt-2 flex-1 text-sm leading-relaxed text-muted-foreground">{body}</p><Link to={href} className="mt-5 flex items-center gap-2 font-semibold text-sm text-primary hover:underline">{action}<ArrowRight className="w-4 h-4"/></Link></article>)}
          </div>
          {savedPlant && <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-primary/20 bg-accent p-5"><div><p className="text-xs text-accent-foreground font-bold uppercase tracking-wide">Your saved plan</p><p className="font-heading text-xl font-bold break-words">{savedPlant}</p></div><Button asChild><Link to="/care-plan">Continue plan <ArrowRight /></Link></Button></div>}
        </section>
        <section className="pc-trust border-y border-border bg-card"><div className="mx-auto max-w-7xl px-5 sm:px-8 py-9 grid gap-5 md:grid-cols-3">{[{title:"Care that explains why",body:"Assessment advice comes from your reported conditions. Species references are shown when matched."},{title:"Your records, your control",body:"Garden records are stored in this browser. Export a backup in Settings before changing devices or clearing data."},{title:"Clear limits, no surprises",body:"Photo identification is a best-effort suggestion. Pro is a one-time purchase; AI requests have usage limits."}].map(item=><article key={item.title} className="flex gap-3"><ShieldCheck className="h-6 w-6 text-primary shrink-0" aria-hidden="true"/><div><h3 className="font-heading text-lg font-bold">{item.title}</h3><p className="mt-2 text-sm text-muted-foreground leading-relaxed">{item.body}</p></div></article>)}</div></section>
        <PricingSection />
        <section className="mx-auto max-w-5xl px-5 sm:px-8 py-12 md:py-16">
          <div className="grid gap-8 md:grid-cols-[0.7fr_1.3fr]">
            <div><p className="ph-eyebrow">Good to know</p><h2 className="font-heading font-bold text-3xl mt-3">Care with confidence.</h2><p className="text-sm text-muted-foreground mt-3">Transparent tools, not promises of a certain diagnosis.</p></div>
            <div className="divide-y divide-border border-y border-border">
              {[
                ["Is the plant assessment really free?","Yes. The seven-question assessment, rescue checklist, guides and free PDF are available without signing up or entering a card."],
                ["Can the free check identify a plant from a photo?","No. The free assessment uses your answers. Photo or description-based identification is a Pro feature, and its result is a best guess."],
                ["Where are my plants and notes stored?","Your free checklist and Pro garden records are saved in this browser when storage is available. The AI identifier sends submitted information to the identification service. See the privacy policy for details."],
                ["Do reminders tell me when I must water?","No. They remind you to check the plant. Water only when the root-zone moisture and the plant's needs indicate it is appropriate."],
                ["Do I need a subscription?","Pro is offered as a one-time purchase. No recurring subscription is required for this offer."]
              ].map(([q,a])=><details key={q} className="py-4 group"><summary className="cursor-pointer font-semibold leading-relaxed text-foreground">{q}</summary><p className="mt-3 text-sm leading-relaxed text-muted-foreground">{a}</p></details>)}
            </div>
          </div>
          <div className="mt-10 flex items-center gap-3 rounded-2xl bg-muted/50 border border-border p-4 text-sm text-muted-foreground"><ShieldCheck className="h-5 w-5 shrink-0 text-primary" aria-hidden="true"/><p>Plant care guidance, not a laboratory diagnosis. <Link className="font-semibold text-primary hover:underline" to="/privacy">Privacy</Link> · <Link className="font-semibold text-primary hover:underline" to="/terms">Terms</Link></p></div>
        </section>
      </main>
      <Footer/>
    </div>
  );
};
export default Index;
