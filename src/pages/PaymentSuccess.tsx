import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  CheckCircle,
  Sparkles,
  ArrowRight,
  Loader2,
  AlertTriangle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import AppLayout from "@/components/shared/AppLayout";
import { useAuth } from "@/contexts/AuthContext";
import { verifyCheckout } from "@/lib/proAccess";

type VerifyState = "checking" | "verified" | "failed" | "storage-blocked";

const REASON_MESSAGES: Record<string, string> = {
  unpaid: "Stripe has not confirmed the payment yet. Some payment methods take a few minutes. Try again shortly.",
  incomplete: "This checkout was not completed, so no charge was made.",
  refunded: "This payment was refunded, so Pro is not active.",
  disputed: "This payment is under dispute, so Pro is paused until it is resolved.",
  not_found: "We could not find this checkout. If you were charged, use Restore purchase in Settings.",
};

const PaymentSuccess = () => {
  const [searchParams] = useSearchParams();
  const { refreshPro } = useAuth();
  const [state, setState] = useState<VerifyState>("checking");
  const [message, setMessage] = useState("Verifying your Stripe payment...");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;

    const verify = async () => {
      setState("checking");
      const sessionId = searchParams.get("session_id") || "";
      if (!sessionId) {
        setState("failed");
        setMessage("This page needs the checkout reference from Stripe. If you paid, use Restore purchase in Settings.");
        return;
      }
      // Stripe can redirect a moment before the payment settles; retry briefly.
      let result = await verifyCheckout(sessionId);
      for (let i = 0; i < 3 && !cancelled && result.data && !result.data.isPro && result.data.reason === "unpaid"; i++) {
        await new Promise((resolve) => setTimeout(resolve, 2500));
        result = await verifyCheckout(sessionId);
      }
      if (cancelled) return;

      if (result.code === "PRO_STORAGE_UNAVAILABLE") {
        setState("storage-blocked");
        setMessage(result.error || "Payment verified. Enable browser storage and restore Pro. Do not pay again.");
        return;
      }
      if (result.error || !result.data?.isPro) {
        setState("failed");
        setMessage(
          result.error ||
            REASON_MESSAGES[result.data?.reason || ""] ||
            "We could not verify a completed Pro payment. No Pro access has been granted."
        );
        return;
      }

      const active = await refreshPro();
      if (cancelled) return;
      if (!active) {
        setState("storage-blocked");
        setMessage("Your payment was verified, but Pro could not be activated in this browser. Restore with your purchase email. Do not pay again.");
        return;
      }
      setState("verified");
      setMessage(
        `Payment verified. Pro is active for ${result.data.email}. To use Pro on another device, choose Restore purchase there and enter this email.`
      );
    };

    void verify().catch(() => {
      if (cancelled) return;
      setState("failed");
      setMessage("We could not finish activating Pro. If you paid, do not pay again: restore your purchase using your checkout email.");
    });

    return () => {
      cancelled = true;
    };
  }, [searchParams, attempt, refreshPro]);

  if (state === "checking") {
    return (
      <AppLayout>
        <div className="max-w-lg mx-auto text-center py-20 space-y-5">
          <Loader2 className="w-12 h-12 animate-spin text-primary mx-auto" />
          <h1 className="font-heading text-3xl font-bold text-foreground">
            Confirming your purchase
          </h1>
          <p className="text-muted-foreground">{message}</p>
        </div>
      </AppLayout>
    );
  }

  if (state === "failed" || state === "storage-blocked") {
    return (
      <AppLayout>
        <div className="max-w-lg mx-auto text-center py-20 space-y-6">
          <div className="w-20 h-20 rounded-full bg-destructive/10 flex items-center justify-center mx-auto">
            <AlertTriangle className="w-10 h-10 text-destructive" />
          </div>
          <h1 className="font-heading text-3xl font-bold text-foreground">
            {state === "storage-blocked" ? "Payment verified — activation needs attention" : "Payment not verified"}
          </h1>
          <p className="text-muted-foreground">{message}</p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Button variant="hero" className="rounded-xl" onClick={() => setAttempt((n) => n + 1)}>
              Check again
            </Button>
            <Button asChild variant="outline" className="rounded-xl">
              <Link to="/restore">Restore purchase</Link>
            </Button>
          </div>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="max-w-lg mx-auto text-center py-16 space-y-6">
        <div className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center mx-auto">
          <CheckCircle className="w-10 h-10 text-primary" />
        </div>
        <h1 className="font-heading text-4xl font-bold text-foreground">
          Pro is active
        </h1>
        <p className="text-muted-foreground text-lg">{message}</p>
        <div className="bg-card rounded-2xl p-6 border border-border shadow-card text-left space-y-3">
          <h3 className="font-heading font-semibold text-card-foreground flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-secondary" /> Your Pro workspace
          </h3>
          {[
            "Personal plant dashboard",
            "Saved garden and care calendar",
            "AI plant identifier",
            "Plant health journal",
            "Ask-the-editors email help",
            "Premium care sequences",
          ].map((perk) => (
            <div
              key={perk}
              className="flex items-center gap-2 text-sm text-muted-foreground"
            >
              <CheckCircle className="w-4 h-4 text-primary shrink-0" />
              {perk}
            </div>
          ))}
        </div>
        <div className="flex gap-3 justify-center">
          <Button asChild variant="hero" className="rounded-xl">
            <Link to="/dashboard">
              Go to Dashboard <ArrowRight className="w-4 h-4 ml-2" />
            </Link>
          </Button>
          <Button asChild variant="outline" className="rounded-xl">
            <Link to="/plant-identifier">Try AI Scanner</Link>
          </Button>
        </div>
      </div>
    </AppLayout>
  );
};

export default PaymentSuccess;
