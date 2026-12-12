# DocGen

**Create. Manage. Grow.** — a lightweight, offline-first business document generator for
small businesses, by [reynrel.in](https://reynrel.in).

| Part | Folder | Stack |
|------|--------|-------|
| Desktop app (Windows, macOS, Linux) | [`document-generator/`](document-generator/) | Tauri 2, React (JavaScript), SQLite |
| Server: license & configuration API + website, client panel + admin panel (one port) | [`server/`](server/): [`backend/`](server/backend/) + [`frontend/`](server/frontend/) | Node.js, Express 5, MySQL 8 (SQLite for development); React + Vite |
| DocGen Mobile (Android, iPhone — installable web app, served by the server at `/app/`) | [`server/mobile/`](server/mobile/) | React + Vite PWA, IndexedDB |
| DocGen for Android (Play Store app: free plan, Firebase accounts, PIN, SMS, WhatsApp, AdMob) | [`android-app/`](android-app/) | Flutter (runs DocGen Mobile offline inside) |

- **Desktop**: GST / VAT invoices (Tally-style and other templates) for 30 countries, quotations, orders, challans,
  notes, receipts, work orders; **Other Documents** — 97 HR letters, business letters, notices and agreements on your letterhead; Dashboard with document counts; Document Manager with uploaded
  files; 15 days to try, then 3 more free documents in total (deleting one does not give it back), then account
  login or license; a short first start (country → business → template); works fully offline.
- **Server**: customer accounts, products with a price per duration (1, 2, 5 years …) and **prices per country in
  local currencies** (USD, CAD, GBP, EUR, AED … — India and unlisted countries pay INR; Admin → Products & pricing →
  By country), Razorpay payments verified on the server (amount always looked up on the server; reports and
  partner commissions in INR), the web app's free trial (15 days, then 3 documents, kept per account), license keys with start and expiry date, computer and phone limits enforced
  by the server, remote app configuration and ads, admin API, audit log.
- **Website**: product page with one pricing card per plan, Help & Support (send a request), Contact Us,
  Terms & Conditions, Privacy Policy, Shipping Policy, Cancellation & Refunds; checkout asks the buyer to
  accept the Terms & Conditions.
- **Client panel**: My License (key, validity, devices), Services (buy or extend — shows the new expiry),
  Downloads (Windows, macOS, Linux, Mobile), Help & Support (requests and answers), Account. **Admin panel**:
  customers, support requests, payments, licenses, products & pricing, downloads, website (incl. business
  details for the policies), app settings, ads, activity log. Both work on phones.
- **DocGen Mobile**: install from the client panel (Downloads → Mobile), enter the license key once and use the
  desktop app's features on the phone — all document types, the same 10 templates, documents, products and
  settings (it shares the desktop app's code); data stays on the phone.
- **DocGen for Android** ([`android-app/`](android-app/README.md)): the Flutter app for the Play Store. No license needed
  to start: a free plan with every feature for 20 documents, 20 payments and 20 customers & vendors (with small,
  rare ads); a free account (name, business, mobile and a 6-digit PIN, no password) in Firebase; PIN lock; SMS
  alerts through the phone; WhatsApp payment reminders; a Non-Tax Bill (no tax columns); a Reports tab. Upgrading
  removes the limits and ads; the data stays on the phone. Ledger with Given / Received and reminders by WhatsApp /
  SMS, Bluetooth thermal receipts (58 / 80 mm). Built in GitHub Actions (APK + AAB).

![Professional invoice](docs/screenshots/09-invoice-tally-pro.png)

## Getting started

```bash
# 1. Server + portal + admin panel, all on http://localhost:8787 (admin at /admin/login).
#    Creates data/ and prints the license public key.
cd server && npm install
ADMIN_EMAIL=admin@example.com ADMIN_PASSWORD='change-me-now' npm start   # or npm run dev (live reload)

# 2. Desktop app
cd document-generator && npm install
DOCGEN_SERVER_URL=http://localhost:8787 DOCGEN_PORTAL_URL=http://localhost:8787 \
DOCGEN_LICENSE_PUBLIC_KEY=<key from step 1> npm run app:dev
```

Without a server the desktop app runs as a fully offline build (30 days + built-in messages only).

Windows (`.exe`, `.msi`) and macOS (`.dmg`, Apple Silicon + Intel) installers are built by GitHub Actions
(`.github/workflows/docgen-build.yml`) and published on the *DocGen latest build* release — no local
Visual Studio or Xcode needed.

## Documentation

- [Desktop app](document-generator/README.md): features, configuration, data, document types, build
- [Server](server/README.md): configuration, deployment, licensing, payments, ads, API, security
- [Portal & admin panel](server/frontend/README.md)
- [DocGen Mobile](server/README.md#docgen-mobile)
- [Test results](TESTING.md): unit, API, end-to-end and performance
