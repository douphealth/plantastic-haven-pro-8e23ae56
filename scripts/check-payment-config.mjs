// Offline consistency gate plus an explicit, read-only Stripe Sandbox price check.
// Never creates prices, charges, Checkout Sessions, or reads customer records.
import { readFileSync } from "node:fs";
import ts from "typescript";

const die = message => { console.error("ProCare price validation: " + message); process.exit(1); };
const originalPriceId = "price_1TJZHkGCqwm95OGXjymU2Vuw";
const config = readFileSync(new URL("../src/lib/stripe-config.ts", import.meta.url), "utf8");
const configFile = readFileSync(new URL("../wrangler.jsonc", import.meta.url), "utf8");
const parsed = ts.parseConfigFileTextToJson("wrangler.jsonc", configFile);
if (parsed.error || !parsed.config?.vars) die("Cannot read Worker configuration.");
const vars = parsed.config.vars;
const id = config.match(/price_id:\s*"([^"]+)"/)?.[1];
const amount = Number(config.match(/priceAmount:\s*(\d+)/)?.[1]);
const display = config.match(/price:\s*"([^"]+)"/)?.[1];
if (!/^price_[A-Za-z0-9]+$/.test(id || "") || id !== vars.STRIPE_PRICE_ID) die("Frontend and Worker price IDs differ.");
if (!Number.isSafeInteger(amount) || amount <= 0 || display !== "$" + (amount / 100).toFixed(2)) die("Displayed USD price and cents differ.");
if (id !== originalPriceId && !String(vars.LEGACY_PRICE_IDS || "").split(",").map(x=>x.trim()).includes(originalPriceId)) die("The original price must remain eligible for existing purchases.");
if ((id === originalPriceId) !== (amount === 799)) die("The original Stripe Price and its immutable 799 cents must remain paired.");
console.log("Local price configuration is consistent. No external requests made.");
if (!process.argv.includes("--stripe-sandbox")) process.exit(0);
const key = process.env.STRIPE_VALIDATION_KEY || "";
const price = process.env.PROCARE_SANDBOX_PRICE_ID || "";
if (!/^(rk|sk)_test_/.test(key)) die("A test-mode restricted validation key is required; live keys are rejected.");
if (!/^price_[A-Za-z0-9]+$/.test(price)) die("A real sandbox price ID is required.");
const response = await fetch("https://api.stripe.com/v1/prices/" + encodeURIComponent(price), {
  headers: { authorization: "Bearer " + key, "stripe-version": "2025-08-27.basil" },
  signal: AbortSignal.timeout(15000)
}).catch(()=>null);
if (!response?.ok) die("Stripe price lookup failed. Check sandbox access and Prices read permission.");
const data = await response.json().catch(()=>null);
if (!data || data.id !== price || data.livemode !== false || data.active !== true || data.type !== "one_time" || data.currency !== "usd" || data.unit_amount !== 1299) die("Sandbox price must be active, one-time, USD 12.99 and test-mode.");
console.log("Stripe Sandbox price verified: USD 12.99 one-time. No charge or payment session created.");
