# DocGen — Create. Manage. Grow.

DocGen is a small, fast desktop app for creating and managing business documents:
GST invoices, quotations, estimates, orders, challans, credit/debit notes, receipts,
work orders and job completion reports. It also keeps your other business files
(supplier bills, contracts, delivery proofs) in the same place.

Built with **Tauri 2 + React (JavaScript) + SQLite**. It works completely **offline**;
all business data stays in one local file. A product of [reynrel.in](https://reynrel.in).

| Dashboard | Document Manager | Professional GST invoice |
|---|---|---|
| ![Dashboard](../docs/screenshots/00-dashboard.png) | ![Manager](../docs/screenshots/13-files.png) | ![Invoice](../docs/screenshots/09-invoice-tally-pro.png) |

| Activation | After 30 days | Status quick edit |
|---|---|---|
| ![Activation](../docs/screenshots/04-activation.png) | ![Activation required](../docs/screenshots/16-trial-ended.png) | ![Status](../docs/screenshots/11-status-editor.png) |

---

## Features

- **Dashboard**: document-type cards in two rows with the number of documents and a round **+**
  to create one; the last 10 documents below; **Customize** chooses which cards appear (up to 12). Until the
  first document is made, a **Get started** card shows three steps (address & phone, logo, first invoice).
- **Document Manager**: one compact summary card (total, this month, files, count per status),
  Documents / Files, search with a document-type filter, **+ New Document**, **Download** (licensed
  copies only — a trial gets a message and the backend refuses too): documents of one type or all types for
  this / last month, a chosen month, a financial year, custom dates or all dates, as **PDF** (the documents
  one after another, each on new pages), **CSV list** (one row per document), **CSV items** (one row per item)
  or the **GST sales register** (invoices, bills of supply, credit and debit notes with party GSTIN and state,
  place of supply, taxable value, CGST, SGST, IGST, total and status), and **Add External Document** (PDF, images, Word/Excel/CSV, text, up to 25 MB,
  stored inside the database so backups include them). Deleted items can be restored.
- **Bank details and UPI QR**: invoices print your bank details and a UPI QR code for the exact
  amount (Settings → Company → bank details and UPI ID). Each quotation has its own **Show bank
  details** switch (off by default).
- **Saved customers**: typing a name offers saved customers/vendors; one click fills the details.
- **Order Documents (Advanced Order Documents, optional)**: off by default; **+ Add More** (or Settings → Features)
  switches it on and adds **Order Documents** to the sidebar. A library of 97 ready-made business documents in seven
  categories — Employment & HR (offer, appointment, experience, relieving, salary certificate, increment, warning,
  termination, internship …), Orders & Sales (order confirmation, PO / quotation cover letters, dispatch, goods return,
  dealer appointment …), Payments & Accounts (reminders, balance confirmation, no dues, refund …), Business Letters
  (forwarding, authorisation, introduction, complaint …), Bank, Tax & Declarations (bank letters, authorised
  signatory, owner's NOC, board resolution …), Agreements (NDA, MoU, service, supply, consultancy, lease …) and
  Notices & Circulars. Pick a template, fill in a short form and see the finished A4 document on your letterhead
  (logo, signature, stamp); **Edit wording** changes the text freely. Save (numbered REF/<year>/0001), print or save
  as PDF; **My documents** lists, searches, duplicates, deletes and restores them. Templates live in
  `src/features/orderdocs/templates/` (format: `SCHEMA.md` there); saved documents in the `order_documents` table.
- **Countries**: the first-start setup asks for the country (30 countries + Other) and fills in the currency, tax
  name and standard rate, the name of the tax number (GSTIN, TRN, VAT reg. no., EIN, ABN …), the date format, the
  financial year and the list of states / regions (`src/config/countries.js`). Everything stays editable in Settings.
- **Customers & Vendors (optional)**: off by default. **+ Add More** in the sidebar (or Settings → Features)
  switches the *Customers & Vendors* feature on; it then appears as one sidebar item: one screen with
  **All / Customers / Vendors**, each row marked customer, vendor or both. It lists, searches, adds, edits and
  deletes records (contact, GSTIN → state, billing/shipping address, notes, number of documents, last document).
  **Deleting never touches documents**: a customer or vendor that appears on any document is *archived* instead
  (hidden from lists and suggestions, restorable under *Archived*); every document keeps the details printed on it.
  A party saved from a sales document is a customer, from a purchase document a vendor, from both: *both*.
- **Shipping address**: Settings → Documents → *Show shipping address in bill* (off by default) sets how new
  invoices start; every invoice (and quotation, proforma, sales order, challan, estimate, credit/debit note) has
  its own **Shipping address** switch. On without a different address: the billing details are printed again
  as Ship To (as in Tally). **+ Add a Different Shipping Address** opens consignee name, shipping address, GST
  number, state and contact number. Ship To (Consignee) is printed **above** the billing address (Buyer / Bill To),
  as Tally prints it. Off: only the billing address.
- **Privacy eye** (Dashboard and Document Manager, top right): hides document amounts on screen (`₹••••`) for
  working with someone looking over your shoulder; remembered on this computer. Print and PDF are unchanged.
- **Due date**: invoices start with the default "due in" days (Settings → Document Types); the editor offers
  *On receipt / 7 / 15 / 30 / 45 / 60 / 90 days* next to the date, and the due date moves with the invoice date.
- **Proof of Delivery (POD)**: the receiver's acknowledgement of goods — made new or converted from an invoice,
  sales order or delivery challan (the invoice / challan number and transport details are filled in). Quantities
  without prices; a *Delivery acknowledgement* box with the condition (received in good condition / with
  exceptions / partly received / refused — tick on screen or by hand), received by, mobile / designation, date
  and time, and space for exceptions to be written before signing; *Receiver's Signature & Stamp*. Numbered POD-00001.
- **Share**: the share icon beside *Customize* on the Dashboard copies or sends a promotional message with the
  download links (computer and phone). Personal referral codes are for authorised partners only (website → Partners).
- **Payment & Ledger** (Settings → Features; off until switched on, everything hidden when off): a *Payment* section
  at the bottom of every invoice and purchase bill, above Save — *Paid in full* (default, with the mode), *Partial*
  (as many payments as needed, each with amount, mode and date, + *Add payment*; the date starts as the bill date) or *Credit* — showing what is paid and
  what is still due; each payment is its own dated line in the ledger; stored on the bill (`meta.payment`, `meta.payments`, `meta.paid`) and the bill's status moves
  forward (Issued → Partly paid → Paid). A customer's profile has one **Payment received** button (a vendor's,
  **Payment made**) asking only for the amount and the mode: it is saved as a receipt / payment voucher and clears
  the oldest unpaid bills first (₹500 received against bills of ₹300 and ₹200 clears both, marking them Paid).
  Profiles show **I'll get** / **I'll give**, the ledger with a running balance and the unpaid bills; Customers &
  Vendors shows I'll get / I'll give totals (no separate advance figure — money paid beyond the bills shows in the
  balance). The ledger is read from the documents themselves (invoices, bills, the payments on them, credit / debit
  notes, receipts, vouchers; cancelled and deleted ones left out), so it is always in step and nothing is posted
  twice. Exact decimals; the desktop sums per party in SQLite (index added by migration 006).
- **Additional charges**: as many as needed per document (Freight, Packing, Loading, Installation … or
  any name; a minus amount is a deduction), each with its own GST / tax rate. Charges are added before
  tax, so subtotal, taxable value, CGST/SGST/IGST, the GST / HSN summary and the grand total are worked out
  automatically. Documents saved before this keep their single Shipping + Other charges exactly as printed;
  when edited, those become two charge rows at 0 % (same total).
- **A4 or A5 for every document type** (Settings → Document Types → Paper size, and per document in the
  editor). An A5 document is the same layout as its A4 version drawn at 80 % (CSS zoom), so all four
  templates keep their formatting; Professional and Modern still fill whole pages and split long bills
  (page height 242.5 mm before scaling). Preview, print (`@page A5`) and Download PDF all follow it.
- **Default terms & conditions and declarations** for every document type (`config/documentTerms.js`):
  editable per type in Settings → Document Types and per document in the editor (*Use the default terms*
  puts the type's text back). Invoices start with the payment terms from Settings → Documents. A new
  document keeps the declaration it was created with, so later changes in Settings never alter old documents.
- **Payment receipts / vouchers**: company header with receipt number and date, *Received from* and
  *Payment details* boxes, the amount in large figures with the amount in words, and — against an invoice —
  the invoice's taxable value, discount, charges, CGST/SGST/IGST, total, received earlier, this receipt
  and balance due; terms, declaration and two signatures. Boxed in Professional/Standard, accent colour in
  Modern, black and white in Simple; A4 or A5.
- **Placeholders** with an example in every field (documents, products, customers, settings, setup).
- **First-start setup**: a YouTube **Watch Configuration Tutorial** button opens the tutorial in the
  browser (`APP_CONFIG.setupTutorialUrl`).
- **Round Off** as a Yes/No choice directly above Grand Total.
- **Number of copies** (Settings → Documents): single, double, triple or 4 copies when printing or
  saving a PDF, labelled Original for Recipient / Duplicate for Transporter / Triplicate for Supplier.
- Small **?** help beside fields that need explaining (place of supply, HSN/SAC, reverse charge,
  e-way bill, round off …).
- **Status in the list**: click the pencil next to a status, pick a new one — saved immediately.
  Each type has its own statuses (e.g. Quotation: Draft → Sent → Accepted/Rejected).
- **18 document types** with type-specific fields, required fields, numbering, statuses,
  conversions and print layout (see [Document types](#document-types)).
- **Ten print templates** — four featured: *Professional* (full GST invoice, Rule 46), *Standard*, *Modern*,
  *Simple*; and six more in the style of Indian GST billing software: *GST Classic* (boxed tax invoice with a
  coloured title bar), *Corporate B2B* (brand-colour header band), *Retail* (counter bill with a thank-you line),
  *Bold*, *Elegant* (serif, for services) and *Compact* (long wholesale bills). Each is previewed live before it
  is chosen; default per app, per document type, or per single document; switching never changes data.
- **Full A4 pages** (Professional and Modern): every bill fills the whole A4 page (12 mm margins), even with one
  item: the item table stretches to the foot of the page. A long bill is split into pages: rows are never cut, column
  headings repeat, each page shows "Page 1 of 3" and "Continued on page 2 …", and the totals, bank details and
  signature stay together on the last page. The preview shows the same pages. Standard and Simple print as before.
- **First start** asks which tax you charge — GST, VAT, Sales Tax, your own name (e.g. TVA) or no tax — and prints that
  name on documents. The next step picks the invoice template with a live sample (Professional is suggested for GST,
  Modern for other taxes); change it any time in Settings → Documents.
- **Indian GST**: GSTIN validation, state from GSTIN, state codes on print, place of supply →
  CGST+SGST or IGST, HSN/SAC summary, reverse charge, amount and tax amount in words,
  declaration, jurisdiction. VAT or no-tax also supported.
- **Preview actions**: Print, **Download PDF** (direct, no print dialog on Windows/Linux),
  **Cancel Invoice** (asks for a reason, keeps the document with a CANCELLED mark and history —
  financial documents are never silently deleted), template switcher, history.
- **Searchable selects** for states, units and currencies: first 10 options
  (recently used first), type to search long lists.
- **Units**: 50+ product and service units (Nos, Kg, Box, Sq.ft, Hour, Visit, Lump sum …) plus your own,
  in a searchable list (service units first for services).
- **GST** chosen from a searchable list (0, 0.25, 3, 5, 12, 18, 28, 40 % plus your own rates);
  on products, HSN/SAC and GST share one row.
- **Activation**: two choices — *Login Using Your Account* OR *I Have a License* — plus *Skip*.
  During the first 30 days a thin green line in the sidebar shows the days remaining. After that,
  a popup asks for an account login or a license (`AB12-CD34-EF56`). Licenses are Ed25519-signed
  and bound to the computer.
- **Help & Support**: YouTube tutorials (from the server), built-in guides, FAQ, contact buttons.
- **Remote configuration** (optional server): announcements/ads (sandboxed), help videos,
  check interval — checked monthly by default, resumed automatically after being offline.
- **Keyboard data entry** in every form (documents, products, settings, setup, sign-in):
  type → **Enter** → next field; **↑/↓** previous/next field; in dropdowns Enter/Space opens,
  typing searches, Enter chooses and moves on; in item rows the last field leads to *Add Item*
  (Enter adds a row) and Enter on an empty item name leaves the list; Enter twice leaves a
  multi-line box; Enter on the last field saves (product dialog, settings). Arrow keys keep their
  normal meaning in dates, native dropdowns and inside multi-line text. Implemented once in
  `src/utils/keynav.js` for every `[data-keynav]` area.
- Light theme by default, optional dark theme; collapsible sidebar; keyboard shortcuts
  (`Ctrl+N` new, `Ctrl+S` save, `Ctrl+P` print, `Ctrl+F` search, `Esc` close).
- Exact decimal maths, amount in words (Indian & international), backup/restore, sample data.

## Project structure

```
document-generator/
├── src/                          React UI (JavaScript + JSDoc)
│   ├── App.jsx                   route table, license gate, theme
│   ├── layouts/AppLayout.jsx     collapsible sidebar, brand, 30-day line, "A product of reynrel.in"
│   ├── components/               SearchSelect, StatusEditor, Modal, Form, Menu, Icon …
│   ├── config/
│   │   ├── documentTypes.js      ◀ document type registry (fields, statuses, templates)
│   │   ├── states.js             GST state codes, GSTIN validation
│   │   ├── units.js              product & service units
│   │   ├── defaults.js           default settings, per-type setting resolution
│   │   └── appConfig.js          ◀ branding: name, tagline, icon, support contacts
│   ├── features/
│   │   ├── dashboard/            Dashboard (type cards, recent documents)
│   │   ├── manager/              Document Manager (list, files, summary)
│   │   ├── documents/            editor, viewer (print/PDF/cancel/history), actions
│   │   ├── products/             products & services
│   │   ├── license/              activation choices, 30-day line, activation popup, settings
│   │   ├── help/                 Help & Support
│   │   ├── ads/                  ad selection (adService.js) + sandboxed popup
│   │   ├── settings/ setup/      settings sections, first-run wizard
│   ├── renderer/                 A4 renderer: TallyProDocument.jsx + shared blocks, document.css
│   ├── services/                 Tauri command wrappers (documents, files, license, remote config …)
│   └── utils/                    decimal, GST calc, words, dates, HSN summary, QR
├── src-tauri/                    Rust backend
│   ├── remote-config.json        ◀ server URL, portal URL, license public key
│   ├── migrations/               001 … 005 (004 = folders, files, history, license state; 005 = customer/vendor kind, archive)
│   └── src/  commands.rs (documents, catalog, settings), files.rs (folders & external files),
│             license.rs (trial, activation, tokens), remote.rs (server calls, config validation),
│             pdf.rs (direct PDF), numbering.rs, db.rs
├── tests/                        JS unit tests
└── e2e/run.mjs                   end-to-end test of the real app against a local server
```

The license/config **server** and the **client portal / admin panel** live in
[`../server`](../server) ([`backend`](../server/backend) + [`frontend`](../server/frontend)); one port serves them all.

## Prerequisites

| Tool | Version |
|------|---------|
| Node.js | 20+ |
| Rust | stable (`rustup`) |
| Tauri system dependencies | <https://v2.tauri.app/start/prerequisites/> |

Windows needs the Microsoft C++ Build Tools ("Desktop development with C++") to compile
locally. **You don't need them to get an installer**: GitHub Actions builds it for you —
see [Windows installer](#windows-installer).

## Development

```bash
cd document-generator
npm install
npm run app:dev        # Vite on :1420 + desktop window with hot reload
```

To develop against a local server (debug builds only):

```bash
cd ../server && npm install && ADMIN_EMAIL=admin@example.com ADMIN_PASSWORD='change-me-now' npm run dev
# note the "License public key" printed at startup, then in another terminal:
DOCGEN_SERVER_URL=http://localhost:8787 DOCGEN_PORTAL_URL=http://localhost:8787 \
DOCGEN_LICENSE_PUBLIC_KEY=<key> npm run app:dev
```

**Windows troubleshooting** — `linker 'link.exe' not found`: install the C++ Build Tools
(`winget install Microsoft.VisualStudio.2022.BuildTools --override "--wait --passive --add Microsoft.VisualStudio.Workload.VCTools --includeRecommended"`),
reopen the terminal, `rustup default stable-msvc`. `Port 1420 is already in use`: stop the old
dev server (`Get-NetTCPConnection -LocalPort 1420 -State Listen | ForEach-Object { Stop-Process -Id $_.OwningProcess -Force }`).

## Configuration before building

`src-tauri/remote-config.json`:

```json
{
  "serverUrl": "https://api.docgen.reynrel.in",
  "portalUrl": "https://docgen.reynrel.in",
  "websiteUrl": "https://reynrel.in",
  "licensePublicKey": "<printed by the server at startup>",
  "requestTimeoutSecs": 10
}
```

- `serverUrl` empty → **fully offline build**: no network requests at all; the 30 days work,
  sign-in/activation are unavailable, and a built-in ad appears every 15 days.
- **Ad rules** (`src/features/ads/adService.js`, unit-tested): no ads for **15 days** after the first start and
  after a license is activated; then at most **one ad per app start, one per 15 days and two per calendar month**
  (the server can only make this stricter). **Missed ads are never saved up**: the decision is made fresh at each
  start and returns at most one ad — after months closed or offline the user sees one ad, not a backlog.
  The ad is a medium card (max 560 px) in the middle of the window over a softly blurred background; closes with ×,
  "Not now", Esc or a click beside it; never while editing. No "Sponsored" label. Previews: `docs/screenshots/ads/` (repository root).
- **Built-in ads** (bundled, no internet needed; `src/features/ads/adService.js` → `HOUSE_ADS`, pictures in
  `src/features/ads/*.jpg` listed in `BUILT_IN_IMAGES` in `AdManager.jsx`): used when the app is offline, has never
  reached the server, or the server has no ad to show. They take turns, the same with or without a license:
  reynrel.in's billing & inventory software, POS billing (outletOS) for cafés/restaurants/salons, websites, and
  custom software. Buttons open reynrel.in (tagged `utm_source=docgen-desktop`). Admin → App settings → built-in
  ads off (`defaultAdEnabled: false`).
- Release builds only accept `https://` URLs. The `DOCGEN_*` environment overrides work only in debug builds.

Branding (`src/config/appConfig.js`): app name, tagline, icon (`public/brand-icon.png`; installer icons from `assets/app-icon.png` via `npx tauri icon`),
company link, support e-mail/phone/WhatsApp, YouTube channel.

## Data

SQLite is compiled in. On first start DocGen creates the database and runs all migrations.

| OS | Data file |
|----|-----------|
| Windows | `%APPDATA%\com.docgen.desktop\docgen.sqlite` |
| macOS | `~/Library/Application Support/com.docgen.desktop/docgen.sqlite` |
| Linux | `~/.local/share/com.docgen.desktop/docgen.sqlite` |

Migrations are in `src-tauri/migrations/` and listed in `src-tauri/src/db.rs`. Upgrades from
v1.0 are automatic (tested in `upgrade_from_version_1_keeps_documents_items_and_links`). Migration 005
adds `kind` (customer / vendor / both, sorted from the documents each party is on), `notes` and
`archived_at` to `parties` (tested in `upgrade_to_version_5_sorts_saved_parties_into_customers_and_vendors`).
Additional charges and a document's own declaration and paper size are stored in `documents.meta`.
Money is stored as exact decimal text; each document keeps a snapshot of party, lines, taxes
and totals as printed. External files are stored as de-duplicated blobs (`file_blobs`).
Indexes cover list, search, folder and status queries (20,000 documents: manager opens in ~0.7 s).

## Document types

Defined in `src/config/documentTypes.js`. Each entry declares:

| Key | Meaning |
|-----|---------|
| `id`, `label`, `short`, `prefix`, `title` | identity, numbering prefix (`INV-00001`), printed title |
| `group`, `partyLabel`, `partyKind` | sales/purchase/stock/payment/service; "Bill To", "Vendor" … |
| `dateLabel`, `dueLabel`, `dueSetting` | date captions; default offset (due/validity/delivery days) |
| `statuses`, `statusLabels` | allowed statuses in workflow order, per-type wording |
| `required` | fields that must be filled (`party_name`, `items`, `meta.againstInvoice` …) |
| `optional` | "Additional details" fields (dispatch, e-way bill, order no., reverse charge …) |
| `financial` | issued copies must be cancelled, never deleted |
| `layout`, `conversions`, `defaults` | standard/receipt; allowed conversions; per-type settings |

Built in: Tax Invoice, Service Invoice, Quotation, Reverse Quotation (your price offer to a
supplier; converts into a Purchase Order), Estimate, Proforma Invoice, Sales Order, Delivery Challan,
Purchase Order, Goods Receipt Note, Purchase Invoice/Bill, Credit Note, Debit Note, Bill of Supply,
Payment Receipt (money received), Payment Voucher (money paid out; also the voucher for reverse-charge
payments, CGST Rule 52), Work Order, Job/Service Completion.

**Payment receipts against invoices** (desktop and mobile, `services/receiptService.js`): in a new
Payment Receipt, *Receipt for invoice* lists every issued Tax / Service / Proforma Invoice and Bill of
Supply with its balance due (a Payment Voucher lists Purchase Bills). Choosing one fills the customer,
the invoice number and date, the invoice amount, what earlier receipts already covered, and suggests the
balance as the amount. The receipt prints the payment details, the invoice's figures (taxable value,
discount, charges, taxes, total) and received earlier · this receipt · balance due. Saving an issued receipt marks the invoice *Partly paid*
or *Paid* (Issued and Partly paid invoices only, never backwards). "Convert → Payment Receipt" on an
invoice does the same. Receipts are linked to their invoice through `parent_document_id`.
**Paper size**: every document type prints on A4 or A5 (148 × 210 mm): per document in the editor, with
the default in Settings → Document types. Preview, print (`@page`) and Download PDF (WebView2
/ WebKitGTK paper size) all follow it.

To add one, add an entry — numbering, editor fields, validation, filters, settings and printing
pick it up automatically. Unknown types from older data still open with safe defaults.

## Build

```bash
npm run app:build      # optimized build + installers for the current OS
```

### Windows and macOS installers

Without installing Visual Studio or Xcode: push to the repository and let **GitHub Actions** build
both (`.github/workflows/docgen-build.yml`, uses only shell commands). Download from the
*"DocGen latest build"* pre-release:

- **Windows**: `DocGen_<version>_x64-setup.exe` (or the `.msi`).
- **macOS**: `DocGen_<version>_universal.dmg` — one file for Apple Silicon and Intel Macs, macOS 10.15+.
  Open it and drag DocGen into Applications. Without an Apple Developer certificate the app is
  ad-hoc signed, so the first time macOS asks you to confirm: right-click DocGen → **Open** → **Open**
  (or System Settings → Privacy & Security → **Open Anyway**). To ship a signed and notarized app,
  add the `APPLE_*` repository secrets listed at the top of the workflow file.

Push a tag `docgen-v1.1.0` for a versioned release. Manual runs: Actions → *DocGen build* → *Run workflow*.

Locally on Windows: `npm install && npm run app:build` →
`src-tauri\target\release\bundle\nsis\DocGen_<version>_x64-setup.exe` and `…\msi\…msi`.
Locally on a Mac (Xcode command line tools + Rust): `rustup target add x86_64-apple-darwin aarch64-apple-darwin`
then `npx tauri build --target universal-apple-darwin --bundles app,dmg`.

On macOS the **Download PDF** button opens the print dialog; choose **Save as PDF** there.

## Tests

```bash
npm test               # JS unit tests (decimal/GST maths, words, ads, config schedule, GSTIN, codes, HSN summary)
npm run test:rust      # Rust tests (migrations incl. v1 upgrade, numbering, backup, licensing, config validation)
npm run lint

# End-to-end (Linux): real app + real local server
cargo install tauri-driver --locked && sudo apt install webkit2gtk-driver xvfb
(cd ../server && npm ci)
npx tauri build --debug --no-bundle
xvfb-run -a node e2e/run.mjs
```

The e2e run (158 checks, 17 phases) is described with its results in [`../TESTING.md`](../TESTING.md).

## Security notes

- The web layer has only `core:default` permissions; file dialogs, printing, PDF, backups and
  links are fixed-behaviour Rust commands.
- License tokens are verified offline with the server's Ed25519 public key and bound to a
  device ID (hash of the machine ID). A trial reset or clock rollback does not extend the trial.
- Business data (documents, customers, products, files) is never sent to the server.
- Remote configuration is validated in Rust (HTTPS URLs, lengths, ranges). Ad HTML is shown in an
  `<iframe sandbox>` with no scripts and an opaque origin; it is never injected into the app.
- CSP: `script-src 'self'`; images may be `https:`; links opened externally must be `https:`, `mailto:` or `tel:`.
