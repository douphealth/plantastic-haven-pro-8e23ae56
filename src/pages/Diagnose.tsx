import { useState, useEffect, useRef } from "react";
import { clearAssessmentDraft, emptyAssessment, readAssessmentDraft, saveAssessmentDraft } from "@/lib/assessmentDraft";
import { Link, useSearchParams } from "react-router-dom";
import { lookupCatalogPlant } from "@/lib/plantCatalog";
import { buildCarePlan, CARE_PLAN_STORAGE_KEY, type CarePlan } from "@/lib/diagnosis";
import { useAuth } from "@/contexts/AuthContext";
import SpeciesGuidance from "@/components/shared/SpeciesGuidance";
import { STRIPE_CONFIG } from "@/lib/stripe-config";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/use-toast";
import {
  Leaf,
  Activity,
  Sun,
  Droplets,
  Container,
  User,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Sparkles,
  CheckCircle2,
  FileText,
  BookOpen,
  Calendar,
  XCircle,
  HelpCircle
} from "lucide-react";

// Types
interface QuizAnswers {
  plantName: string;
  mainProblem: string;
  lightLevel: string;
  wateringFrequency: string;
  potDrainage: string;
  soilMoisture: string;
  experienceLevel: string;
}

const POPULAR_PLANTS = [
  "Monstera deliciosa",
  "Snake Plant (Sansevieria)",
  "Fiddle Leaf Fig (Ficus lyrata)",
  "Pothos (Devil's Ivy)",
  "ZZ Plant (Zamioculcas zamiifolia)",
  "Aloe Vera",
  "Peace Lily (Spathiphyllum)",
  "Peacock plant (Goeppertia makoyana)",
  "Spider Plant (Chlorophytum comosum)",
  "Boston Fern",
  "Rubber Plant (Ficus elastica)",
  "Jade Plant"
];

 const Diagnose = () => {
  const { isPro, loading: accessLoading } = useAuth();
  const [searchParams] = useSearchParams();
  const requestedPlant = lookupCatalogPlant(searchParams.get("plant") || "");
  const resultHeading = useRef<HTMLHeadingElement>(null);
  const { toast } = useToast();
  const requestedName = requestedPlant?.scientific_name || requestedPlant?.name || "";
  const [initialDraft] = useState(() => {
    const draft = readAssessmentDraft();
    return draft && (!requestedName || draft.answers.plantName === requestedName) ? draft : null;
  });
  const [step, setStep] = useState(initialDraft?.step ?? 1);
  const [planSaved, setPlanSaved] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const [draftTouched, setDraftTouched] = useState(Boolean(initialDraft));
  const [draftStatus, setDraftStatus] = useState<"idle" | "saved" | "unavailable">(initialDraft ? "saved" : "idle");
  const questionCard = useRef<HTMLDivElement>(null);
  const previousStep = useRef(step);
  const [answers, setAnswers] = useState<QuizAnswers>(() => initialDraft?.answers || emptyAssessment(requestedName));

  const [diagnosisResult, setDiagnosisResult] = useState<CarePlan | null>(null);

  useEffect(() => {
    if (showResults) resultHeading.current?.focus();
  }, [showResults]);

  useEffect(() => {
    if (!draftTouched || showResults) return;
    if (!answers.plantName.trim()) {
      setDraftStatus(clearAssessmentDraft() ? "idle" : "unavailable");
      return;
    }
    setDraftStatus(saveAssessmentDraft(step, answers) ? "saved" : "unavailable");
  }, [answers, step, draftTouched, showResults]);

  useEffect(() => {
    if (previousStep.current !== step && !showResults) {
      const heading = questionCard.current?.querySelector<HTMLHeadingElement>("h2");
      heading?.focus();
    }
    previousStep.current = step;
  }, [step, showResults]);

  const resetAssessment = () => {
    const cleared = clearAssessmentDraft();
    setDraftTouched(false);
    setDraftStatus(cleared ? "idle" : "unavailable");
    setStep(1);
    setShowResults(false);
    setPlanSaved(false);
    setDiagnosisResult(null);
    setAnswers(emptyAssessment());
  };

  const updateAnswer = (key: keyof QuizAnswers, value: string) => {
    setDraftTouched(true);
    setAnswers(prev => ({ ...prev, [key]: value }));
  };

  const handleNext = () => {
    if (step === 1 && !answers.plantName.trim()) {
      toast({
        title: "Plant Name Required 🌿",
        description: "Please select or type your plant's name to proceed.",
        variant: "destructive"
      });
      return;
    }
    if (step === 2 && !answers.mainProblem) {
      toast({
        title: "Please select a problem ⚠️",
        description: "Selecting your plant's symptom helps us diagnose correctly.",
        variant: "destructive"
      });
      return;
    }
    if (step === 3 && !answers.lightLevel) {
      toast({
        title: "Light level required ☀️",
        description: "Tell us how much sun your plant receives.",
        variant: "destructive"
      });
      return;
    }
    if (step === 4 && !answers.wateringFrequency) {
      toast({
        title: "Watering frequency required 💧",
        description: "How often do you usually water?",
        variant: "destructive"
      });
      return;
    }
    if (step === 5 && !answers.potDrainage) {
      toast({
        title: "Drainage details required 🪴",
        description: "Select your drainage option.",
        variant: "destructive"
      });
      return;
    }
    if (step === 6 && !answers.soilMoisture) {
      toast({
        title: "Soil moisture required",
        description: "How does the soil feel right now?",
        variant: "destructive"
      });
      return;
    }
    if (step === 7 && !answers.experienceLevel) {
      toast({
        title: "Experience level required",
        description: "This is the last question.",
        variant: "destructive"
      });
      return;
    }

    setDraftTouched(true);
    if (step < 7) {
      setStep(prev => prev + 1);
    } else {
      const plan = buildCarePlan(answers);
      try {
        localStorage.setItem(CARE_PLAN_STORAGE_KEY, JSON.stringify(plan));
        setPlanSaved(true);
        clearAssessmentDraft();
        setDraftTouched(false);
      } catch {
        setPlanSaved(false);
        saveAssessmentDraft(step, answers);
      }
      setDiagnosisResult(plan);
      setShowResults(true);
    }
  };

  const handleBack = () => {
    if (step > 1) {
      setStep(prev => prev - 1);
    }
  };

  const currentProgress = ((step - 1) / 7) * 100;

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Navbar />

      <main id="main-content" className="pc-v2-assessment flex-grow pt-24 pb-16">
        <div className="container mx-auto px-4 max-w-2xl">
          {!showResults && (
            <div ref={questionCard} className="pc-v2-question-card bg-card border border-border rounded-2xl p-6 md:p-8 shadow-card animate-fade-in-up">
              <header className="mb-6 space-y-3">
                <p className="ph-eyebrow"><Leaf className="h-4 w-4" aria-hidden="true"/> Free plant assessment</p>
                <h1 className="font-heading text-3xl font-bold text-foreground">Houseplant problem checker</h1>
                <p className="text-sm leading-relaxed text-muted-foreground">Answer seven questions about your plant's conditions to get a practical, personalized rescue checklist.</p>
                <div className="flex flex-wrap items-center justify-between gap-2 min-h-6">
                  <p role="status" className="text-xs text-muted-foreground">
                    {draftStatus === "saved" ? "Draft saved on this device." : draftStatus === "unavailable" ? "Draft could not be saved. Keep this page open." : "No sign-up or payment required."}
                  </p>
                  {draftTouched && <Button type="button" variant="ghost" size="sm" onClick={resetAssessment}>Discard draft &amp; restart</Button>}
                </div>
              </header>
              {/* Progress and Step */}
              <div className="flex items-center justify-between mb-4">
                <span className="text-xs font-bold text-primary uppercase tracking-wider">
                  Question {step} of 7
                </span>
                <span className="text-xs text-muted-foreground">
                  {Math.round(currentProgress)}% Complete
                </span>
              </div>
              <Progress aria-label="Assessment progress" value={currentProgress} className="h-2 mb-8 bg-muted" />
              <p className="mb-6 text-sm text-muted-foreground">Free assessment · 7 questions · No email needed</p>

              {/* Question 1: Plant Name */}
              {step === 1 && (
                <div className="space-y-6">
                  <div className="space-y-2">
                    <h2 tabIndex={-1} className="text-2xl font-bold font-heading text-foreground outline-none">
                      What is your plant's name?
                    </h2>
                    <p className="text-sm text-muted-foreground font-body">
                      Select a plant or type its name. If you are unsure, enter Unknown plant.
                    </p>
                  </div>
                  <Input
                    type="text"
                    placeholder="e.g. Fiddle Leaf Fig, Monstera..."
                    value={answers.plantName}
                    onChange={(e) => updateAnswer("plantName", e.target.value)}
                    aria-label="Plant name"
                    maxLength={120}
                    className="h-12 rounded-xl border-border focus:ring-primary text-base"
                  />
                  <div className="space-y-2">
                    <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider block">
                      Popular Choices
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {POPULAR_PLANTS.map(plant => (
                        <button
                          key={plant}
                          type="button"
                          aria-pressed={answers.plantName === plant}
                         onClick={() => updateAnswer("plantName", plant)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all duration-150 ${
                            answers.plantName === plant
                              ? "bg-primary border-primary text-white"
                              : "bg-background border-border text-foreground hover:border-primary/50"
                          }`}
                        >
                          {plant}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Question 2: Main Problem */}
              {step === 2 && (
                <div className="space-y-6">
                  <div className="space-y-2">
                    <h2 tabIndex={-1} className="text-2xl font-bold font-heading text-foreground outline-none">
                      What is the main problem?
                    </h2>
                    <p className="text-sm text-muted-foreground font-body">
                      Select the primary symptom you see on your plant.
                    </p>
                  </div>
                  <div className="grid grid-cols-1 gap-2">
                    {[
                      { value: "Yellowing leaves", label: "Leaves turning yellow" },
                      { value: "Brown leaf tips/edges", label: "Crispy brown leaf tips or outer edges" },
                      { value: "Wilting or drooping leaves", label: "Leaves drooping or wilting down" },
                      { value: "Slow growth or no new leaves", label: "Growth has stalled completely" },
                      { value: "White spots, powdery coating, or residue", label: "White spots or powdery coating" },
                      { value: "Visible tiny insects or pests", label: "Tiny bugs crawling or webbing on stems/leaves" },
                      { value: "Severe leaf drop", label: "Leaves falling off rapidly" },
                      { value: "Stems feeling mushy/dark at base (root rot signs)", label: "Mushy base or black, soft stems" }
                    ].map(opt => (
                      <button
                        key={opt.value}
                        type="button"
                        aria-pressed={answers.mainProblem === opt.value}
                         onClick={() => updateAnswer("mainProblem", opt.value)}
                        className={`w-full text-left p-4 rounded-xl border text-sm font-semibold transition-all flex items-center justify-between ${
                          answers.mainProblem === opt.value
                            ? "bg-primary/5 border-primary text-primary shadow-sm"
                            : "bg-background border-border text-foreground hover:border-primary/30"
                        }`}
                      >
                        <span>{opt.label}</span>
                        {answers.mainProblem === opt.value && <CheckCircle2 className="w-5 h-5 text-primary shrink-0 ml-2" />}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Question 3: Light Level */}
              {step === 3 && (
                <div className="space-y-6">
                  <div className="space-y-2">
                    <h2 tabIndex={-1} className="text-2xl font-bold font-heading text-foreground outline-none">
                      What light level does it get?
                    </h2>
                    <p className="text-sm text-muted-foreground font-body">
                      Describe the light exposure in its current location.
                    </p>
                  </div>
                  <div className="grid grid-cols-1 gap-2">
                    {[
                      { value: "Direct sun", label: "Direct Sun (hot rays shine directly on leaves)" },
                      { value: "Bright indirect", label: "Bright Indirect (well-lit, next to a window but no direct rays)" },
                      { value: "Medium / filtered light", label: "Medium / Filtered (a few feet away, or sheer curtains)" },
                      { value: "Low light / dark corner", label: "Low Light / Dark Corner (far from windows)" }
                    ].map(opt => (
                      <button
                        key={opt.value}
                        type="button"
                        aria-pressed={answers.lightLevel === opt.value}
                         onClick={() => updateAnswer("lightLevel", opt.value)}
                        className={`w-full text-left p-4 rounded-xl border text-sm font-semibold transition-all flex items-center justify-between ${
                          answers.lightLevel === opt.value
                            ? "bg-primary/5 border-primary text-primary shadow-sm"
                            : "bg-background border-border text-foreground hover:border-primary/30"
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <Sun className="w-4 h-4 text-muted-foreground" />
                          <span>{opt.label}</span>
                        </div>
                        {answers.lightLevel === opt.value && <CheckCircle2 className="w-5 h-5 text-primary shrink-0 ml-2" />}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Question 4: Watering Frequency */}
              {step === 4 && (
                <div className="space-y-6">
                  <div className="space-y-2">
                    <h2 tabIndex={-1} className="text-2xl font-bold font-heading text-foreground outline-none">
                      How often do you water it?
                    </h2>
                    <p className="text-sm text-muted-foreground font-body">
                      Select your general watering schedule.
                    </p>
                  </div>
                  <div className="grid grid-cols-1 gap-2">
                    {[
                      { value: "Every single day", label: "Every day" },
                      { value: "Every 2 to 3 days", label: "Every 2–3 days" },
                      { value: "Once a week (regularly)", label: "Once a week" },
                      { value: "Every 10 to 14 days (moderately)", label: "Every 10–14 days" },
                      { value: "Only when completely dry (every 3-4 weeks/monthly)", label: "Only when dry (monthly)" }
                    ].map(opt => (
                      <button
                        key={opt.value}
                        type="button"
                        aria-pressed={answers.wateringFrequency === opt.value}
                         onClick={() => updateAnswer("wateringFrequency", opt.value)}
                        className={`w-full text-left p-4 rounded-xl border text-sm font-semibold transition-all flex items-center justify-between ${
                          answers.wateringFrequency === opt.value
                            ? "bg-primary/5 border-primary text-primary shadow-sm"
                            : "bg-background border-border text-foreground hover:border-primary/30"
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <Droplets className="w-4 h-4 text-muted-foreground" />
                          <span>{opt.label}</span>
                        </div>
                        {answers.wateringFrequency === opt.value && <CheckCircle2 className="w-5 h-5 text-primary shrink-0 ml-2" />}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Question 5: Pot Drainage */}
              {step === 5 && (
                <div className="space-y-6">
                  <div className="space-y-2">
                    <h2 tabIndex={-1} className="text-2xl font-bold font-heading text-foreground outline-none">
                      Does the pot have drainage holes?
                    </h2>
                    <p className="text-sm text-muted-foreground font-body">
                      Drainage is critical for root oxygen access.
                    </p>
                  </div>
                  <div className="grid grid-cols-1 gap-2">
                    {[
                      { value: "Has drainage holes", label: "Yes, it has drainage holes (saucer below)" },
                      { value: "No drainage holes", label: "No, it has no drainage holes (closed bottom)" },
                      { value: "Self-watering pot", label: "Self-watering (built-in reservoir)" }
                    ].map(opt => (
                      <button
                        key={opt.value}
                        type="button"
                        aria-pressed={answers.potDrainage === opt.value}
                         onClick={() => updateAnswer("potDrainage", opt.value)}
                        className={`w-full text-left p-4 rounded-xl border text-sm font-semibold transition-all flex items-center justify-between ${
                          answers.potDrainage === opt.value
                            ? "bg-primary/5 border-primary text-primary shadow-sm"
                            : "bg-background border-border text-foreground hover:border-primary/30"
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <Container className="w-4 h-4 text-muted-foreground" />
                          <span>{opt.label}</span>
                        </div>
                        {answers.potDrainage === opt.value && <CheckCircle2 className="w-5 h-5 text-primary shrink-0 ml-2" />}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Question 6: Soil Moisture */}
              {step === 6 && (
                <div className="space-y-6">
                  <div className="space-y-2">
                    <h2 tabIndex={-1} className="text-2xl font-bold font-heading text-foreground outline-none">
                      How does the soil feel right now?
                    </h2>
                    <p className="text-sm text-muted-foreground font-body">
                      Touch the soil or use a finger to test it.
                    </p>
                  </div>
                  <div className="grid grid-cols-1 gap-2">
                    {[
                      { value: "Always soggy, wet, or muddy", label: "Soggy / muddy (dripping wet)" },
                      { value: "Damp and moist", label: "Damp / moist (feels like a wrung-out sponge)" },
                      { value: "Bone dry all the way down", label: "Bone dry all the way down" },
                      { value: "Crusty/dry on top but wet/damp deep below", label: "Crusty on top but wet/damp below" }
                    ].map(opt => (
                      <button
                        key={opt.value}
                        type="button"
                        aria-pressed={answers.soilMoisture === opt.value}
                         onClick={() => updateAnswer("soilMoisture", opt.value)}
                        className={`w-full text-left p-4 rounded-xl border text-sm font-semibold transition-all flex items-center justify-between ${
                          answers.soilMoisture === opt.value
                            ? "bg-primary/5 border-primary text-primary shadow-sm"
                            : "bg-background border-border text-foreground hover:border-primary/30"
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <Droplets className="w-4 h-4 text-muted-foreground" />
                          <span>{opt.label}</span>
                        </div>
                        {answers.soilMoisture === opt.value && <CheckCircle2 className="w-5 h-5 text-primary shrink-0 ml-2" />}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Question 7: Experience Level */}
              {step === 7 && (
                <div className="space-y-6">
                  <div className="space-y-2">
                    <h2 tabIndex={-1} className="text-2xl font-bold font-heading text-foreground outline-none">
                      What is your gardening experience?
                    </h2>
                    <p className="text-sm text-muted-foreground font-body">
                      Helps us adapt our advice to your level.
                    </p>
                  </div>
                  <div className="grid grid-cols-1 gap-2">
                    {[
                      { value: "Complete Beginner", label: "Complete Beginner (I own 1–2 plants)" },
                      { value: "Intermediate", label: "Intermediate (I have successfully kept plants alive)" },
                      { value: "Advanced", label: "Advanced (I propagate and mix my own substrates)" }
                    ].map(opt => (
                      <button
                        key={opt.value}
                        type="button"
                        aria-pressed={answers.experienceLevel === opt.value}
                         onClick={() => updateAnswer("experienceLevel", opt.value)}
                        className={`w-full text-left p-4 rounded-xl border text-sm font-semibold transition-all flex items-center justify-between ${
                          answers.experienceLevel === opt.value
                            ? "bg-primary/5 border-primary text-primary shadow-sm"
                            : "bg-background border-border text-foreground hover:border-primary/30"
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <User className="w-4 h-4 text-muted-foreground" />
                          <span>{opt.label}</span>
                        </div>
                        {answers.experienceLevel === opt.value && <CheckCircle2 className="w-5 h-5 text-primary shrink-0 ml-2" />}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Actions Footer */}
              <div className="mt-8 pt-6 border-t border-border flex items-center justify-between">
                {step > 1 ? (
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={handleBack}
                    className="rounded-xl flex items-center gap-2 font-semibold text-muted-foreground hover:text-foreground"
                  >
                    <ArrowLeft className="w-4 h-4" /> Back
                  </Button>
                ) : (
                  <div />
                )}

                <Button
                  type="button"
                  onClick={handleNext}
                  className="rounded-xl bg-primary hover:bg-primary/95 text-white font-bold px-6 py-5 flex items-center gap-2"
                >
                  {step === 7 ? "Get Diagnosis" : "Next"} <ArrowRight className="w-4 h-4" />
                </Button>
              </div>
            </div>
          )}

          {/* Diagnosis Results Display */}
          {showResults && diagnosisResult && (
            <div className="space-y-8 animate-fade-in-up">
              {/* Header Badge */}
              <div className="bg-card border border-border rounded-2xl p-6 md:p-8 shadow-card space-y-4">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-red-500/10 border border-red-500/20 text-red-600 text-xs font-bold uppercase tracking-wider">
                  <AlertTriangle className="w-3.5 h-3.5" /> Assessment complete
                </div>

                <h1 ref={resultHeading} tabIndex={-1} className="text-2xl sm:text-3xl font-bold font-heading text-foreground">
                  Assessment for {diagnosisResult.plantName}
                  <br />
                  <span className="text-primary">{diagnosisResult.title}</span>
                </h1>

                <p className="text-sm text-muted-foreground font-body leading-relaxed border-t border-border pt-4">
                  {diagnosisResult.description}
                </p>
                <p className="text-sm text-muted-foreground">Based on your questionnaire answers, not a laboratory test or photo analysis. Confirm the signs before treating.</p>
              </div>

              {/* What to do today */}
              <div className="bg-amber-500/5 border border-amber-500/20 rounded-2xl p-6 md:p-8 space-y-3">
                <h3 className="text-lg font-bold font-heading text-foreground flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-amber-600" /> WHAT TO DO TODAY:
                </h3>
                <p className="text-sm text-foreground font-body leading-relaxed font-medium">
                  {diagnosisResult.whatToDoToday}
                </p>
              </div>

              {/* 7-Day Rescue Plan Preview */}
              <div className="bg-card border border-border rounded-2xl p-6 md:p-8 shadow-card space-y-4">
                <h3 className="text-lg font-bold font-heading text-foreground flex items-center gap-2">
                  <Calendar className="w-5 h-5 text-primary" /> 7-Day Rescue Sequence
                </h3>
                <p className="text-xs text-muted-foreground font-body mb-4">
                  {planSaved ? <>Saved on this device. Track your daily progress in <Link to="/care-plan" className="text-primary hover:underline font-bold">Care Plan</Link>.</> : "Your browser could not save this checklist. You can still read the plan below."}
                </p>
                <div className="space-y-3">
                  {diagnosisResult.rescueDays.map((dayText, index) => (
                    <div key={index} className="flex gap-3 items-start text-sm border-b border-border/40 pb-2.5 last:border-0 last:pb-0">
                      <div className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center text-primary text-xs font-bold shrink-0 mt-0.5">
                        {index + 1}
                      </div>
                      <span className="text-foreground/80 font-body font-medium">{dayText}</span>
                    </div>
                  ))}
                </div>
              </div>

              <SpeciesGuidance name={diagnosisResult.plantName} />

              {/* Advice Grid */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-card border border-border rounded-xl p-5 shadow-sm space-y-2">
                  <h4 className="font-bold text-foreground text-sm flex items-center gap-1.5 font-heading">
                    <Droplets className="w-4 h-4 text-blue-500" /> Watering Advice
                  </h4>
                  <p className="text-xs text-muted-foreground leading-relaxed font-body">
                    {diagnosisResult.wateringAdvice}
                  </p>
                </div>

                <div className="bg-card border border-border rounded-xl p-5 shadow-sm space-y-2">
                  <h4 className="font-bold text-foreground text-sm flex items-center gap-1.5 font-heading">
                    <Sun className="w-4 h-4 text-amber-500" /> Light Advice
                  </h4>
                  <p className="text-xs text-muted-foreground leading-relaxed font-body">
                    {diagnosisResult.lightAdvice}
                  </p>
                </div>

                <div className="bg-card border border-border rounded-xl p-5 shadow-sm space-y-2">
                  <h4 className="font-bold text-foreground text-sm flex items-center gap-1.5 font-heading">
                    <Container className="w-4 h-4 text-emerald-600" /> Soil & Pot Advice
                  </h4>
                  <p className="text-xs text-muted-foreground leading-relaxed font-body">
                    {diagnosisResult.soilPotAdvice}
                  </p>
                </div>
              </div>

              {/* Mistakes to avoid */}
              <div className="bg-red-500/5 border border-red-500/10 rounded-2xl p-6 md:p-8 space-y-3">
                <h3 className="text-lg font-bold font-heading text-foreground flex items-center gap-2">
                  <XCircle className="w-5 h-5 text-red-500" /> Mistakes to Avoid:
                </h3>
                <ul className="list-disc pl-5 text-sm text-foreground font-body space-y-1.5">
                  {diagnosisResult.mistakes.map((mistake, idx) => (
                    <li key={idx}>{mistake}</li>
                  ))}
                </ul>
              </div>

              {/* Related Articles */}
              {diagnosisResult.relatedGuides && diagnosisResult.relatedGuides.length > 0 && (
                <div className="bg-card border border-border rounded-2xl p-6 md:p-8 shadow-card space-y-4">
                  <h3 className="text-lg font-bold font-heading text-foreground flex items-center gap-2">
                    <BookOpen className="w-5 h-5 text-primary" /> Recommended Care Guides
                  </h3>
                  <div className="grid grid-cols-1 gap-2.5">
                    {diagnosisResult.relatedGuides.map((guide, idx) => (
                      <Link
                        key={idx}
                        to={guide.link}
                        className="p-3.5 rounded-xl border border-border hover:border-primary/40 bg-background hover:bg-primary/5 transition-all text-sm font-semibold flex items-center justify-between text-foreground hover:text-primary"
                      >
                        <span>{guide.title}</span>
                        <ArrowRight className="w-4 h-4 text-muted-foreground" />
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              <section aria-labelledby="continue-care-title" className="rounded-2xl border border-primary/25 bg-primary/5 p-5 sm:p-8 space-y-4">
                <div className="flex items-center gap-2 text-primary text-sm font-semibold">
                  <Sparkles className="h-5 w-5" aria-hidden="true" /> Continue caring for your plant
                </div>
                <h3 id="continue-care-title" className="font-heading text-xl font-bold text-foreground">
                  {isPro ? "Keep your progress in your garden" : "Turn your rescue plan into a lasting care routine"}
                </h3>
                {isPro ? (
                  <p className="text-sm text-muted-foreground">Open your garden or identify a plant from a photo with your existing Pro access.</p>
                ) : (
                  <>
                    <p className="text-sm text-muted-foreground">Your assessment and seven-day plan stay free. Pro adds tools for ongoing care:</p>
                    <ul className="space-y-2 text-sm text-foreground">
                      {["AI plant identification from photos", "Saved plant records and care calendar", "Plant health journal and progress tracking"].map((feature) => (
                        <li key={feature} className="flex items-start gap-2"><CheckCircle2 className="h-4 w-4 shrink-0 text-primary mt-0.5" aria-hidden="true" />{feature}</li>
                      ))}
                    </ul>
                  </>
                )}
                {!accessLoading && (
                  <div className="flex flex-col sm:flex-row gap-3">
                    <Button asChild className="min-h-12 rounded-xl font-bold">
                      <Link to={isPro ? "/my-garden" : "/settings"}>{isPro ? "Open My Garden" : `Unlock Pro — ${STRIPE_CONFIG.pro.price}`} <ArrowRight className="h-4 w-4 ml-2" /></Link>
                    </Button>
                    {isPro && <Button asChild variant="outline" className="min-h-12 rounded-xl"><Link to="/plant-identifier">Identify a Plant</Link></Button>}
                  </div>
                )}
                {!isPro && <p className="text-xs text-muted-foreground">One-time payment · No subscription · Secure Stripe Checkout</p>}
              </section>

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row gap-4 pt-4">
                {planSaved && <Button
                  asChild
                  size="lg"
                  className="flex-1 rounded-xl bg-primary text-white font-bold h-14 hover:scale-[1.02] transition-transform shadow-md"
                >
                  <Link to="/free-pdf" className="flex items-center justify-center gap-2">
                    <FileText className="w-5 h-5" /> Generate Free PDF Care Guide
                  </Link>
                </Button>}

                <Button
                  type="button"
                  variant="outline"
                  onClick={resetAssessment}
                  className="rounded-xl border-border hover:bg-accent font-semibold h-14"
                >
                  Diagnose Another Plant
                </Button>
              </div>
            </div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default Diagnose;
