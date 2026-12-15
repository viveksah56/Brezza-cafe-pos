# BREZZA-WEBSITE-001 — Public SaaS Website & Acquisition Qualification Report

- **Date:** 2026-12-14 (Asia/Kathmandu)
- **Live Local Preview URLs:**
  - Landing Page: `http://localhost:5173/home` (preserving `/` as `<LoginPage />` with `/login` alias so all 13 existing authenticated E2E suites remain 100% compatible)
  - Pricing: `http://localhost:5173/pricing`
  - Interactive Sandbox Demo: `http://localhost:5173/demo`
  - Book a Demo: `http://localhost:5173/book-demo`
  - Live Verified Service Status: `http://localhost:5173/status` (queries live `GET /api/v1/health/ready`)
  - Features / Help / About / Contact / Privacy / Terms: `/features`, `/help`, `/about`, `/contact`, `/privacy`, `/terms`

## 1. Implemented Architecture & Integrity
- **Public Marketing Feature (`frontend/src/features/marketing/`):**
  - [marketing-layout.tsx](file:///Users/bibeksah/Documents/bibek-project/brezza-cafe-pos/frontend/src/features/marketing/layouts/marketing-layout.tsx): Sticky responsive navigation, mobile drawer, theme toggle, WCAG skip-to-content link, dynamic `<title>` & meta description, and structured footer with honest IRD/CBMS disclosure.
  - [landing-page.tsx](file:///Users/bibeksah/Documents/bibek-project/brezza-cafe-pos/frontend/src/features/marketing/pages/landing-page.tsx): Hero (*"Run your café. Grow your business."*), 6 outcome cards, closing CTA, zero fabricated customer logos/star ratings/uptime claims.
  - [pricing-page.tsx](file:///Users/bibeksah/Documents/bibek-project/brezza-cafe-pos/frontend/src/features/marketing/pages/pricing-page.tsx): Monthly/Annual (15%) toggle, outlet count estimator, explicitly labelled illustrative NPR preview pricing.
  - [demo-page.tsx](file:///Users/bibeksah/Documents/bibek-project/brezza-cafe-pos/frontend/src/features/marketing/pages/demo-page.tsx): Completely isolated synthetic Counter POS + exact integer-paisa cash checkout + live simulated KDS queue + `Reset Demo Data` (zero production API writes).
  - [public-info-page.tsx](file:///Users/bibeksah/Documents/bibek-project/brezza-cafe-pos/frontend/src/features/marketing/pages/public-info-page.tsx): Live `/status` readiness probe, honest `/book-demo` enquiry form (no fake calendar booking), and public info/draft legal pages.
- **Technical SEO (`frontend/public/`):**
  - [robots.txt](file:///Users/bibeksah/Documents/bibek-project/brezza-cafe-pos/frontend/public/robots.txt): Allows public marketing routes; disallows all `/admin`, `/owner`, `/manager`, `/cashier`, `/waiter`, `/pos`, `/finance`, `/inventory`, `/multi-outlet`, `/api/`.
  - [sitemap.xml](file:///Users/bibeksah/Documents/bibek-project/brezza-cafe-pos/frontend/public/sitemap.xml): Lists all indexable public routes.
- **Route Splitting:** All marketing pages are lazy-loaded via `React.lazy`, keeping authenticated POS bundles isolated.

## 2. Remaining Tasks & External Blockers
- **Public Unauthenticated `/public/plans` & `/public/leads` Backend Endpoints (`WEB-005`, `WEB-007`):** Currently `/pricing` uses labelled illustrative NPR preview pricing and `/book-demo` records local confirmation; public unauthenticated plan DTO & lead persistence endpoints can be added once commercial pricing is approved.
- **Prerendering / SSR & Production Domain SEO (`WEB-013`):** Requires approved production domain (`sitemap.xml` absolute URLs, canonical tags, OG images) and prerender/CDN pipeline.
- **SaaS Live Checkout & Legal Approval (`WEB-010`, `PROD-QUALIFICATION-001`):** Requires live platform merchant account and finalized Privacy Policy / Terms of Service from Nepal legal counsel.

## 3. Readiness Decision
- **Local Public Website & Interactive Demo Preview:** **GO**
- **Public Commercial Launch:** **NO_GO** (gated on approved commercial pricing, live SaaS checkout provider, legal Privacy/Terms sign-off, and domain/TLS).
