# Abibitumi Software

Static marketplace for stable Abibitumi WordPress plugin releases.

The catalog is intentionally release-driven: a product is listed only when its GitHub repository has a stable versioned asset.

## Deployment

Deploy the contents of `dist/` as a static site. `index.html` must remain at the archive root.

## Customer delivery gate

A stable package and a working customer acquiring it are separate milestones. The catalogue keeps stable package entries visible but only displays a delivery CTA when a verified same-site route is recorded in `delivery` (explicit `status: free` or `paid`, `accessVerified: true`, `url`). Source links require `sourcePublic: true`. Unverified items display **Customer access pending**; raw release download URLs are never used as customer checkout links. Do not put secret or customer-specific signed URLs in this public static catalogue.

Before activating any CTA, validate the route in a non-production sandbox: unauthenticated discovery, the authorized account/licensing check, optional payment using test credentials only, idempotent payment/receipt and entitlement callbacks, denial of unauthorized or expired downloads, retry/recovery and refund/revocation policy. Confirm actual price, licensing and distribution rights before enabling paid access. The current repository does not implement checkout; don't represent it as commercially ready until the existing commerce integration passes this gate. Do not create a new payment platform to bypass the existing application stack.

## Local test

Run `node tests/release-policy-smoke.js`. The synthetic policy checks do not make network requests, process payments or issue licenses. Validate the rendered staging site separately.

## Public catalogue and first-party storefront interface (28 December 2026)

The public catalogue was deployed from these assets after 12 gate checks plus rendered desktop/phone QA at 320, 390, 768 and 1440 px. The official corporate signature is used unchanged. Branded checkout and the future account/license dashboard are provided on the software site itself; neither collects payment or credentials until its server-authorized route is accepted. No commercial pricing, provider approval, license entitlement or private artifact access is implied by stable packaging. Private GitHub release/repository URLs are now omitted from the public catalog JSON, not merely hidden by the UI. The first-party licensing server, private manifest and payment credentials do not belong in this public repository. Keep this draft unmerged until the approved backend and distributable product terms are independently verified.

Owner-delegated draft annual update and support price tiers are now catalogued explicitly for 1/3/10 production sites (12 exact plan IDs). All purchase and credential collection remains disabled. The 3 GPL products' received copies remain usable and redistributable; the license key covers only official support/update services. Support AI proprietary metadata and customer terms must be reconciled separately. Prices do not include hosting/model usage. Manual renewal only; no automatic billing.
