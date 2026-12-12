# DocGen — test results

Last full run: **12 December 2026** (15-day trial then 3 free documents for good on desktop and in the browser app;
"Other Documents"; "Non-Tax Bill"; the shorter first start (Country → Business → Template, 4 document types per
business, "More document types" in the chooser); per-country tax rates and phone codes; prices per country in local
currencies on the website, at checkout and in Admin → Products & pricing → By country).

Previous full run: **13 October 2026** (after the shipping address switch and consignee, one Customers & Vendors screen, the referral system — codes, /r/ links kept 30 days, attribution on sign-up and orders, admin Referrals, client-panel and app Share buttons), branch `claude/focused-darwin-2j53b8`. MySQL results are from an earlier run.

| Suite | Command | Result |
|-------|---------|--------|
| Desktop JS unit tests | `cd document-generator && npm test` | **48 / 48 passed** (12 December 2026: GST rates 0/5/18/40 at setup, VAT rates merged per country, countries / dial codes / 4 main document types; earlier: 4 November 2026: Issue on save, the thermal receipt for 58 / 80 mm with its ESC/POS bytes, ledger entries without a bill in the ledger, open bills and list balances; 2 November 2026: re-run with the Retail Bill type; payment dates — bill date by default, never before the bill, each payment its own dated ledger line; 30 October 2026: bill payments (full by default, partial, credit, status forward only) and the ledger with payments on bills and oldest-first clearing; 29 October 2026: 10 templates — the four featured ones unchanged, six more for GST, B2B, retail and standard invoices; the ledger — full, partial and advance payments, credit notes, vendor bills, running balance, receivables / payables / advances and exact backend sums; 28 October 2026: 28 October 2026: due date "due in" terms that follow the document date; download periods, file names and the license requirement; 13 October 2026: Proof of Delivery type, terms and conversion from invoice / challan with their numbers; shipping address — off by default, per-invoice switch, billing address as Ship To, different consignee, old documents unchanged, carried on duplicate, consignee GSTIN checked; 12 October 2026: additional charges — several rows, own GST rate, in totals and GST summary, older documents unchanged; default terms & declarations per type and per document; A4/A5 for every type; Customers & Vendors off by default; 8 October: payment receipt against an invoice — party, balance, A4/A5; A4 page splitting; template names without "Tally", setup tax choices GST / VAT / Sales Tax / own name / no tax; ad rules — 15 ad-free days, 15 days apart, 2 a month, no pile-up) |
| Desktop Rust tests | `npm run test:rust` | **21 / 21 passed** (12 December 2026: 15-day trial, clock rollback after 16 days, three free documents after the trial for good — deleting one does not give it back; earlier: 30 October 2026: a document saved with a typed name reuses the saved customer of that name and GSTIN, keeping its saved details; 29 October 2026: ledger sums per party and type are exact and leave out cancelled documents and quotations; 13 October 2026, incl. migration 005 sorting saved parties into customers / vendors / both, and deleting a party that is on documents archives it and keeps the documents) |
| Desktop lint + production build | `npx eslint . && npx vite build` | clean |
| Desktop end-to-end (real app + real server) | `xvfb-run -a node e2e/run.mjs` | **283 / 283 checks passed** (12 December 2026: the new first start — country chips, Canada GST/HST/CAD, business with its 4 document types, 4 featured templates; the trial line "15 Days"; the chooser with 4 main types and More document types; the business's 4 Dashboard cards; ads 15 days after the first start; day 16: the free-documents notice before any ad, 3 free documents (a deleted one not given back), the 4th refused, the activation popup after a restart; the offline build's 4-step setup; earlier: 4 November 2026: re-run with Issue on save, the Receipt button and ledger entries in the shared code; 2 November 2026: Payment received with a payment date, today by default; re-run with the Retail Bill type in the shared code; a date on each payment of a bill (the bill date by default), saved with the payment and shown on its own ledger line; 30 October 2026, incl. Payment & Ledger: off by default (no balances), switched on in Settings → Features; a new bill's Payment section Paid in full by default, then ₹300 cash + ₹200 UPI partial with the remaining due, saved with its payments; the profile ledger with the payment on the bill and its modes; Payment received asking only amount and mode, clearing the oldest bill first (marked Paid) and part of the next; I'll get / I'll give totals with no advance figure; the ten invoice templates (four featured, six more) previewed and applied, B2B included; the customer profile with the Give & Get ledger, Edit and an advance updating the balance; the share message with the download link; 28 October 2026, incl. the privacy eye hiding amounts in the Document Manager and Dashboard; due in 15 days chosen automatically and Due in 30 days; Download refused in the trial (message, nothing saved, backend refuses too); licensed: GST sales register, CSV list of the month, CSV items for Tax Invoices, one PDF of the month's documents; 13 October 2026, incl. Ship To printed above the billing address; a Proof of Delivery converted from an invoice (invoice no. filled in, receiver, time, condition ticked, no prices, receiver's signature & stamp, POD-00001); the Shipping address switch (off by default; billing address as Ship To; a different consignee printed below the billing address, saved, re-opened, switched off again; the Settings default making new invoices start with it on); one Customers & Vendors screen with All / Customers / Vendors; Dashboard Share and the signed-in customer's own referral link; the setup's "Watch Configuration Tutorial" button; two additional charges with their own GST rates (taxable value, CGST, grand total, saved and re-opened); placeholders on every editor field; an invoice on A5 (preview and a 148 × 210 mm PDF); the redesigned A5 receipt; Customers switched on from the sidebar +, listed with document counts, added, archived on delete with its invoices unchanged and no longer suggested, then restored; a payment receipt against an invoice: balance, A5 preview and A5 PDF, invoice marked Partly paid then Paid; the setup tax step (no invoice shown) and the template step; centred ad over a blurred background, no ads in the first 15 days, bundled ad picture loads offline) |
| Server API + customer-journey tests (SQLite) | `cd server && npm test` | **93 / 93 passed** (12 December 2026: the web app trial — a real account needed, a signed trial token that is never a license, 3 documents counted atomically after 15 days; prices by country — INR for India and unknown countries, the CDN country header, the visitor's choice, the browser language alone changes nothing, three-decimal currencies, checkout charging the country price with the INR value kept, the admin editing prices by country and incomplete countries refused; earlier: 4 November 2026: the online copy after an upgrade withdrawn — /api/app/migrate is gone; the Android app's origin allowed for the app endpoints only; 29 October 2026; incl. 11 partner-programme tests: application with the terms (version, time, IP recorded), admin approval with a unique code and link, /r/ click counting, a referred checkout credited on the account and the order, one commission per payment (webhook + confirmation), renewals at the partner's new rate (12.5 %), no commission on the partner's own purchase, first partner kept, refunds reversing commissions (deducted after payout), dashboard permissions (masked names, hidden amounts, dashboard off), terms accepted again after a change, suspension signing the partner out and stopping credit, admin-added partners, and the apps getting a plain share link instead of a code; 19 API, 46 journey/checkout/terms/payments/licensing/durations/phones/downloads/email/support/prices/Meta Conversions API/offer settings, 1 rate-limit) |
| Server API + customer-journey tests (MySQL 8.0) | `TEST_DATABASE_URL=mysql://… npm test` | **54 / 54 passed** (previous run; not re-run this round) |
| Website, client panel + admin end-to-end (Chromium) | `cd server && npm run build && npm run test:portal` | **242 / 242 passed** (12 December 2026: "free for 15 days" on /free-download, pricing in INR for a visitor without a country; earlier: 2 November 2026: DocGen for Android on the website — the home page section (free plan, PIN, SMS & WhatsApp, retail bills, reports, its three pictures served), the hero button, the FAQ, the /mobile banner, "Coming soon on Google Play" until Admin → Website sets the link, then "Get it on Google Play" on both pages; the checkout opened from the Android app with the name and mobile filled in; 30 October 2026, incl. the website for 2.5.1: comparison with 10 templates and I'll get / I'll give, features with payments & dues and customers & vendors, the offer page's ten template pictures all served and the Know who owes you section; 29 October 2026, incl. Share with your friends as a promotional message with the download links; the Partnership page on a phone, the Partner Terms (all sections, version 2026-10), applying with the terms checkbox, approval, the partner's link, code and 30-day dashboard, the ad visitor arriving through the partner link, the sale, click, registration and ₹225 commission on the partner's dashboard, Admin → Partners (row, terms record, customers), 12.5 % rate, customer names allowed, commission approved and paid with a payout reference seen by the partner; 13 October 2026, incl. the green Share with your friends button and link, a /r/ link kept in Local Storage and credited when that visitor buys on the offer page, Admin → Referrals and assigning a code by hand; incl. the website pricing cards and checkout plans: 1 year highlighted as "Recommended", price per month, savings, "pay once, no auto-debit"; every public page's full text and title in the HTML with JavaScript off (home with pricing and FAQ, /buy with the plans, mobile, support, contact, policies), description / canonical / link-preview tags, the panels not rendered on the server, robots.txt, sitemap.xml without the ad page, the ad page kept out of search; 11 October: the offer page's headline, price and Download button in the HTML itself (visible with JavaScript off, no developer message), gzip, the intro YouTube video on the website and the offer page, "Download" buttons, the offer page story (hero matching the ads, the 25-second demo playing, sections in order, saved customers / products, 18 document types, 9 product pictures all loading, FAQ with "What happens after I pay?", no made-up numbers until the admin adds real ones and reviews), the Pixel base code in the page HTML (not on the admin panel), Meta Pixel PageView / ViewContent / InitiateCheckout / Purchase (none on the admin panel), the plain /buy checkout and the /offer ad page on a phone: price drop, Get DocGen → payment → license, switchable in Admin → Website) |
| DocGen Mobile end-to-end (Chromium, phone-sized 390 × 844, touch) | `npm run test:mobile` | **201 / 201 passed** (12 December 2026: the browser app opening on Free trial; the 3-step setup — country chips, Canada GST/HST/CAD, four business types, four templates; the web trial: started with an account, 15 days on the Dashboard, day 16 with 1 of 3 left, the last free document saved and shown, the 4th refused, still locked after reopening, the server not counting without a trial token; earlier: 4 November 2026: the ledger's Given / Received at the bottom (fixed, left / right) with reason, date, amount and mode; Received → Payment received clearing the oldest bills; Given → Credit given without a bill, not listed in Documents, opened and deleted; View unpaid bills; Send reminder by WhatsApp and SMS with a pay-by date, only while the customer owes you; Print · Download · Receipt · Share, the 58 mm receipt preview within 32 characters a line and Print receipt on a roll page; the backup with its ledger entries; 2 November 2026: switching Customers ↔ Vendors keeps the screen — no spinner, no empty flash; Payment received with a payment date — today by default, an earlier day chosen and shown on the ledger line; re-run with the Retail Bill type and the Android changes, unchanged in the browser; payment dates on a bill and in the ledger; 30 October 2026: the six newer templates pictured for the website; Payment & Ledger switch, Payment received bottom sheet (amount + tap-to-pick mode), payment card on a bill (Full / Partial / Credit, Total / Paid / Due), ledger and balances; 29 October 2026; incl. no Customers / Vendors buttons on Products (switched on in Settings → Features), totals and balances on the Parties tab, the Edit button on a customer, the customer's Give & Get ledger from invoices and receipts, an advance of ₹5,000 updating the ledger and balance, Share as a promotional message, 4 + 6 templates with Retail and GST Classic previewed before saving; 28 October 2026; 28 October 2026; incl. the Parties bottom tab once Customers & Vendors is on; due date in 15 days that follows the invoice date; the privacy eye; Download as CSV list, CSV items, one PDF and the sales register; the installed app opening twice with no request to the server, and Settings → About → Update app fetching the newest version; 13 October 2026; incl. a Proof of Delivery (POD-00001, receiver, condition ticked); incl. the Shipping address switch with a different consignee on a tax invoice and the billing address as Ship To on a quotation, one Customers & Vendors screen, Dashboard Share with the referral link; incl. Download PDF (A4 invoice, A5 quotation, named after the document) and Share sending the PDF file itself; the setup tutorial opening YouTube in a new tab, two charges on a quotation (₹27,240), the quotation's default terms, placeholders, a quotation on A5, the optional Customers screen (switch on, list, search, add, archive, restore); a receipt against an invoice with the balance, printed on A5, the setup tax and template steps and a plain http:// network address) |
| DocGen for Android, web side (Chromium as the Android WebView, recording bridge, real server) | `cd server && npm run test:android` | **75 / 75 passed** + the 360-px walk-through on 19 screens (12 December 2026: the shorter setup, Non-Tax Bill; the free plan, Firebase sign-in and licenses unchanged; earlier: 4 November 2026, second round: Issue on save — the bill Partly paid, not a draft; the receipt preview, Print receipt opening Settings → Printer, the paired printer chosen with 80 mm paper and a test print, then the receipt sent straight to it as ESC/POS; Send reminder by SMS through the phone; the upgrade with nothing copied online; the walk-through's vendor: Received = goods bought (I'll give ₹2,000, no reminder), Given = Payment made settles it; earlier on 4 November: no banner — after the 20th document "Watch ad · +1 document" (an ad closed early earns nothing; watched to the end the bill is saved at once, 21 / 21 with 1 earned), See plans, Not now; Home → Payments due (2 overdue, today, tomorrow, in 3 days; not in 20 days) with a WhatsApp reminder and the customer's saved phone; due dates from today sent to Android for 9:30 notifications, switched off and on in Features; no empty band at the top; the walk-through: a credit invoice due in 3 days leaves Payments due once the customer pays, all six bottom tabs fit a 360-px phone, no errors or sideways scrolling on 17 screens; 2 November 2026: saves the three Android pictures for the website; Welcome with no license, the Retail Bill as the first card on Home, free account with a 4-digit PIN and no password, Explore first, Home first and Reports as the rightmost tab, Plan & Account and Security in Settings, SMS alerts switched on (permission asked), a Retail Bill without GST (2 × 250 = 500, no tax lines, Retail template), part payment with a WhatsApp reminder for the ₹300 due, the SMS alert sent on save, the PDF shared and saved through Android, Reports (sales, money in, still owed, top customers, periods), PIN lock off with the right PIN only and on again, 20 / 20 documents and customers on the free plan, the 21st document asking to upgrade, Upgrade opening the checkout with the account filled in, the license activated and the phone's data copied to the server (20 documents, 20 customers), no ads and no limits after the upgrade) |
| DocGen for Android, Flutter | `cd android-app && flutter analyze && flutter test` | **17 / 17 passed**, no analyzer issues (4 November 2026, second round: full-screen ads at most once every 7 days, remembered across restarts; the Bluetooth printer — paired list, bytes to the chosen printer, clear messages for no printer, bad bytes, no answer, Bluetooth off; earlier on 4 November: rewarded ads only on request and only when watched to the end, no full-screen ad straight after one, the redesigned lock screen's greeting and Forgot PIN, due date reminders planned at 9:30 on each due date ahead, soonest first, at most 40; 2 November 2026: PIN kept as a salted hash only, wrong PIN refused, switching off needs the PIN, the lock screen's tries left and unlock; the free account created with a PIN and copied to Firebase, kept on the phone when offline and synced later, upgrade marking it paid with only a key hint; full-screen ads only for free users, never in the first 3 minutes and at most every 10 minutes; the banner only on list screens; every bridge call). The APK is built by GitHub Actions (`android-build.yml`): this environment cannot download the Android SDK |
| Server, portal and mobile lint | ESLint (desktop rules) over `backend/src`, `backend/test`, `frontend/src`, `mobile/src`, e2e scripts | 12 December 2026: no new problems; 3 errors + 12 warnings from before this round (a non-breaking space in `frontend/src/content/frontmatter.js`, two `jsx-a11y` rules named in `Articles.jsx` that the desktop config does not load, unused helpers in `mobile/e2e/android-walk.e2e.mjs`) |
| Server load test (SQLite and MySQL 8.0) | `npm run loadtest` | 0 errors, see below |
| Windows + macOS installer build (GitHub Actions) | `docgen-build.yml` | Windows: build + unit tests passed (Windows-only PDF code compiles); macOS: see the workflow run |

Test machine: Linux container, 4 vCPU, 15 GB RAM, Node 22, WebKitGTK (the Linux webview).
Numbers on a normal office PC are similar or better; the server figures are for a single
Node process.

---

## 1. Desktop end-to-end (171 checks)

`document-generator/e2e/run.mjs` drives the **real debug binary** through WebDriver
(tauri-driver) against a **real local server** (`server/`, fresh database, seeded by the
admin API). Screenshots are saved to `document-generator/e2e/screenshots/`.

| # | Phase | Checks | What is verified |
|---|-------|-------:|------------------|
| 1 | First launch | 18 | welcome with name + tagline; GSTIN `27…` fills Maharashtra; **tax step: GST selected for INR, "Another name" shows tax name + rate fields, no invoice shown; template step: Professional selected for GST**; state list shows 10 + "type to search", filters on typing; activation shows **only two cards** (Login Using Your Account · OR · I Have a License) and **Skip**, no input fields and no trial wording; login card → Email/User ID, Password, Sign In, Create Account; license card → code auto-formats to `AB12-CD34-EF56`, Activate; **Skip opens the Dashboard**; sidebar shows only a **thin green line + "15 Days"** |
| 2 | Server config + HTML ad | 8 | config fetched and cached; next check **+30 days** (server interval); remote ad shown; HTML in `sandbox=""` frame with opaque origin, its `<script>` did not run; non-blocking corner card; local counters; anonymous shown/closed counts reached the server |
| 3 | Layout & Help | 11 | new DocGen logo (square, not stretched) + name in brand colours (Doc blue, Gen orange) + tagline, "A product of reynrel.in", nav Dashboard · Document Manager · Products & Services · Customers & Vendors, Help & Settings at the bottom; sidebar collapses to icons and expands; **light theme by default**; Help lists tutorial videos from the server; guides; help search |
| 4 | Professional invoice | 27 | GST picked in the **searchable GST select**; **? help** beside Round Off opens a short explanation and closes with Esc; created from the Dashboard **+**; customer GSTIN → Karnataka; place of supply follows; unit from the searchable unit list; additional details; inter-state → **IGST 18 % = 9,000**, total 59,000; printed invoice contains title, ORIGINAL FOR RECIPIENT, both GSTINs, **state names with codes 27/29**, order/vehicle no., HSN/SAC column and **HSN summary**, amount and **tax amount in words**, E. & O.E, reverse-charge line, declaration, "for Sharma Furniture Works", Authorised Signatory; **bank details with the UPI QR code ("Scan to pay") beside them** |
| 5 | Preview actions | 6 | **Download PDF** without a print dialog (valid `%PDF`); template switcher renders **Standard, Modern, Simple, Professional** from the same data; history |
| 6 | Document Manager | 24 | **saved client picked with one click** (list closes, details filled, “Save this customer” prompt removed; it returns only when details are edited); **Round Off radio directly above Grand Total** (Yes 26,553.00 / No 26,552.95); **compact summary card** with icons and status pills; **type filter next to Search**; **+ New Document** opens the chooser (lists **Reverse Quotation** and **Payment Voucher**); **Download** next to it needs a license (trial: message, nothing saved); quotation **Show bank details** switch (off by default, printed when on); quotation statuses Draft/Sent/Accepted/Rejected/Cancelled; **pencil → Accepted saves immediately** and persists; **no folder panel, filters or create strip**; **one compact summary line** (Total · This Month · Files · per status); search by product; **Cancel Invoice** asks for a reason → CANCELLED mark, editing disabled, reason in history, invoice **kept, not deleted** |
| 7 | External documents + Dashboard | 11 | Dashboard: **8 cards in exactly two rows**, **round + button** (34 px circle); **Customize** button in the title line, adds/removes cards and keeps two rows; **card widths: 1 card ≈ 33 %, 2 cards ≈ 25 % each, 5 cards ≈ 20 % each**; **Add External Document** stores a PDF and an image, listed under Files, counted in the summary; delete → Deleted → restore; Dashboard cards show **type + count** (Invoices 1, Quotations 1) with **+**; **Recent Documents** listed |
| 8 | Settings, products, copies | 14 | custom unit "Crate" saved and listed first; **Customers & Vendors removed from the navigation** while saved customer data is kept; product form: **HSN/SAC and GST on one row (50/50)**, GST from the searchable select, **service units listed first for services**, Esc closes only the dropdown; **Triple Copy** → three copies labelled Original for Recipient / Duplicate for Transporter / Triplicate for Supplier, print-only extra copies, **downloaded PDF has 3 pages**; four templates in settings; About shows interval / last / next check |
| 8b | Keyboard data entry | 26 | a whole invoice and a product entered **without the mouse**: new invoice starts in the customer name; **Enter → next field**, **↑ → previous**; Enter in an empty field moves on; Enter inside the address adds a line, **Enter twice leaves it** (no stray blank line); Phone → Email → GSTIN → State; state dropdown: **Enter opens, type “maha”, Enter chooses and moves on**; item name → HSN → quantity (value selected, typing replaces) → unit (Enter, Enter keeps “Nos”) → rate → discount → GST → **Add Item** → Enter starts a new row → Enter on the empty name leaves the item list; totals 3 × 1,000 + 18 % = 3,540; saved with **Ctrl+S**; product dialog starts in Name, Enter through every field (dropdown values kept), **Enter on the last field saves** |
| 9 | Account sign-in | 4 | wrong password → clear message; sign-in → licensed (plan shown, day line hidden); server registered the computer; sign out → not activated |
| 10 | Check schedule | 2 | restart → **no new check before due**; the same ad is not repeated |
| 11 | 30 days ended | 5 | clock +31 days → app opens with **one activation popup**: "Your 30-day period has ended", the two cards, no Skip, "You can request through email or call for extending your time."; **cannot be dismissed** (no close button, Esc ignored); overdue monthly check runs; **activation code** closes the popup |
| 12 | Server offline | 3 | clock +62 days, server stopped → license works offline; failed attempt recorded, cached config kept; help videos still shown |
| 13 | Server back | 2 | clock +63 days → check succeeds and is **rescheduled 30 days later** |
| 14 | License ending / expired / renewed | 3 | 10 days left → sidebar shows **"10 Days"** in amber; end date yesterday → "Check license now" → popup "Your DocGen license has expired" with **Renew online**; admin extends → **"I have renewed — check again"** unlocks the app |
| 15 | Offline build | 6 | no server configured → login form says the license server is not connected; no ad on day 1; **built-in DocGen message after ~15 days**, its button opens License & Account; not repeated within 15 days; **setting the clock back does not extend the 15 days** |
| 16 | 20,000 documents | 6 | see performance below |

## 2. Desktop performance (20,000 documents)

20,000 documents with items were inserted into the app database (5 types, 700 products),
then the app was restarted.

| Measurement | Result |
|-------------|--------|
| Document Manager opens (list + summary + folders) | **~0.7 s** |
| Search "Customer 19999" (number/party/product LIKE search) | **~0.2 s** incl. WebDriver round-trip |
| Last page (offset 19,950) | **20 ms** |

Supported by indexes on type, date, status, party, folder, `(deleted_at, issue_date, id)`,
item names, and paging (50 rows per page, "Load more").

## 2b. UI review (window widths 1366, 1024 and 960 px — the app's minimum)

Checked Dashboard, Document Manager, editor (form and totals), product form, Settings →
Documents and the document view at each width; the review script also checks that nothing
overflows horizontally (none found). Issues found and fixed in this round:

| Issue | Fix |
|-------|-----|
| Dialogs moved focus to their first button, so the product dialog opened on the Product/Service toggle instead of Name | dialogs keep a field that focused itself, otherwise start in the first input |
| Esc inside a dropdown in a dialog closed the whole dialog | dialogs let an open dropdown / suggestion list / help tip close first (e2e check) |
| Choosing a saved client needed a second click (the suggestion list re-opened) | the chosen value no longer triggers a new search; affects all name/product pickers |
| Dashboard card titles cut off ("Proforma…") with five columns | icon and round **+** on top, title and count below |
| Native dropdowns (e.g. "Price is") looked different from the searchable selects | same white field and chevron everywhere |
| At 960 px the 30-day green line disappeared in the icon sidebar | line and days stack vertically |
| Recent Documents columns shifted when an amount was "—" | fixed column widths |
| Tax field truncated ("CGST + SGST (same st…") | short labels, explanation moved to **?** |
| "Leave empty for automatic numbering" hint pushed the first form row out of line | moved into **?** help |

The downloaded 3-copy PDF was rendered page by page: A4, copy label per page
(Original / Duplicate / Triplicate), Tally grid lines unbroken, CANCELLED mark kept.

## 3. Server load test (10,000 clients + licenses)

`npm run loadtest` seeds 10,000 clients with licenses and devices, then measures each
endpoint. Rate limits are disabled for this run only (they are verified by
`test/ratelimit.test.js`).

| Endpoint | Concurrency | SQLite req/s · p50 · p95 | MySQL 8.0 req/s · p50 · p95 |
|----------|------------:|--------------------------|---------------------------------|
| `GET /api/app/config` (desktop check) | 50 | 723 · 62 ms · 86 ms | 566 · 83 ms · 117 ms |
| `POST /api/app/events` (ad counters) | 50 | 894 · 52 ms · 74 ms | 697 · 70 ms · 97 ms |
| `POST /api/app/activate` (new device) | 20 | 356 · 52 ms · 76 ms | 285 · 68 ms · 113 ms |
| `POST /api/app/login` (bcrypt) | 10 | 6 · 1.7 s · 2.8 s | 6 · 1.7 s · 1.9 s |
| `GET /api/admin/clients` page 1 | 20 | 513 · 37 ms · 57 ms | 497 · 35 ms · 67 ms |
| `GET /api/admin/clients?q=…` search | 20 | 63 · 311 ms · 364 ms | 135 · 145 ms · 177 ms |
| `GET /api/admin/clients` last page | 20 | 399 · 49 ms · 61 ms | 364 · 52 ms · 68 ms |
| `GET /api/admin/licenses?status=active` | 20 | 101 · 188 ms · 242 ms | 448 · 42 ms · 77 ms |
| `GET /api/admin/stats` | 10 | 268 · 37 ms · 51 ms | 294 · 31 ms · 47 ms |

Errors: **0** in every row.

Review notes:

- The desktop-facing endpoints (config, events, activation) handle hundreds of requests per
  second on one process. Desktop apps check the configuration about **once a month**, so
  100,000 installations produce roughly 3,300 checks a day.
- Sign-in is deliberately slow (bcrypt cost 11 ≈ 0.25 s CPU per attempt) to resist password
  guessing. Sign-ins happen once per computer, so ~6/s on 4 vCPU is ample; add CPU or
  instances if needed. It is additionally rate-limited per IP.
- Found and fixed during the review: the license list counted rows with an unnecessary join
  to `clients`; the count now joins only when searching (`GET /api/admin/licenses` ~25–40 % faster).
- Admin search uses case-insensitive substring matching (`LIKE`) over name, e-mail, business
  and phone; ~145 ms on MySQL at 10,000 clients. For hundreds of thousands of clients add a
  MySQL FULLTEXT index on those columns.
- Use MySQL 8 in production (the SQLite mode is for development and small single-instance setups).
  Timestamps are stored as ISO-8601 UTC text on both databases (no year-2038 limit, no time-zone
  surprises).

## 3b. Client panel, admin panel and DocGen Mobile (end-to-end)

`npm run test:portal` (119 checks) drives the real server, website and panels in Chromium with a stand-in
for Razorpay (same signatures):

- Product page: one pricing card per duration (1 / 2 / 5 years, 5 years marked *Best value*), "Buy now"
  jumps to the cards; the comparison includes DocGen Desktop and DocGen Mobile; FAQ; contact
  info.reynrel@gmail.com; "DocGen on Mobile" section with screenshots and a button to the `/mobile`
  installation page, which has the 4-step Android guide with pictures. Each pricing card shows its own plan
  name and duration (Standard 1-year, Plus 2-year, Premium 5-year — never "Lifetime"); header Login button;
  footer links to the policies, Contact Us and Help & Support. Checkout: choosing 5 years changes the total;
  **payment does not start until the Terms & Conditions box is ticked** (also on extensions).
- Policies (Terms, Privacy, Shipping, Cancellation & Refunds) open; Contact Us sends a visitor's message and
  shows its request number; on a phone the header shows **Login** and the ☰ menu (Pricing, Help & Support,
  Contact, Login, Buy now).
- Client panel **Help & Support**: new request → conversation; list of my requests. Admin: dashboard shows
  requests waiting, **Support requests** lists website and panel requests, the admin answers (status Answered).
- Payment → license key; **My License** shows the key, start and expiry date, days left, computers and
  phones separately, payments with their duration; sidebar: My License, Services, Downloads, Account.
- Two phones activate with the key; the **third is refused by the server** (409 `DEVICE_LIMIT`), listed as 2 of 2.
- **Extend** → Services with the license selected; 2 years shows the new expiry (current end + 730 days)
  before paying; Razorpay opens for ₹2,250; after the server verifies the signature the expiry moves (1,095 days left).
- **Downloads**: Windows installer downloads; Mobile → installation page. **Account**: details saved.
- **Phone width (390 px)**: the sidebar becomes a menu (hidden until opened, closes after choosing),
  no sideways scrolling; `/mobile` has the install button and QR code; `/app/` serves the PWA with its manifest.
- Admin: prices per duration edited and a 3-year price added (stored shortest first), phone limit raised
  to 3, website updates at once; Downloads: Linux link added, macOS and Mobile switched off → the
  customer's downloads follow (windows, linux) and the website hides the mobile section; switched on again.

`npm run test:mobile` (97 checks) runs DocGen Mobile in a phone-sized touch browser against the real server. The phone
app uses the desktop app's document engine and templates, so these checks also cover that shared code on a phone:

- Installation page, manifest, service worker, install banner; activation (wrong key refused, key, email + password).
- Setup: company (GSTIN → state), business type and currency, tax name (GST selected for INR, no invoice on this step),
  then the template with a live sample invoice (Professional selected for GST); 8 dashboard cards.
- Company settings with address, bank details, UPI and a logo chosen from the phone.
- Tax invoice: next number shown before saving, GSTIN → state → IGST, additional details (vehicle no.), item saved to
  Products, units, IGST 9,180.00, grand total 60,180.00, amount in words, live preview; printed with title, numbers,
  both GSTINs, place of supply, HSN, bank details and UPI QR; switched through all 4 templates; status Paid; contact
  (WhatsApp link); history.
- Convert invoice → payment receipt (amount carried over, "created from"), duplicate (INV-00002), cancel with a reason
  (kept, marked CANCELLED).
- Quotation: saved customer and product picked from suggestions, 10 % discount (26,550.00), no bank details by default.
- Documents: list, status summary, search by number and by product, type filter, status quick change, delete → Deleted →
  restore; no uploaded-files section on the phone. Sales CSV with the party GSTIN.
- Products: category, HSN, price including GST, purchase price, category filter.
- Settings: no Units, General or Currency sections on the phone; default template + 2 copies (second copy prepared for
  printing), numbering format `INV/2026-27/0003`, per-type title (DELIVERY NOTE), challan without prices.
- Backup file (documents, logo); restore removes a product added after the backup; works offline; reopened without
  signing in.
- Second phone: data saved by the first mobile version is converted (invoice INV-00007) and numbering continues at
  INV-00008; phone limit enforced by the server; fake localStorage does not unlock; sign out frees a place; expiry locks
  and "Check again" unlocks; a phone removed in the panel must activate again.
- Plain `http://` network address: activation, a saved invoice and reopening work without `crypto.randomUUID` /
  `crypto.subtle`; the app explains that installing needs `https://`.

## 4. Security checks covered by tests

- Rate limiting: 30 sign-in/activation attempts per 15 minutes per IP, then HTTP 429 (`ratelimit.test.js`).
- Input validation, duplicate e-mails, unauthenticated admin access and pagination limits are rejected with clear errors (API tests).
- License tokens: Ed25519 signature verified by the desktop, bound to the device; tampered
  payload, wrong key and other device are rejected (Rust tests); the server rejects tampered or foreign tokens on refresh (API tests).
- The trial survives a database reset (install marker file) and is not extended by moving the clock back (Rust tests + e2e).
- Remote configuration validation: HTTPS-only URLs, length and range limits (Rust tests); ad
  scripts never run (e2e).
- Financial documents are cancelled, never deleted; history is kept (e2e).
- Business data is never sent: the desktop only sends license/device identifiers and anonymous ad counters.
- Checkout without an account (`business-flow.test.js`): name/mobile/email validated; the account is created
  without a password; an email that already has an account (password or purchase) must sign in; the buyer
  is signed in only after a verified payment; the license is valid for the product period from the payment
  date; the email carries the code, end date, a working 7-day download link and a 7-day create-password link;
  the admin's new price and period apply to the next purchase.
- Licensing (`business-flow.test.js`): a suspended account blocks its licenses (refresh → suspended, code
  activation refused); an expired license gives a clear "expired on … renew" message at sign-in; a refund
  revokes the license it bought.
- Payments (`business-flow.test.js`, against a local stand-in for the Razorpay API): the order amount
  comes from the product; forged signatures and payments for another order are refused; the webhook and
  the browser confirmation arriving at the same moment issue exactly one license (SQLite and MySQL);
  retried webhooks change nothing; underpaid, unsigned and failed payments never issue a license;
  test payments are off unless explicitly enabled and never in production.
- Downloads: nothing before paying; personal links checked against an active license at download time;
  wrong/expired links redirect to the account page.
- Password reset: same answer for unknown emails; links work once and expire with a password change.
- Portal/admin never use browser alert/confirm/prompt boxes (e2e counts them: 0).
- Prices and durations (`business-flow.test.js` + portal e2e): the amount comes from the chosen price row in
  the database (the browser sends only ids); inactive or foreign price ids are refused; the duration
  bought is stored with the payment, so a later price change never alters it; an extension adds the
  duration to the current expiry (or to today when expired).
- Phones (`business-flow.test.js`, both e2e tests): computers and phones are counted separately on the server;
  one more than the license allows is refused; a product with 0 phones refuses the mobile app.
- Secrets: the Razorpay Key Secret, webhook secret, JWT secret and license private key never leave the
  server; the browser and the apps get only the Key ID (with a server-created order) and the license public key.

## 5. Known limitations

- **Direct PDF download** is implemented for Windows (WebView2 `PrintToPdf`) and Linux
  (WebKitGTK). Linux is covered by the e2e test; the Windows code is compiled and packaged by CI
  but was not clicked through on Windows in this run. On macOS the button falls back to the
  print dialog ("Save as PDF").
- Razorpay is tested against a local stand-in for its Orders API and Checkout window (same
  signatures and webhook format), not against Razorpay's servers; do one real test payment with
  `rzp_test_…` keys before going live. Emails are tested with a captured outbox, not a real SMTP server.
- Ad images must be HTTPS URLs; the e2e test used an HTML ad (no external image) because the test
  machine has no public HTTPS image host.
- The Professional layout is modelled on the standard GST invoice particulars (CGST Rule 46)
  and the common Tally print layout; it is not an official Tally format.

## How to re-run everything

```bash
# desktop
cd document-generator
npm ci && npm test && npm run lint && npm run test:rust
npx tauri build --debug --no-bundle && xvfb-run -a node e2e/run.mjs

# server (SQLite; add TEST_DATABASE_URL / DATABASE_URL=mysql://… for MySQL)
cd ../server && npm ci && npm test && npm run loadtest

# website + client panel + admin panel (served by the server): ad → duration → Razorpay (stand-in) → license,
# extend, downloads, phone width → admin
npm run build && npm run test:portal
# DocGen Mobile (phone-sized browser)
npm run test:mobile
```

## Full A4 pages (Modern and Professional) — 7 October 2026

Professional and Modern are drawn as whole A4 pages (`document-generator/src/renderer/paging.js`): the bill is measured
once, its item rows are split over pages, and every page is stretched to the full A4 height (12 mm margins) with an
empty ruled filler in the item table. Checked by printing to A4 PDF and counting pages:

| Bill | Professional | Modern | Standard / Simple (unchanged) |
| --- | --- | --- | --- |
| 1 item | 1 full page | 1 full page | flow as before |
| 10 items | 1 full page | 1 full page | — |
| 50 products | 3 full pages | 3 full pages | — |
| 50 services | 2 full pages | 3 full pages | — |
| 50 products × 3 copies | 9 pages | — | — |

- Page 1 has the full header. Later pages have a short "continued" header and the item column headings.
- Rows are never cut. Pages that aren't last end with "Continued on page 2 …".
- Totals, the GST summary, bank details and signature stay together on the last page, which always keeps a few rows.
- Every page of a multi-page bill shows "INV-… · Page 1 of 3", including in the Linux webview.
- The preview on desktop and phone shows the same pages.
- Chrome engines (Windows app, Android phones) print the planned size exactly.
- WebKit (Linux app, Safari) prints with its own scale. Pages are planned 3 % shorter there, so they never spill onto an
  extra page. Checked with the WebKitGTK print path the Linux app uses.
- Unit test: `planPages` (every row placed once, each page filled to the foot, the last page never holds the totals alone).
