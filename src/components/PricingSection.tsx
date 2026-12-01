import { Check, Star, ShieldCheck, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { STRIPE_CONFIG } from "@/lib/stripe-config";
import { useAuth } from "@/contexts/AuthContext";

const freeTier = [
  "Seven-question plant assessment",
  "Personalized 7-day rescue care plan",
  "Custom plant-care PDF export",
  "Plant care masterclass guides",
  "No signup required",
];

const proTier = [
  "Personal plant dashboard",
  "Saved garden and plant records",
  "Care calendar and moisture check reminders",
  "AI plant identifier",
  "Plant health tracking and journal",
  "Saved progress through the care lessons",
  "One-time purchase; no subscription",
];

const PricingSection = () => {
  const { isPro } = useAuth();
  const proCtaHref = isPro ? "/dashboard" : "/settings";

  return (
    <section id="pricing" className="py-16 md:py-24 bg-card border-y border-border">
      <div className="container mx-auto px-4">
        <div className="text-center max-w-2xl mx-auto mb-16">
          <span className="inline-block px-4 py-1.5 rounded-full bg-accent text-accent-foreground text-sm font-medium mb-4">
            Simple Pricing
          </span>
          <h2 className="font-heading text-4xl md:text-5xl font-bold text-foreground mb-4">
            Start free. <span className="text-primary">Keep growing with Pro.</span>
          </h2>
          <p className="text-muted-foreground text-lg">
            Use the core rescue tools without an account, or unlock the complete
            personal plant-care workspace with one payment.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 max-w-5xl mx-auto">
          <div className="rounded-[1.75rem] bg-card p-6 sm:p-8 border border-border flex flex-col">
            <div className="mb-6">
              <h3 className="font-heading text-2xl font-bold text-card-foreground">
                Free
              </h3>
              <p className="text-muted-foreground text-sm mt-1">
                Fast plant help with zero signup friction
              </p>
            </div>
            <div className="mb-8">
              <span className="font-heading text-5xl font-bold text-card-foreground">
                $0
              </span>
              <span className="text-muted-foreground ml-2">to use</span>
            </div>
            <ul className="space-y-3 flex-1 mb-8">
              {freeTier.map((item) => (
                <li key={item} className="flex items-start gap-3">
                  <Check className="w-5 h-5 text-primary mt-0.5 shrink-0" />
                  <span className="text-sm text-card-foreground">{item}</span>
                </li>
              ))}
            </ul>
            <Button
              asChild
              variant="heroOutline"
              className="w-full h-12 rounded-xl"
            >
              <Link to="/diagnose">Start Free Assessment</Link>
            </Button>
          </div>

          <div className="pc-pro-offer rounded-[1.75rem] p-6 sm:p-8 shadow-elevated flex flex-col relative overflow-hidden bg-primary text-primary-foreground border-2 border-primary">
            <div className="absolute top-4 right-4 flex items-center gap-1 px-3 py-1 rounded-full bg-secondary text-secondary-foreground text-xs font-bold">
              <Star className="w-3 h-3" />
              ONE-TIME
            </div>
            <div className="mb-6 pt-6">
              <h3 className="font-heading text-2xl font-bold">Pro</h3>
              <p className="text-primary-foreground/70 text-sm mt-1">
                Turn individual rescue plans into an ongoing care routine.
              </p>
            </div>
            <div className="mb-8">
              <span className="font-heading text-5xl font-bold">{STRIPE_CONFIG.pro.price}</span>
              <span className="text-primary-foreground/70 ml-2">one-time</span>
            </div>
            <ul className="space-y-3 flex-1 mb-8">
              {proTier.map((item) => (
                <li key={item} className="flex items-start gap-3">
                  <Check className="w-5 h-5 text-secondary mt-0.5 shrink-0" />
                  <span className="text-sm text-primary-foreground/90">
                    {item}
                  </span>
                </li>
              ))}
            </ul>
            <Button
              asChild
              variant="gold"
              className="w-full h-12 rounded-xl text-base"
            >
              <Link to={proCtaHref}>{isPro ? "Open Pro workspace" : `Unlock Pro — ${STRIPE_CONFIG.pro.price}`}</Link>
            </Button>
            <p className="text-center text-xs text-primary-foreground/90 mt-3">
              Secure Stripe Checkout. One payment. No subscription.
            </p>
            <p className="text-center text-xs text-primary-foreground/90 mt-2">See <Link to="/terms" className="underline">Terms</Link> for service availability and usage limits.</p>
          </div>
        </div>
        <div className="mx-auto mt-6 max-w-5xl rounded-2xl border border-border bg-background p-5 sm:p-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"><div className="flex items-start gap-3"><ShieldCheck className="h-6 w-6 shrink-0 text-primary" aria-hidden="true"/><div><p className="font-semibold">Already purchased Pro?</p><p className="mt-1 text-sm text-muted-foreground">Restore access with the email you used at checkout. Do not pay a second time.</p></div></div><Link to="/restore" className="inline-flex shrink-0 items-center gap-2 text-primary font-semibold text-sm hover:underline">Restore purchase <ArrowRight className="h-4 w-4" aria-hidden="true"/></Link></div>
      </div>
    </section>
  );
};

export default PricingSection;
