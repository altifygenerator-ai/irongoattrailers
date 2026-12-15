# Iron Goat Trailers — front-end handoff (v0.2)

Brand: Iron Goat Trailers / Locally Owned · Arkansas Trailer & Equipment Rentals. Primary domain `https://www.irongoattrailers.com`. Amity pickup planned; January 2027 target, not a confirmed date. Initial proposed fleet: light, medium and heavy utility plus Njord boat trailer. Other series are expansion plans. No asset inventory is seeded.

## Routes and current behavior
- `/rentals`: empty searchable catalog. Calls `GET /api/rentals`, which returns `{version:1,mode:"prelaunch",bookingsEnabled:false,items:[]}`. Client stays empty if the request fails. Future server-approved public catalog items: `{id,series,name,lengthFt,dailyCents}`; use only public presentation fields (never VIN, internal notes, customer data, insurance records or exact storage location). Add verified image URLs and descriptive fields via a reviewed adapter. Do not show available date slots without a live server availability check.
- `/reserve`: local date/category planner; driver, towing, agreement and Stripe checkout UI is a disabled preview. Nothing is posted or held, no personally identifying information can be entered. Days are calendar-day differences for planning, not an authoritative quote. Final rental time calculation uses exact pickup/return timestamps in America/Chicago.
- `/my-rental`: pending customer-access shell. No lookup endpoint or login until server authorization is implemented. Never use predictable booking identifiers or email alone as authorization.
- `/opening-list`: existing real interest API, initially disabled. Enable only after Supabase + Turnstile + verified contact/privacy process. This is interest only, not a booking request.
- `/rental-policies` and `/rates`: proposed information, not signed or final prices. Draft agreement DOCX and planned rate JSON in docs; require counsel and insurer review. Do not seed estimated prices as approved unit rates.

## Future backend contract (not implemented)
1. Supabase staff auth + server-side admin authorization. Add private photos/documents, fleet management, approved rate records and calendar blocks. Empty schema by default. Validate new schema in dedicated project before deploying.
2. Catalog adapter: filter only published, insured, registered, inspection-current units with approved rates, return allowlisted public fields. Keep personal data and internal vehicle information out of public responses. Require explicit publishing approval. Return appropriate empty/error states. Implement actual detail route with non-sensitive public asset ID and metadata.
3. Availability + authoritative quote endpoint: server validates UTC timestamps, local timezone and rate snapshot, taxes, deposit rules, add-ons, availability. Never accept client prices or rely on calendar UI for locks. Atomic transactional holds with exclusion constraint in schema. Explicit expiry and release, owner-use and maintenance blocks.
4. Driver/insurance: approved verification service and secure record references; no raw card, license photos, insurance documents in public logs or open-list records. Use private storage, limited access, retention policy.
5. Agreements: publish only reviewed versions; capture version, hash, signature, consent evidence, timestamp and private signed copy linked to actual reservation. Never allow draft terms to be signed.
6. Stripe hosted Checkout: server-created session only after confirmed hold and signed contract, server-derived amount, reservation metadata/idempotency. Signed raw-body webhook verification, event idempotency, amount/currency checks, atomic payment updates, reconciliation and refund/dispute handling. Separate deposit process with capture-before tracking or disclosed refundable deposits; no off-session charges without specific consent. No live payment code in this release.
7. Customer access: authenticated reservation lookup, signed copies, receipts, extension and cancellation requests with server checks. Staff dashboard, inspection workflows, photos, maintenance, tax reports and ledger are future build.

## Launch gates
- Domain ownership and name clearance; verified business contact + privacy policy; production custom domain and canonical redirect. `SITE_INDEXABLE=true` only for production after content review. Preview/noindex by default. Search Console sitemap submission is manual.
- Interest collection remains off until the dedicated database and Turnstile are configured. No customer data collected otherwise.
- Reservations and payments deliberately cannot be enabled by adding an environment variable. Implement and test the actual workflow, register/inspect/insure units, approve contracts/taxes, then remove pending UI with a reviewed release.
