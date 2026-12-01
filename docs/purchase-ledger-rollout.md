# ProCare purchase index rollout

## Purpose

Stripe remains the source of truth for paid, eligible Pro purchases and refunds. The optional D1 index lets a signed Stripe event record a purchase even if the buyer never opens the success URL. Restore and duplicate-purchase checks consult this index, then verify the current session in Stripe. Legacy purchases still use the existing Stripe lookup and are indexed when verified. The index stores a Checkout Session ID, a keyed email digest (pseudonymous personal data), and the initial verification time; it stores no raw email, card data, access token, or event payload.

This is not a cloud garden database or a replacement for login/session management. Those are separate releases. Existing local garden data and access licenses are unchanged.

## Staging configuration and migration

1. Confirm the correct Cloudflare account and Stripe sandbox. Use an isolated Worker URL, a test-mode Stripe key and price ID, distinct D1 database and secrets, and an isolated email-delivery configuration. Never use live payment credentials in staging.
2. Create a D1 database named `procare-purchases-staging` in the intended Cloudflare account, and apply `migrations/0001_purchase_ledger.sql` to that database using Wrangler migrations. Bind the actual returned database ID to the staging Worker as `PURCHASE_DB` in the staging configuration. Do not add a fabricated database ID to the checked-in production configuration.
3. Generate and securely configure a stable, random `PURCHASE_INDEX_SECRET` of at least 32 characters. Keep it separate from the license secret; do not commit it. Rotating this secret requires rebuilding the index or preserving lookup compatibility. A lost index can be rebuilt from verified Stripe purchases.
4. In the Stripe sandbox, configure a webhook destination for the staging Worker at `/api/stripe/webhook` and subscribe only to `checkout.session.completed` and `checkout.session.async_payment_succeeded`. Store the endpoint's signing secret as `STRIPE_WEBHOOK_SECRET` in the staging Worker, not in GitHub or client code. Production must have its own endpoint and signing secret.
5. Deploy only the staging Worker. Confirm signature validation, timestamp tolerance, mode isolation, and idempotent database writes. A signed but unpaid or ineligible session does not grant access. A persistence failure is not acknowledged as success, allowing Stripe to retry.
6. Perform an actual sandbox Checkout using a test card. Test both completion with redirect and completion without loading the redirect. Confirm one indexed row after duplicate delivery, recovery through the purchase email, restoration on a new browser, and revocation on refund. Check the behavior when D1 or Stripe is temporarily unavailable. Use only controlled test inboxes; never send test email to real customers.
7. Confirm that existing paid users can restore and that no previously saved browser garden data changes. Validate the frontend checkout, mobile layout and existing free tools.

References:
- https://docs.stripe.com/checkout/fulfillment
- https://docs.stripe.com/webhooks/signature
- https://developers.cloudflare.com/d1/get-started/
- https://developers.cloudflare.com/d1/reference/migrations/

## Production gate

Production binding and endpoint registration are intentionally not performed by this code-only change. Before any live rollout, review green CI, staging results, D1 plan limits and costs, secret permissions, privacy/retention requirements, and the actual production Worker configuration. Production deployment and payment configuration require explicit authorization. Keep the Stripe-only verification and restore path operational during rollout.

## Rollback

Disable the new event destination if necessary and restore the previous known-good Worker version/configuration. The optional index does not grant access by itself, and existing Stripe verification remains authoritative. Preserve the D1 records for reconciliation; do not delete or reset the database or change the license signing secret as part of rollback. A Worker rollback does not roll back database writes.

## Price migration to USD 12.99 (new purchases only)

The original USD 7.99 Stripe Price remains in service until the new Price is verified. Stripe Price amounts cannot be edited. Create an active one-time USD 12.99 price on the intended ProCare product in the isolated sandbox first. A new live Price must not be created or activated from an unverified account. Keep existing purchases eligible.

- Run `npm run check:payment-config` to validate the checked-in client/server price contract. This never contacts Stripe.
- For an actual sandbox price read, securely provide a test-mode restricted key with Prices read permission and the real sandbox price ID in process environment variables `STRIPE_VALIDATION_KEY` and `PROCARE_SANDBOX_PRICE_ID`. Run `npm run check:payment-config -- --stripe-sandbox`. The command rejects live keys, verifies the active one-time USD 12.99 test Price, and creates no charge.
- After full sandbox checkout, webhook and restore validation, create the new live Price on the verified ProCare product, retain the original Price ID in `LEGACY_PRICE_IDS`, update both `STRIPE_PRICE_ID` and `src/lib/stripe-config.ts` together, and rerun CI. Do not archive the legacy Price or revoke existing licenses as part of the migration.
- A green static price check is not proof of a real payment, nor a replacement for release approval. Record sandbox checkout/webhook/restore evidence separately.
