import { Check, ArrowRight, ShieldCheck, Sprout } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { STRIPE_CONFIG } from "@/lib/stripe-config";
import { useAuth } from "@/contexts/AuthContext";

const freeTier=["Seven-question plant assessment","Personalized seven-day rescue plan","Printable care guide and observation tracker","Plant care guides","No account or card required"];
const proTier=["Personal plant dashboard and saved garden","Care calendar and moisture-check reminders","AI identification from photo or description","Plant health journal and recorded observations","Saved progress through care lessons","One-time purchase; no subscription"];
export default function PricingSection(){
  const {isPro}=useAuth();
  return <section id="pricing" className="ph-pricing border-y border-border py-16 md:py-24">
    <div className="ph-shell">
      <div className="ph-section-head"><div><p className="ph-eyebrow">One purchase. More tools.</p><h2 className="ph-section-title mt-3">Start free. Grow with Pro.</h2></div><p className="max-w-sm text-sm text-muted-foreground leading-relaxed">Keep the free rescue tools, or unlock the personal workspace when you want ongoing care.</p></div>
      <div className="grid gap-4 md:grid-cols-2 max-w-5xl mx-auto">
        <article className="ph-panel p-6 sm:p-9 flex flex-col">
          <div className="flex items-center justify-between gap-3"><h3 className="font-heading text-2xl font-semibold">Free</h3><span className="text-sm text-muted-foreground">Get started</span></div>
          <div className="mt-5 flex flex-wrap items-baseline gap-2"><span className="font-heading text-5xl font-semibold">$0</span><span className="text-sm text-muted-foreground">No card needed</span></div>
          <div className="border-t border-border mt-6 pt-5 flex-1"><p className="font-semibold mb-4 text-sm">Included in your free plan</p><ul className="space-y-3">{freeTier.map(t=><li key={t} className="flex items-start gap-3 text-sm leading-relaxed"><Check className="h-5 w-5 text-primary shrink-0" aria-hidden="true"/>{t}</li>)}</ul></div>
          <Button asChild variant="outline" className="mt-8 min-h-12 rounded-full"><Link to="/diagnose">Start Free Assessment <ArrowRight/></Link></Button>
        </article>
        <article className="ph-pro-offer p-6 sm:p-9 flex flex-col">
          <div className="flex items-center justify-between gap-3"><h3 className="font-heading text-2xl font-semibold flex items-center gap-2"><Sprout className="h-5 w-5"/> Pro</h3><span className="rounded-full bg-[#d9e8bb] px-3 py-1.5 text-xs font-bold text-[#233d2c]">ONE-TIME</span></div>
          <div className="mt-5 flex flex-wrap items-baseline gap-2"><span className="font-heading text-5xl font-semibold">{STRIPE_CONFIG.pro.price}</span><span className="text-sm text-[#e1ebdd]">One payment</span></div>
          <div className="border-t border-white/20 mt-6 pt-5 flex-1"><p className="font-semibold mb-4 text-sm">Your ongoing plant care workspace</p><ul className="space-y-3">{proTier.map(t=><li key={t} className="flex items-start gap-3 text-sm leading-relaxed text-[#f0f5ed]"><Check className="h-5 w-5 text-[#d9e8bb] shrink-0" aria-hidden="true"/>{t}</li>)}</ul></div>
          <Button asChild variant="gold" className="mt-8 min-h-12 rounded-full whitespace-normal"><Link to={isPro?"/dashboard":"/settings"}>{isPro?"Open Pro workspace":`Unlock Pro — ${STRIPE_CONFIG.pro.price}`} <ArrowRight/></Link></Button>
          <p className="flex items-start justify-center gap-2 text-xs text-[#e1ebdd] mt-4"><ShieldCheck className="h-4 w-4 shrink-0"/> Secure Stripe Checkout · No recurring subscription</p>
          <p className="text-center text-xs text-[#e1ebdd] mt-2">See <Link to="/terms" className="underline">Terms</Link> for service availability and usage limits.</p>
        </article>
      </div>
    </div>
  </section>;
}
