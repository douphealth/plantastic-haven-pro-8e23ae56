import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowDown, ArrowRight, ArrowUpRight, BookOpen, CalendarDays, Droplets, FileText, Leaf, Scan, ShieldCheck, Sprout } from "lucide-react";
import { readStoredCarePlan } from "@/lib/diagnosis";
import { readAssessmentDraft } from "@/lib/assessmentDraft";
import { useAuth } from "@/contexts/AuthContext";
import Navbar from "@/components/Navbar";
import PricingSection from "@/components/PricingSection";
import Footer from "@/components/Footer";
import CarePreview from "@/components/shared/CarePreview";
import "./field-desk.css";

const questions = [
  ["Is the plant assessment free?", "Yes. The seven-question assessment, rescue checklist, guides and printable PDF are available without signing up or entering a card."],
  ["Can the free check identify a plant from a photo?", "The free assessment uses your answers. Photo or description-based identification is a Pro feature. Confirm any suggested identity before following species-specific advice."],
  ["Where are my plants and notes stored?", "Your checklist and Pro garden records are saved in this browser when storage is available. The AI identifier sends submitted information to the identification service. See the privacy policy."],
  ["Do reminders tell me when I must water?", "No. They remind you to inspect moisture. Water only when the root-zone conditions and the plant's needs indicate it is appropriate."],
  ["Do I need a subscription?", "Pro is offered as a one-time purchase, with AI usage limits. There is no recurring subscription for this offer."],
];

const proTools = [
  { icon: Sprout, title: "My garden", body: "Keep individual plants and observations together.", to: "/my-garden" },
  { icon: CalendarDays, title: "Care calendar", body: "Get reminders to check moisture, not to water by the clock.", to: "/care-calendar" },
  { icon: Scan, title: "Plant identifier", body: "Explore possible species from a photo or description.", to: "/plant-identifier" },
];

export default function Index() {
  const { isPro } = useAuth();
  const [savedPlan] = useState(readStoredCarePlan);
  const [draft] = useState(readAssessmentDraft);
  const tasks = [
    { icon: Leaf, title: "Check a plant", body: "Use its leaves, light and root-zone conditions to narrow down what might be wrong.", href: "/diagnose", action: draft ? "Resume assessment" : "Check my plant", label: "Assess" },
    { icon: FileText, title: "Take your plan offline", body: "Print a seven-day checklist with room for notes, or return to your saved progress.", href: savedPlan ? "/care-plan" : "/free-pdf", action: savedPlan ? "Open saved plan" : "Preview a report", label: "Act" },
    { icon: BookOpen, title: "Find a care reference", body: "Search the library by common or scientific name and see species-specific advice.", href: "/guides", action: "Explore the library", label: "Learn" },
  ];

  return <div className="pc-desk-page min-h-screen flex flex-col">
    <a className="pc-desk-skip" href="#main-content">Skip to content</a>
    <Navbar fieldDesk />
    <main id="main-content" tabIndex={-1} className="pc-desk flex-1" data-product-design="field-desk-v3">
      <section className="pc-desk-shell pc-desk-hero" aria-labelledby="pc-desk-heading">
        <div className="pc-desk-mast">
          <span><Leaf aria-hidden="true" size={14} /> The houseplant care studio</span>
          <span>Field desk <span className="pc-desk-mast-slash">/</span> 01</span>
        </div>
        <div className="pc-desk-cover">
          <div className="pc-desk-cover-copy">
            <h1 id="pc-desk-heading">Read the signs.<br /><em>Help it thrive.</em></h1>
            <p className="pc-desk-intro">Yellow leaves, drooping or brown tips? Answer seven questions to get a seven-day rescue plan for your houseplant.</p>
            <div className="pc-desk-actions">
              <Link className="pc-desk-action pc-desk-action-primary" to="/diagnose">{draft ? "Continue free plant check" : "Start free plant check"}<ArrowRight aria-hidden="true" size={19} /></Link>
              <a className="pc-desk-action pc-desk-action-quiet" href="#care-preview-heading">Try example<ArrowDown aria-hidden="true" size={16} /></a>
            </div>
            <ul className="pc-desk-proof" aria-label="Free plant check details">
              <li><ShieldCheck size={16} aria-hidden="true" /> No sign-up or card</li>
              <li><FileText size={16} aria-hidden="true" /> Printable checklist</li>
            </ul>
            {draft && <p className="pc-desk-state">Saved assessment: <strong>{draft.answers.plantName}</strong> · Question {draft.step} of 7</p>}
            {savedPlan && <Link className="pc-desk-state pc-desk-text-link" to="/care-plan">Continue my saved plan <ArrowRight size={16} aria-hidden="true" /></Link>}
            {isPro && <Link className="pc-desk-state pc-desk-text-link" to="/dashboard">Open my Pro workspace <ArrowRight size={16} aria-hidden="true" /></Link>}
          </div>
          <CarePreview />
        </div>
      </section>

      <section aria-labelledby="task-heading" className="pc-desk-tools">
        <div className="pc-desk-shell">
          <div className="pc-desk-section-head">
            <div><p className="pc-desk-kicker"><span>01</span> Free tools</p><h2 id="task-heading">One plant. A clear next step.</h2></div>
            <p>Start with a plant check, print your plan, or find out what a particular species needs.</p>
          </div>
          <div className="pc-desk-tool-grid">
            {tasks.map(({ icon: Icon, title, body, href, action, label }, i) => <Link key={title} to={href} className="pc-desk-tool">
              <div className="pc-desk-tool-top"><span><Icon size={20} aria-hidden="true" /></span><small>0{i + 1} / {label}</small></div>
              <h3>{title}</h3>
              <p>{body}</p>
              <span className="pc-desk-tool-action">{action}<ArrowUpRight size={19} aria-hidden="true" /></span>
            </Link>)}
          </div>
          {savedPlan && <div className="pc-desk-saved"><div><p className="pc-desk-kicker">Saved on this device</p><h3>{savedPlan.plantName}</h3><p>{savedPlan.checklistState.filter(Boolean).length} of {savedPlan.rescueDays.length} steps completed</p></div><Link className="pc-desk-action pc-desk-action-primary" to="/care-plan">Continue plan <ArrowRight size={18} aria-hidden="true" /></Link></div>}
        </div>
      </section>

      <section className="pc-desk-method" aria-labelledby="pc-desk-method-heading">
        <div className="pc-desk-shell pc-desk-method-grid">
          <div><p className="pc-desk-kicker"><span>02</span> A better habit</p><h2 id="pc-desk-method-heading">Look first.<br />Then act.</h2><p>Wilting can happen in dry or wet potting mix. Look at root-zone moisture, light and drainage before deciding what to change.</p><Link className="pc-desk-text-link" to="/guides?article=survival-guide&day=0">Read the watering lesson <ArrowUpRight size={17} aria-hidden="true" /></Link></div>
          <div className="pc-desk-method-note">
            <Droplets size={28} aria-hidden="true" /><div><h3>Check, don’t just water.</h3><p>A calendar can remind you to look. It can’t tell you whether the root zone is ready for water.</p></div>
          </div>
        </div>
      </section>

      <section className="pc-desk-shell pc-desk-workspace" aria-labelledby="pc-desk-workspace-heading">
        <div className="pc-desk-section-head">
          <div><p className="pc-desk-kicker"><span>03</span> Optional Pro workspace</p><h2 id="pc-desk-workspace-heading">Care for the whole collection.</h2></div>
          <p>Keep a garden journal and check reminders. The rescue tools stay free.</p>
        </div>
        <div className="pc-desk-workspace-row">
          {proTools.map(({ icon: Icon, title, body, to }) => <Link key={to} to={isPro ? to : "/settings"} className="pc-desk-workspace-link">
            <Icon size={21} aria-hidden="true" /><div><h3>{title}</h3><p>{body}</p></div><ArrowUpRight size={18} aria-hidden="true" />
          </Link>)}
        </div>
        <p className="pc-desk-workspace-note">Garden records stay in this browser. Export a backup before switching devices. Confirm any suggested plant identity before following species-specific advice.</p>
      </section>

      <PricingSection />

      <section className="pc-desk-shell pc-desk-faq" aria-labelledby="pc-desk-faq-heading">
        <div><p className="pc-desk-kicker"><span>04</span> Field notes</p><h2 id="pc-desk-faq-heading">Good to know.</h2><p className="pc-desk-legal">Read the <Link to="/privacy">Privacy Policy</Link> and <Link to="/terms">Terms</Link>.</p></div>
        <div className="pc-desk-questions">{questions.map(([q, a]) => <details key={q}><summary>{q}<span aria-hidden="true">+</span></summary><p>{a}</p></details>)}</div>
      </section>
    </main>
    <Footer />
  </div>;
}
