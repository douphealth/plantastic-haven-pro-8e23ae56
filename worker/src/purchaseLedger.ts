// Stripe is the authoritative payment and refund system. D1 only indexes verified
// purchases so a redirect, lost browser storage or webhook retry cannot lose them.
export interface PurchaseDb {
  prepare(sql: string): {
    bind(...values: (string | number)[]): {
      run(): Promise<{ success: boolean }>;
      all<T>(): Promise<{ success: boolean; results: T[] }>;
    };
  };
}

const encoder = new TextEncoder();
const SESSION_ID = /^cs_(live|test)_[A-Za-z0-9]{10,200}$/;
const hex = (bytes: Uint8Array) => Array.from(bytes, b => b.toString(16).padStart(2, "0")).join("");

async function signingKey(secret: string) {
  return crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
}

// A domain-separated keyed digest; a database export contains no plaintext email.
// Keep the index secret stable; on rotation, legacy Stripe recovery can rebuild rows.
async function buyerKey(email: string, secret: string): Promise<string> {
  if (secret.length < 32) throw new Error("Purchase index secret is not configured");
  const key = await signingKey(secret);
  return hex(new Uint8Array(await crypto.subtle.sign("HMAC", key, encoder.encode("procare-purchase-index:v1:" + email.trim().toLowerCase()))));
}

export async function recordPurchase(db: PurchaseDb, sessionId: string, email: string, secret: string, now = Date.now()) {
  if (!SESSION_ID.test(sessionId) || !email.trim()) throw new Error("Invalid verified purchase");
  const buyer = await buyerKey(email, secret);
  const result = await db.prepare(
    "INSERT INTO pro_purchases (session_id, buyer_key, verified_at) VALUES (?1, ?2, ?3) " +
    "ON CONFLICT(session_id) DO UPDATE SET buyer_key = excluded.buyer_key"
  ).bind(sessionId, buyer, now).run();
  if (!result.success) throw new Error("Purchase index write failed");
}

export async function indexedSessions(db: PurchaseDb, email: string, secret: string): Promise<string[]> {
  const buyer = await buyerKey(email, secret);
  const result = await db.prepare(
    "SELECT session_id FROM pro_purchases WHERE buyer_key = ?1 ORDER BY verified_at DESC LIMIT 50"
  ).bind(buyer).all<{ session_id: string }>();
  if (!result.success) throw new Error("Purchase index read failed");
  return result.results.map(row => row.session_id).filter(id => SESSION_ID.test(id));
}

export type CheckoutEvent = { type: string; sessionId: string; livemode: boolean };

// Verify Stripe's exact raw request before parsing. Accept multiple v1 signatures
// during signing-secret rotation; reject stale/future deliveries and malformed input.
export async function verifiedCheckoutEvent(raw: string, header: string | null, secret: string, nowSeconds = Math.floor(Date.now() / 1000)): Promise<CheckoutEvent | "ignored" | null> {
  if (!secret.startsWith("whsec_") || !header || header.length > 8192) return null;
  const fields = header.split(",").map(part => part.trim());
  const timestamps = fields.filter(part => part.startsWith("t=")).map(part => part.slice(2));
  const signatures = fields.filter(part => part.startsWith("v1=")).map(part => part.slice(3)).filter(value => /^[0-9a-fA-F]{64}$/.test(value));
  if (timestamps.length !== 1 || !/^\d{1,12}$/.test(timestamps[0]) || !signatures.length) return null;
  const timestamp = Number(timestamps[0]);
  if (Math.abs(nowSeconds - timestamp) > 300) return null;
  const key = await signingKey(secret);
  const message = encoder.encode(timestamps[0] + "." + raw);
  const valid = await Promise.all(signatures.map(value => {
    const bytes = new Uint8Array(32);
    for (let i = 0; i < 32; i++) bytes[i] = parseInt(value.slice(i * 2, i * 2 + 2), 16);
    return crypto.subtle.verify("HMAC", key, bytes, message);
  }));
  if (!valid.some(Boolean)) return null;
  try {
    const event = JSON.parse(raw);
    if (typeof event?.type !== "string" || typeof event?.livemode !== "boolean") return null;
    if (event.type !== "checkout.session.completed" && event.type !== "checkout.session.async_payment_succeeded") return "ignored";
    const sessionId = event.data?.object?.id;
    if (event.data?.object?.object !== "checkout.session" || typeof sessionId !== "string" || !SESSION_ID.test(sessionId)) return null;
    if (sessionId.startsWith("cs_live_") !== event.livemode) return null;
    return { type: event.type, sessionId, livemode: event.livemode };
  } catch {
    return null;
  }
}
