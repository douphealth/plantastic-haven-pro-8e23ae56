import { lazy, Suspense, useEffect } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/contexts/AuthContext";
import PremiumRoute from "@/components/shared/PremiumRoute";
import { pageMetadata, canonicalFor } from "@/lib/pageMetadata";
const Index = lazy(() => import("./pages/Index"));
const NotFound = lazy(() => import("./pages/NotFound"));
const Diagnose = lazy(() => import("./pages/Diagnose"));
const CarePlan = lazy(() => import("./pages/CarePlan"));
const FreePDF = lazy(() => import("./pages/FreePDF"));
const PlantGuides = lazy(() => import("./pages/PlantGuides"));
const Restore = lazy(() => import("./pages/Restore"));
const Dashboard = lazy(() => import("./pages/Dashboard"));
const MyGarden = lazy(() => import("./pages/MyGarden"));
const PlantDetail = lazy(() => import("./pages/PlantDetail"));
const CareCalendar = lazy(() => import("./pages/CareCalendar"));
const PlantIdentifier = lazy(() => import("./pages/PlantIdentifier"));
const Community = lazy(() => import("./pages/Community"));
const Settings = lazy(() => import("./pages/Settings"));
const PaymentSuccess = lazy(() => import("./pages/PaymentSuccess"));
const EmailSequences = lazy(() => import("./pages/EmailSequences"));
const Privacy = lazy(() => import("./pages/Privacy"));
const Terms = lazy(() => import("./pages/Terms"));

const DocumentTitle=()=>{
 const {pathname}=useLocation();
 useEffect(()=>{
  const meta=pageMetadata(pathname),canonical=canonicalFor(pathname,meta);
  const title=meta.title+" | PlantasticHaven ProCare";
  document.title=title;
  function setMeta(attr:"name"|"property",name:string,value:string|null){
   const existing=document.head.querySelector(`meta[${attr}="${name}"]`);
   if(value===null){existing?.remove();return;}
   const node=existing||document.createElement("meta");
   node.setAttribute(attr,name);node.setAttribute("content",value);
   if(!existing)document.head.appendChild(node);
  }
  setMeta("name","description",meta.description);
  setMeta("name","robots",meta.index?null:"noindex, nofollow");
  setMeta("property","og:title",title);setMeta("property","og:description",meta.description);
  setMeta("property","og:url",canonical);
  setMeta("name","twitter:title",title);setMeta("name","twitter:description",meta.description);
  const existing=document.head.querySelector('link[rel="canonical"]');
  if(canonical){const link=existing||document.createElement("link");link.setAttribute("rel","canonical");link.setAttribute("href",canonical);if(!existing)document.head.appendChild(link);}
  else existing?.remove();
 },[pathname]);
 return null;
};

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AuthProvider>
          <DocumentTitle />
          <Suspense
            fallback={
              <div className="min-h-screen flex items-center justify-center text-sm text-muted-foreground">
                Loading…
              </div>
            }
          >
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/diagnose" element={<Diagnose />} />
            <Route path="/care-plan" element={<CarePlan />} />
            <Route path="/free-pdf" element={<FreePDF />} />
            <Route path="/guides" element={<PlantGuides />} />
            <Route path="/plant-guides" element={<PlantGuides />} />

            <Route path="/privacy" element={<Privacy />} />
            <Route path="/terms" element={<Terms />} />
            <Route path="/restore" element={<Restore />} />
            {/* Old account URLs from the password-based version. */}
            <Route path="/login" element={<Navigate to="/restore" replace />} />
            <Route path="/forgot-password" element={<Navigate to="/restore" replace />} />
            <Route path="/reset-password" element={<Navigate to="/restore" replace />} />
            <Route path="/register" element={<Navigate to="/settings" replace />} />

            <Route
              path="/settings"
              element={<Settings />}
            />
            <Route
              path="/payment-success"
              element={<PaymentSuccess />}
            />

            <Route
              path="/dashboard"
              element={
                <PremiumRoute>
                  <Dashboard />
                </PremiumRoute>
              }
            />
            <Route
              path="/my-garden"
              element={
                <PremiumRoute>
                  <MyGarden />
                </PremiumRoute>
              }
            />
            <Route
              path="/plant/:id"
              element={
                <PremiumRoute>
                  <PlantDetail />
                </PremiumRoute>
              }
            />
            <Route
              path="/care-calendar"
              element={
                <PremiumRoute>
                  <CareCalendar />
                </PremiumRoute>
              }
            />
            <Route
              path="/plant-identifier"
              element={
                <PremiumRoute>
                  <PlantIdentifier />
                </PremiumRoute>
              }
            />
            <Route
              path="/community"
              element={
                <PremiumRoute>
                  <Community />
                </PremiumRoute>
              }
            />
            <Route
              path="/email-sequences"
              element={
                <PremiumRoute>
                  <EmailSequences />
                </PremiumRoute>
              }
            />

            <Route path="*" element={<NotFound />} />
          </Routes>
          </Suspense>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
