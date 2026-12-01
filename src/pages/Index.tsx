import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, BookOpen, CalendarDays, CheckCircle2, FileText, Leaf, Scan, ShieldCheck, Sprout, Droplets, Sun, ArrowUpRight, CircleHelp } from "lucide-react";
import { readStoredCarePlan } from "@/lib/diagnosis";
import { readAssessmentDraft } from "@/lib/assessmentDraft";
import { useAuth } from "@/contexts/AuthContext";
import Navbar from "@/components/Navbar";
import PricingSection from "@/components/PricingSection";
import Footer from "@/components/Footer";
import CarePreview from "@/components/shared/CarePreview";
import { Button } from "@/components/ui/button";
import heroPlants from "@/assets/hero-plants.jpg";

const questions = [
  ["Is the plant assessment free?", "Yes. The seven-question assessment, rescue checklist, guides and printable PDF are available without signing up or entering a card."],
  ["Can the free check identify a plant from a photo?", "The free assessment uses your answers. Photo or description-based identification is a Pro feature. Confirm any suggested identity before following species-specific advice."],
  ["Where are my plants and notes stored?", "Your checklist and Pro garden records are saved in this browser when storage is available. The AI identifier sends submitted information to the identification service. See the privacy policy."],
  ["Do reminders tell me when I must water?", "No. They remind you to inspect moisture. Water only when the root-zone conditions and the plant's needs indicate it is appropriate."],
  ["Do I need a subscription?", "Pro is offered as a one-time purchase, with AI usage limits. There is no recurring subscription for this offer."],
];

export default function Index() {
  const { isPro } = useAuth();
  const [savedPlan] = useState(readStoredCarePlan);
  const [draft] = useState(readAssessmentDraft);
  const tasks = [
    { icon: Leaf, title: "Something looks wrong", body: "Yellow leaves, drooping, brown tips or pests? Check the conditions before treating.", href: "/diagnose", action: draft ? "Resume assessment" : "Check my plant", tone: "mint", label: "Free assessment" },
    { icon: FileText, title: "Make a care plan", body: "Take a practical seven-day rescue checklist offline, with space for your observations.", href: savedPlan ? "/care-plan" : "/free-pdf", action: savedPlan ? "Open saved plan" : "Preview a report", tone: "clay", label: "Free guide" },
    { icon: BookOpen, title: "Learn what plants need", body: "Search the species reference library and explore watering, light, soil and pests.", href: "/guides", action: "Explore the library", tone: "gold", label: "Free reference" },
  ];
  const proTools = [
    { icon: Sprout, title: "My garden", body: "Keep individual plants, notes and observations organized.", to: "/my-garden" },
    { icon: CalendarDays, title: "Care calendar", body: "Know when to check moisture and record actual care.", to: "/care-calendar" },
    { icon: Scan, title: "Plant identifier", body: "Explore likely species from a photo or description.", to: "/plant-identifier" },
  ];
  return <div className="min-h-screen flex flex-col bg-background">
    <Navbar />
    <main id="main-content" className="flex-1 pc-landing pc-v2-landing" data-product-design="botanical-studio-v2">
      <section className="pc-v2-shell pt-24 pb-10 sm:pt-28 sm:pb-14">
        <div className="pc-v2-hero">
          <div className="pc-v2-hero-copy">
            <div className="pc-v2-kicker"><Sprout className="h-4 w-4" aria-hidden="true"/> Your personal plant care companion</div>
            <h1 className="pc-v2-display">Happier plants.<br/><em>Better days.</em></h1>
            <p className="pc-v2-intro">Less guesswork, more growing. Understand what your houseplant is telling you and get a clear plan for what to do next.</p>
            <div className="pc-v2-hero-actions">
              <Link className="pc-v2-primary" to="/diagnose">{draft ? "Continue free plant check" : "Start free plant check"}<ArrowRight className="h-5 w-5 shrink-0" aria-hidden="true"/></Link>
              <Link className="pc-v2-secondary" to={savedPlan ? "/care-plan" : "/free-pdf"}>{savedPlan ? "Continue my plan" : "See a sample care guide"}<ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true"/></Link>
            </div>
            <div className="pc-v2-proof">{["No account", "No card", "Seven questions"].map(t=><span key={t}><CheckCircle2 className="h-4 w-4" aria-hidden="true"/>{t}</span>)}</div>
            {draft && <p className="pc-v2-resume">Saved assessment: <strong>{draft.answers.plantName}</strong> · Question {draft.step} of 7</p>}
            {isPro && <Link className="pc-v2-resume inline-flex items-center gap-2 underline underline-offset-4" to="/dashboard">Open my Pro workspace <ArrowRight className="h-4 w-4"/></Link>}
          </div>
          <div className="pc-v2-hero-photo">
            <img src={heroPlants} alt="Lush indoor houseplants" fetchPriority="high" decoding="async" />
            <div className="pc-v2-photo-label"><span className="pc-v2-photo-dot"/> THE CARE STUDIO</div>
            <div className="pc-v2-photo-note">
              <span className="pc-v2-note-icon"><Droplets className="h-5 w-5" aria-hidden="true"/></span>
              <div><p className="text-xs font-semibold tracking-wider uppercase text-primary">A little care science</p><p className="mt-1 font-heading text-lg font-bold leading-tight">Wilting is not always thirst.</p><p className="mt-2 text-sm leading-relaxed text-muted-foreground">Check moisture below the surface before reaching for the watering can.</p></div>
            </div>
          </div>
        </div>
        <div className="pc-v2-feature-strip">
          <div><Leaf aria-hidden="true"/><span><strong>Understand</strong><small>Likely causes, not guesses</small></span></div>
          <div><CalendarDays aria-hidden="true"/><span><strong>Take action</strong><small>Seven-day rescue checklist</small></span></div>
          <div><ShieldCheck aria-hidden="true"/><span><strong>Stay in control</strong><small>Free tools, no sign-up</small></span></div>
        </div>
      </section>
      <section aria-labelledby="task-heading" className="pc-v2-shell pb-14 sm:pb-20">
        <div className="pc-v2-section-head"><div><p className="ph-eyebrow">01 / Your next step</p><h2 id="task-heading" className="pc-v2-heading">What does your plant need?</h2></div><p>Choose the task that matters today. You can start with one plant, or build a routine for your entire collection.</p></div>
        <div className="pc-v2-task-grid">
          {tasks.map(({icon:Icon,title,body,href,action,tone,label})=><Link key={title} to={href} className={"pc-v2-task pc-v2-task-"+tone}>
            <div className="pc-v2-task-top"><span className="pc-v2-task-icon"><Icon aria-hidden="true"/></span><span className="pc-v2-task-label">{label}</span></div>
            <h3>{title}</h3><p>{body}</p><span className="pc-v2-task-action">{action}<ArrowUpRight className="h-5 w-5 shrink-0" aria-hidden="true"/></span>
          </Link>)}
        </div>
        {savedPlan && <div className="pc-v2-saved"><div><p className="ph-eyebrow">Your saved rescue plan</p><h3 className="mt-2 font-heading text-2xl font-bold break-words">{savedPlan.plantName}</h3><p className="mt-1 text-sm text-muted-foreground">{savedPlan.checklistState.filter(Boolean).length} of {savedPlan.rescueDays.length} steps completed</p></div><Button asChild size="lg" className="rounded-full"><Link to="/care-plan">Continue plan <ArrowRight/></Link></Button></div>}
      </section>
      <div className="pc-v2-preview-wrap"><CarePreview /></div>
      <section className="pc-v2-shell py-14 sm:py-24">
        <div className="pc-v2-section-head"><div><p className="ph-eyebrow">02 / Grow with a routine</p><h2 className="pc-v2-heading">Meet your plant workspace.</h2></div><p>Go beyond a single rescue plan. Pro brings your garden, reminders and species discovery together with one purchase.</p></div>
        <div className="pc-v2-workspace-grid">
          <article className="pc-v2-editorial">
            <div className="pc-v2-editorial-image"><img src={heroPlants} alt="" loading="lazy" decoding="async"/></div>
            <div className="pc-v2-editorial-copy"><span>PLANTASTIC HAVEN / PRO</span><h3>Make space for a greener life.</h3><p>Track what your plants need, what you've done, and what you should check next.</p><Link to={isPro ? "/dashboard" : "/settings"}>{isPro ? "Open workspace" : "Discover Pro"}<ArrowRight className="h-4 w-4"/></Link></div>
          </article>
          <div className="pc-v2-pro-list">
            {proTools.map(({icon:Icon,title,body,to})=><Link key={to} to={isPro ? to : "/settings"} className="pc-v2-pro-row"><span className="pc-v2-task-icon"><Icon aria-hidden="true"/></span><div><h3>{title}</h3><p>{body}</p></div><ArrowUpRight className="h-5 w-5 shrink-0" aria-hidden="true"/></Link>)}
            <p className="text-xs text-muted-foreground leading-relaxed px-2">Your records are stored in this browser. Export a backup before changing devices. AI identification offers suggestions, not guaranteed results.</p>
          </div>
        </div>
      </section>
      <section className="pc-v2-method"><div className="pc-v2-shell pc-v2-method-grid">
        <div><span className="pc-v2-kicker"><Sun className="h-4 w-4" aria-hidden="true"/> Care with evidence</span><h2>Small checks.<br/>Healthier habits.</h2><p>Notice the conditions, make one considered change, and observe how the plant responds.</p></div>
        <div>{[{icon:Droplets,title:"Check before watering",body:"Look at root-zone moisture and drainage, not just the calendar."},{icon:BookOpen,title:"Use species references",body:"Match the plant before following species-specific advice."},{icon:ShieldCheck,title:"Understand the limits",body:"Care guidance is not a laboratory diagnosis. AI results need confirmation."}].map(({icon:Icon,title,body})=><article key={title}><Icon className="h-6 w-6 shrink-0" aria-hidden="true"/><div><h3>{title}</h3><p>{body}</p></div></article>)}</div>
      </div></section>
      <PricingSection/>
      <section className="pc-v2-shell py-14 sm:py-20">
        <div className="pc-v2-section-head"><div><p className="ph-eyebrow"><CircleHelp className="h-4 w-4"/> 03 / Helpful answers</p><h2 className="pc-v2-heading">Good to know.</h2></div><p>Clear answers about your plant care, your data and Pro access.</p></div>
        <div className="pc-v2-faq">{questions.map(([q,a])=><details key={q}><summary>{q}<span aria-hidden="true">+</span></summary><p>{a}</p></details>)}</div>
        <p className="mt-7 text-sm text-muted-foreground">Read our <Link to="/privacy" className="text-primary underline">Privacy Policy</Link> and <Link to="/terms" className="text-primary underline">Terms</Link> for more information.</p>
      </section>
    </main>
    <Footer/>
  </div>;
}
