// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import { createHmac } from "node:crypto";
import worker, { type Env } from "../../worker/src/index";
import { indexedSessions, recordPurchase, verifiedCheckoutEvent, type PurchaseDb } from "../../worker/src/purchaseLedger";

const signingSecret = "whsec_fixture_never_used_in_production";
const indexSecret = "fixture-index-secret-at-least-thirty-two-bytes";
const sessionId = "cs_test_fixture1234567890";
const email = "buyer@example.com";
const priceId = "price_fixture";
const now = 1780000000;

function body(type = "checkout.session.completed", id = sessionId, livemode = false) {
  return JSON.stringify({ type, livemode, data: { object: { object: "checkout.session", id } } });
}
function signature(raw: string, timestamp: number, secret = signingSecret) {
  return "t=" + timestamp + ",v1=" + createHmac("sha256", secret).update(timestamp + "." + raw).digest("hex");
}

function fakeDb() {
  const purchases = new Map<string, { buyer: string; time: number }>();
  const db: PurchaseDb = {
    prepare(sql) {
      return { bind(...values) {
        return {
          async run() {
            const [id, buyer, time] = values as [string, string, number];
            if (!sql.includes("ON CONFLICT(session_id)")) throw new Error("Expected idempotent upsert");
            purchases.set(id, { buyer, time: purchases.get(id)?.time ?? time });
            return { success: true };
          },
          async all<T>() {
            return { success: true, results: [...purchases.entries()].filter(([, row]) => row.buyer === values[0]).map(([id]) => ({ session_id: id }) as T) };
          },
        };
      } };
    },
  };
  return { db, purchases };
}

function env(db: PurchaseDb): Env {
  return {
    ASSETS: { fetch: async () => new Response("fixture") },
    STRIPE_SECRET_KEY: "sk_test_fixture",
    LICENSE_SECRET: "fixture-license-secret-at-least-thirty-two-bytes",
    PURCHASE_DB: db,
    PURCHASE_INDEX_SECRET: indexSecret,
    STRIPE_WEBHOOK_SECRET: signingSecret,
    STRIPE_PRICE_ID: priceId,
    APP_URL: "https://procare.plantastichaven.com",
  };
}
function session(paymentStatus = "paid", refunded = false, actualEmail = email) {
  return {
    id: sessionId, status: "complete", payment_status: paymentStatus, currency: "usd", amount_total: 799,
    customer_details: { email: actualEmail },
    line_items: { data: [{ price: { id: priceId } }] },
    payment_intent: { latest_charge: { id: "ch_fixture", amount: 799, amount_refunded: refunded ? 799 : 0, refunded } },
  };
}
function mockStripe(data: unknown) {
  const call = vi.fn(async () => new Response(JSON.stringify(data), { status: 200 }));
  vi.stubGlobal("fetch", call);
  return call;
}
function request(raw: string, header = signature(raw, Math.floor(Date.now() / 1000))) {
  return new Request("https://procare.plantastichaven.com/api/stripe/webhook", {
    method: "POST", body: raw, headers: { "stripe-signature": header },
  });
}

afterEach(() => vi.unstubAllGlobals());

describe("Stripe webhook authentication", () => {
  it("verifies the exact signed body and accepts a second v1 signature", async () => {
    const raw = body();
    const header = signature(raw, now) + ",v1=" + "0".repeat(64);
    expect(await verifiedCheckoutEvent(raw, header, signingSecret, now)).toEqual({
      type: "checkout.session.completed", sessionId, livemode: false,
    });
  });
  it("rejects altered, stale and future payloads", async () => {
    const raw = body();
    expect(await verifiedCheckoutEvent(raw + " ", signature(raw, now), signingSecret, now)).toBeNull();
    expect(await verifiedCheckoutEvent(raw, signature(raw, now - 301), signingSecret, now)).toBeNull();
    expect(await verifiedCheckoutEvent(raw, signature(raw, now + 301), signingSecret, now)).toBeNull();
  });
  it("ignores signed unrelated events and rejects mismatched session mode", async () => {
    const other = body("charge.refunded");
    expect(await verifiedCheckoutEvent(other, signature(other, now), signingSecret, now)).toBe("ignored");
    const wrongMode = body("checkout.session.completed", sessionId, true);
    expect(await verifiedCheckoutEvent(wrongMode, signature(wrongMode, now), signingSecret, now)).toBeNull();
  });
});

describe("purchase index", () => {
  it("uses a keyed buyer digest, normalizes email, and upserts one session", async () => {
    const { db, purchases } = fakeDb();
    await recordPurchase(db, sessionId, "BUYER@example.com", indexSecret, 100);
    await recordPurchase(db, sessionId, email, indexSecret, 200);
    expect(purchases.size).toBe(1);
    expect(purchases.get(sessionId)?.time).toBe(100);
    expect(purchases.get(sessionId)?.buyer).toMatch(/^[a-f0-9]{64}$/);
    expect(await indexedSessions(db, email, indexSecret)).toEqual([sessionId]);
    expect(await indexedSessions(db, "other@example.com", indexSecret)).toEqual([]);
  });
});

describe("server-side checkout fulfillment", () => {
  it("persists a verified paid purchase even without a browser redirect, idempotently", async () => {
    const { db, purchases } = fakeDb();
    const upstream = mockStripe(session());
    const raw = body();
    const settings = env(db);
    expect((await worker.fetch(request(raw), settings)).status).toBe(200);
    expect((await worker.fetch(request(raw), settings)).status).toBe(200);
    expect(purchases.size).toBe(1);
    expect(upstream).toHaveBeenCalledTimes(2);
    expect(await indexedSessions(db, email, indexSecret)).toEqual([sessionId]);
  });
  it("never contacts Stripe for a forged event", async () => {
    const { db, purchases } = fakeDb();
    const upstream = mockStripe(session());
    expect((await worker.fetch(request(body(), "t=1,v1=invalid"), env(db))).status).toBe(400);
    expect(upstream).not.toHaveBeenCalled();
    expect(purchases.size).toBe(0);
  });
  it.each([session("unpaid"), session("paid", true), { ...session(), line_items: { data: [{ price: { id: "price_other" } }] } }])("does not index an ineligible payment", async (data) => {
    const { db, purchases } = fakeDb();
    mockStripe(data);
    expect((await worker.fetch(request(body()), env(db))).status).toBe(200);
    expect(purchases.size).toBe(0);
  });
  it("indexes a delayed successful payment", async () => {
    const { db, purchases } = fakeDb();
    mockStripe(session());
    expect((await worker.fetch(request(body("checkout.session.async_payment_succeeded")), env(db))).status).toBe(200);
    expect(purchases.size).toBe(1);
  });
  it("does not acknowledge a payment when persistence is unavailable", async () => {
    const { db } = fakeDb();
    mockStripe(session());
    const config = env(db);
    config.PURCHASE_DB = undefined;
    expect((await worker.fetch(request(body()), config)).status).toBe(503);
  });
  it("returns a retryable error if the index write fails", async () => {
    const db: PurchaseDb = { prepare: () => ({ bind: () => ({
      run: async () => ({ success: false }),
      all: async <T>() => ({ success: true, results: [] as T[] }),
    }) }) };
    mockStripe(session());
    expect((await worker.fetch(request(body()), env(db))).status).toBe(500);
  });
  it("rejects a live event in the test environment before contacting Stripe", async () => {
    const { db } = fakeDb();
    const upstream = mockStripe(session());
    const raw = body("checkout.session.completed", "cs_live_fixture1234567890", true);
    expect((await worker.fetch(request(raw), env(db))).status).toBe(400);
    expect(upstream).not.toHaveBeenCalled();
  });
});
