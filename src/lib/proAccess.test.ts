import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { confirmRestore, readLicense, revalidateLicense, saveLicense, verifyCheckout } from "./proAccess";

const grant = { isPro: true, license: "signed-test-license", email: "buyer@example.com" };
function mockResponse(data: unknown, status = 200) {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify(data), {
    status, headers: { "content-type": "application/json" },
  })));
}

describe("verified purchase activation", () => {
  beforeEach(() => { localStorage.clear(); });
  afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); localStorage.clear(); });

  it("stores and reads back a valid grant", async () => {
    mockResponse(grant);
    const result = await verifyCheckout("cs_test_example");
    expect(result.error).toBeNull();
    expect(result.data?.isPro).toBe(true);
    expect(readLicense()).toMatchObject({ license: grant.license, email: grant.email });
  });

  it.each([verifyCheckout, confirmRestore])("returns an actionable error if browser storage is blocked", async (activate) => {
    mockResponse(grant);
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new DOMException("Blocked", "SecurityError"); });
    const result = await activate("test-reference");
    expect(result.code).toBe("PRO_STORAGE_UNAVAILABLE");
    expect(result.data).toBeNull();
    expect(result.error).toContain("Do not pay again");
    expect(readLicense()).toBeNull();
  });

  it("detects a storage implementation that silently drops writes", async () => {
    mockResponse(grant);
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {});
    expect((await verifyCheckout("cs_test_example")).code).toBe("PRO_STORAGE_UNAVAILABLE");
  });

  it("rejects incomplete server grants", async () => {
    mockResponse({ isPro: true, email: grant.email });
    expect((await verifyCheckout("cs_test_example")).code).toBe("PRO_GRANT_INCOMPLETE");
    expect(readLicense()).toBeNull();
  });

  it("does not unlock an unpaid purchase", async () => {
    mockResponse({ isPro: false, reason: "unpaid" });
    const result = await verifyCheckout("cs_test_example");
    expect(result.data?.isPro).toBe(false);
    expect(readLicense()).toBeNull();
  });

  it("keeps a previously stored valid license if only timestamp refresh fails", async () => {
    saveLicense(grant.license, grant.email);
    mockResponse({ isPro: true });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new DOMException("Quota", "QuotaExceededError"); });
    expect(await revalidateLicense(true)).toMatchObject({ license: grant.license, email: grant.email });
  });

  it("removes a license when the server revokes access", async () => {
    saveLicense(grant.license, grant.email);
    mockResponse({ isPro: false, reason: "refunded" });
    expect(await revalidateLicense(true)).toBeNull();
    expect(readLicense()).toBeNull();
  });
});
