# Prelaunch verification
- `npm ci`, `npm run build` and all 15 Node tests passed.
- Production/preview indexing switches checked. Default release is noindex; reservation and customer screens stay noindex even when production indexing is enabled.
- Chromium inline local-file renders at 1440px and 390px: all 22 HTML pages, no page script errors or horizontal overflow; inventory empty state, filters/reset, valid/invalid date planning, disabled interest/booking controls and responsive menu checked. API response mocked in the browser; the real empty catalog handler was exercised independently in Node tests.
- Direct browser navigation to a local URL was blocked by the environment, so this was not a hosted end-to-end test. No live Supabase, Stripe, Vercel or domain tests performed. GitHub repository was verified empty and writable via connector, but normal Git network access was unavailable from the build container; exact packaged source and logo assets have not been pushed.
- No actual rental assets, rates or customer records seeded. Agreement document is a draft. Confirm legal/insurance requirements, domain ownership, contact details and final rates before opening. 

## v0.3 favicon and search update
- Added SVG, ICO (16/32/48/64), PNG 32/96, Apple 180 and brand icon 512; generated 1200x630 social card from approved artwork.
- 18/18 Node tests passed in both local and simulated production builds. Verified production sitemap has exactly 15 indexable public content URLs; noindex reservation, customer, empty inventory, disabled opening form, draft legal pages and 404. Preview remains noindex even with SITE_INDEXABLE=true. Production opt-out works. Host-scoped apex redirect checked in config only.
- Added brand organization and website JSON-LD, canonical social tags, and useful local hauling content. No fake offers or physical storefronts.
- Actual Vercel domain attachment and hosted response were not verified: connected account project searches returned no match and public URL could not be retrieved. This package has not been uploaded/deployed; Search Console verification and sitemap submission remain pending.
