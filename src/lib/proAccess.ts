// Pro access on this device. The license is a token signed by the procare Worker
// after it has verified a paid Stripe Checkout Session. It is re-checked against
// Stripe periodically, so a refund or chargeback removes Pro.

const LICENSE_KEY = "ph_pro_license_v1";
export const REVALIDATE_AFTER_MS = 12 * 60 * 60 * 1000;

export type StoredLicense = {
  license: string;
  email: string;
  checkedAt: number;
};

export type ApiResult<T> = { data: T | null; error: string | null; status: number; code?: string };

// Same rule the Worker applies (worker/src/index.ts EMAIL_RE), so the form never
// sends an address the API will reject.
const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,24}$/;

/** Returns an error message for the email field, or null when it is usable. */
export function emailProblem(value: string, emptyMessage: string): string | null {
  const email = value.trim();
  if (!email) return emptyMessage;
  if (email.length > 254 || !EMAIL_RE.test(email.toLowerCase())) {
    return "That email address does not look right. Check it and try again.";
  }
  return null;
}

export async function postApi<T>(path: string, body: unknown, options?: {signal?: AbortSignal}): Promise<ApiResult<T>> {
  try {
    const response = await fetch(path, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body ?? {}),
      ...(options?.signal ? {signal:options.signal}:{}),
    });
    const data = await response.json().catch(() => null);
    if (!response.ok) {
      return {
        data: null,
        error: (data && typeof data.error === "string" && data.error) || "Request failed. Please try again.",
        status: response.status,
        code: data?.code,
      };
    }
    return { data: data as T, error: null, status: response.status };
  } catch {
    if(options?.signal?.aborted)return {data:null,error:"The request timed out or was canceled. No automatic retry was made.",status:0,code:"ABORTED"};
    return { data: null, error: "You appear to be offline. Check your connection and try again.", status: 0 };
  }
}

export function readLicense(): StoredLicense | null {
  try {
    const raw = localStorage.getItem(LICENSE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredLicense;
    if (typeof parsed?.license !== "string" || typeof parsed?.email !== "string") return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveLicense(license: string, email: string): StoredLicense {
  const stored = { license, email, checkedAt: Date.now() };
  localStorage.setItem(LICENSE_KEY, JSON.stringify(stored));
  const persisted = readLicense();
  if (persisted?.license !== license || persisted.email !== email) {
    throw new Error("Pro license could not be stored in this browser");
  }
  return stored;
}

export function clearLicense() {
  localStorage.removeItem(LICENSE_KEY);
}

type GrantResponse = { isPro: boolean; license?: string; email?: string; reason?: string };

/** Checks the stored license with the server when it is stale. Offline keeps access. */
export async function revalidateLicense(force = false): Promise<StoredLicense | null> {
  const stored = readLicense();
  if (!stored) return null;
  if (!force && Date.now() - stored.checkedAt < REVALIDATE_AFTER_MS) return stored;

  const result = await postApi<GrantResponse>("/api/entitlement", { license: stored.license });
  if (result.error || !result.data) return stored; // network or server trouble: keep access
  if (!result.data.isPro) {
    clearLicense();
    return null;
  }
  try {
    return saveLicense(stored.license, stored.email);
  } catch {
    // Do not make an already verified purchase fail because the timestamp could not be refreshed.
    const persisted = readLicense();
    return persisted?.license === stored.license && persisted.email === stored.email ? persisted : null;
  }
}

export async function startCheckout(email: string) {
  const result = await postApi<{ url: string }>("/api/checkout", { email: email.trim() });
  if (result.data && !/^https:\/\//.test(result.data.url || "")) {
    return { data: null, error: "Stripe did not return a checkout page. Please try again.", status: result.status };
  }
  return result;
}

function acceptGrant(result: ApiResult<GrantResponse>): ApiResult<GrantResponse> {
  if (!result.data?.isPro) return result;
  if (!result.data.license || !result.data.email) {
    return { data: null, error: "The purchase response was incomplete. If you paid, restore your purchase instead of paying again.", status: result.status, code: "PRO_GRANT_INCOMPLETE" };
  }
  try {
    saveLicense(result.data.license, result.data.email);
    return result;
  } catch {
    return { data: null, error: "Your Stripe purchase is verified, but this browser could not save Pro access. Enable site storage or use another browser, then restore with your purchase email. Do not pay again.", status: result.status, code: "PRO_STORAGE_UNAVAILABLE" };
  }
}

export async function verifyCheckout(sessionId: string) {
  return acceptGrant(await postApi<GrantResponse>("/api/verify", { sessionId }));
}

export async function requestRestore(email: string) {
  return postApi<{ ok: boolean }>("/api/restore", { email: email.trim() });
}

export async function confirmRestore(token: string) {
  return acceptGrant(await postApi<GrantResponse>("/api/restore/confirm", { token }));
}
