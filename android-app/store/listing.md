# DocGen for Android — Google Play store listing (ASO)

Package: `in.reynrel.docgen` · Play URL: <https://play.google.com/store/apps/details?id=in.reynrel.docgen>
Prepared December 2026. Everything below describes features the app has today (see `android-app/README.md`);
update the listing whenever a feature changes — Google Play's Metadata policy requires the listing to match the app.

## How Google Play ranks and reviews a listing (what this copy follows)

- Play has **no keyword field**. Search relevance comes from the **title, short description and full description**
  (plus the developer name), and ranking also weighs installs, retention, ratings and Android vitals (crashes, ANRs).
  Write for people first; repeat a main phrase a few times naturally, never as a list of keywords.
- **Limits:** title ≤ 30 characters, short description ≤ 80, full description ≤ 4,000.
- **Metadata policy** (Play Console Help, *Metadata* and *Best practices for your store listing*): no keyword stuffing
  or repeated keywords, no testimonials or reviews by unnamed users, no ranking or award claims ("#1", "Best",
  "Top", "App of the year") without a source, no price or promotion text ("Free", "50% off", "Sale") in the **title,
  icon, developer name or screenshots/feature graphic**, no emojis, ALL CAPS words or repeated punctuation in the
  title and short description, nothing that imitates Google Play badges or other apps. The rules apply to every
  translation too.
- **Graphics:** icon 512 × 512 PNG (`store/play-icon-512.png`); feature graphic 1024 × 500 (`store/feature-graphic-1024x500.png`);
  2–8 phone screenshots (9:16; at least 4 at 1080 px or more makes the app eligible for more Play surfaces) — we have 7.

## 1. App title (≤ 30)

**`DocGen: GST Invoice & Billing`** — 29 characters.

Why: the brand first, then the two highest-intent Indian searches ("GST invoice", "billing"). No "free", no "best".
Alternative for a later A/B test (Store listing experiments): `DocGen: Invoice & Bill Maker` (28).

## 2. Short description (≤ 80)

**`GST invoices, quotations & bills offline. Customer ledger & WhatsApp reminders.`** — 79 characters.

Alternative for an experiment: `GST bills, quotations & receipts. Track payments, send WhatsApp reminders.` (74).

## 3. Full description (≤ 4,000) — 2,648 characters

Paste as plain text (Play shows line breaks; the bullets are the "•" character, not Markdown).

```
DocGen helps small businesses, shops, traders and freelancers make GST invoices, quotations, receipts and retail bills on an Android phone — and keep track of who has paid. It works offline, and your business data stays on your phone.

START FREE
Create a free account with your name, business name and mobile number, and protect it with a 6-digit PIN. The free plan includes every feature for up to 20 documents, 20 payments and 20 customers & vendors. When your business grows, upgrade to Premium: no limits, no ads, and DocGen on your computer too. Everything you made stays on your phone.

GST INVOICES AND BILLS IN SECONDS
• GST tax invoices with HSN/SAC codes, CGST + SGST or IGST worked out from the place of supply
• Quotations, proforma invoices, delivery challans, credit notes, purchase orders, receipts and payment vouchers
• Retail bill without GST for counter sales, with a UPI QR code
• Discounts, extra charges with their own GST rate, round off and amount in words
• Professional templates with your logo, signature and bank details
• Save as PDF, print, or share on WhatsApp in one tap

PAYMENTS AND CUSTOMER LEDGER
• Mark each bill paid, part-paid or on credit
• A simple ledger for every customer and vendor: Given and Received, with the balance always up to date
• Unpaid bills in one tap, filter by date
• Send a payment reminder by WhatsApp or SMS, with a due date
• A notification on the day a customer's bill is due

REPORTS AT A GLANCE
• Sales, purchases, money in and money out
• What customers still owe you, sales by month and top customers
• Summary cards and a 6-month sales chart on Home, if you like

MADE FOR YOUR SHOP COUNTER
• Print receipts on a Bluetooth thermal printer (58 mm or 80 mm)
• Saved customers and products: search, select and your bill is ready
• Calendar date picker and simple screens — no accounting knowledge needed

PRIVATE AND OFFLINE
• Bills, customers, products and payments are stored on your phone, not uploaded
• PIN lock every time the app opens
• Works without internet; internet is needed only to create or log in to your account
• Log in with your mobile number and PIN after a reinstall or on a new phone

ADS
The free plan shows occasional ads: after your 20 free documents you can watch a short video to make one more, and a full-screen ad appears at most once a week. Premium has no ads.

ALSO ON YOUR COMPUTER
DocGen is also desktop software for Windows, macOS and Linux with the same documents and templates. Learn more and download a free trial at reynrel.in.

Questions or ideas? Write to info.reynrel@gmail.com or visit reynrel.in/support — we reply within one working day.
```

Notes on the copy:
- Main phrases appear naturally 1–3 times each: *GST invoice*, *billing / bill*, *quotation*, *receipt*, *ledger*,
  *payment reminder*, *WhatsApp*, *offline*, *small business*. No keyword lists, no ranking claims, no reviews.
- The free plan, its limits and the ads are stated plainly (Play reviews "free" claims against the app).
- "SMS reminders": the Play build has no `SEND_SMS` permission — SMS opens the phone's SMS app with the message ready.
  The wording ("send … by WhatsApp or SMS") stays true for that build.

## 4. Category and tags

- **Category:** *Business* (alternative: *Productivity*; Business matches invoicing/billing apps and the competition
  users compare us with).
- **Tags** (Play Console → Store presence → Store settings → *Manage tags*; choose up to 5 that Play offers):
  *Invoicing*, *Billing*, *Accounting* (only if offered as a tag — the app is not full bookkeeping, so prefer the
  first two), *Small business*, *Receipts / Point of sale* if available. Pick from Play's list; do not invent tags.
- **Contact details:** email `info.reynrel@gmail.com` (required), website `https://reynrel.in`, phone optional.

## 5. Keywords and rationale

Play has no keyword field — these are the phrases the title and descriptions are written around.

| Keyword / phrase | Where | Why |
|---|---|---|
| GST invoice, GST bill | title, short, full | Highest-intent Indian searches; the app makes GST tax invoices with CGST/SGST/IGST and HSN |
| billing app, bill maker | title, full | Generic "billing" searches by shops and traders |
| invoice maker / invoice app | full | Broad search term; worth testing "Invoice & Bill Maker" in the title |
| quotation maker, estimate | short, full | Quotations are a top-3 document for contractors and service businesses |
| receipt, retail bill, thermal printer | full | Counter shops; Bluetooth 58/80 mm receipts are a differentiator |
| customer ledger, khata, udhaar | full ("ledger"), Hindi listing ("खाता") | People search for khata apps; our ledger (Given/Received) answers that need — use "khata" only in the Hindi listing, where it is the natural word |
| payment reminder, WhatsApp | short, full | Strong differentiator; frequent search |
| offline billing | short, full | Many small businesses have patchy internet; true for the app |
| delivery challan, proforma invoice, credit note | full | Long-tail document searches with low competition |
| small business | full | Context word, appears in many queries |

Avoid: competitor brand names (Vyapar, Khatabook, myBillBook, Tally), "best", "#1", "free" in the title,
"no ads" (the free plan has ads), "GST filing / returns" (the app does not file returns).

## 6. Screenshot order and captions

Existing files `android-app/store/screenshots/` (1080 × 1920, phone frame with a headline — generated by
`store/tool/compose.mjs`). Upload in this order: the first 3 are what most visitors see.

| # | File | Caption (headline / sub-line) |
|---|---|---|
| 1 | `phone-02-invoice-view.png` | GST invoices in seconds — Print, save as PDF or share on WhatsApp |
| 2 | `phone-01-home.png` | Know who owes you — Payments due, overdue bills and today's work on one screen |
| 3 | `phone-03-ledger.png` | A simple ledger for every customer — Given, received and the balance, always up to date |
| 4 | `phone-04-parties.png` | Customers & vendors in one place — See who will pay you and whom you will pay |
| 5 | `phone-05-reports.png` | Your business at a glance — Sales, money in and money still to come |
| 6 | `phone-06-documents.png` | Every bill, neatly kept — Invoices, receipts and quotations, find any in a second |
| 7 | `phone-07-welcome.png` | Start with a free account — Your data stays on your phone, protected by a PIN |

Rationale: lead with the core job (a GST invoice), then the differentiator (who owes you / ledger). The current
headline on the welcome screen says "Free to start": price/promotion words are not allowed in screenshots under the
current Metadata policy, so re-render slide 7 with the caption above (edit `SLIDES` in `store/tool/compose.mjs`:
`['01-welcome', 'Start with a free account', 'Your data stays on your phone, protected by a PIN']`).
Keep text large (readable at thumbnail size), one message per screenshot, no Play badges, no ratings.

## 7. Feature graphic (1024 × 500)

- One short line, e.g. **"GST invoices, quotations & payment reminders"** next to the DocGen icon and one phone
  screenshot; large type (≥ 48 px headline), high contrast, nothing important near the edges (Play may crop or overlay
  a play button if a promo video is added).
- No price or promotion words ("Free", "Offer", "% off"), no "Best/#1", no Google Play badge, no small print.
- Keep it in the brand colours (blue #224cc8, gold #d8943e) so it matches the icon. Re-check the existing
  `store/feature-graphic-1024x500.png` against these rules.

## 8. Localisation

Play shows a translated listing to users whose device language matches; Play can also auto-translate, but a
hand-written listing reads better and ranks for local search words. Translate the app's UI before promoting a
language heavily (a localized listing for an English-only app sets the wrong expectation — say "App in English"
in the description).

| Locale | Suggestion |
|---|---|
| **English (India) en-IN** — default | Listing above. |
| **Hindi hi-IN** | Title `DocGen: GST बिल और इनवॉइस` (25). Short: `GST बिल, कोटेशन और रसीद बनाएं। ग्राहक खाता और WhatsApp रिमाइंडर, ऑफ़लाइन।` (73). Use everyday Hinglish words people search with: बिल, इनवॉइस, कोटेशन, खाता, उधार, रसीद, GST. Add "ऐप अंग्रेज़ी में है" while the app UI is English-only. Have a native speaker review. |
| **English (UK) en-GB** | Same copy (it has no US-only spellings); replace "GST" with "VAT" only if the Android build supports VAT invoices for the UK; otherwise keep the default listing (Play falls back to it). |
| **English (US) en-US** | Same copy with US spelling ("color"); lead with "invoice & estimate maker" rather than GST. Mention sales tax only if the app supports it. |
| **Arabic ar (UAE / Saudi Arabia)** | Only once the Android build supports VAT invoices (TRN, 5 % / 15 % VAT) and right-to-left text is checked. Draft title `DocGen: فواتير وعروض أسعار` (26); short `فواتير ضريبية وعروض أسعار وإيصالات بدون إنترنت. دفتر عملاء وتذكير عبر واتساب.` (77). Professional translation and review by a native speaker; Saudi e-invoicing (ZATCA/FATOORA) must not be claimed unless supported. |

## 9. Play Console checklist

- [ ] **Store listing**: title, short and full description (above); icon; feature graphic; 7 screenshots in the order above.
- [ ] **Contact details**: email `info.reynrel@gmail.com`, website `https://reynrel.in`.
- [ ] **Privacy policy URL**: `https://reynrel.in/privacy-policy` (redirects to `https://reynrel.in/privacy`; either works).
- [ ] **App access**: the app needs a free account (mobile number + PIN). Give reviewers a test account (mobile and
      PIN) in *App content → App access*, or explain that anyone can create one in the app.
- [ ] **Ads**: *Contains ads* = **Yes** (AdMob, free plan only).
- [ ] **Data safety**:
  - *Personal info*: **name**, **phone number**, and business name (as "Other info") — collected for the free
    account (Firebase Authentication + Firestore profile `users/{uid}`): purpose *Account management*; required;
    encrypted in transit; not shared; users can request deletion.
  - *Device or other IDs*: **advertising ID** — collected by the Google Mobile Ads SDK (AdMob) for free users:
    purposes *Advertising or marketing*, *Analytics* and *Fraud prevention, security*; shared with Google as the ad
    provider (check the current AdMob Data safety guidance and declare exactly what it lists).
  - *App activity / diagnostics*: declare what the AdMob and Firebase SDKs collect per their Data safety guides
    (e.g. app interactions, crash logs, diagnostics) — do not leave these out.
  - **Not collected**: bills, customers, products, payments — they stay on the phone. SMS is sent through the SMS
    app (no SMS permission in the Play build).
  - Encryption in transit: Yes. Deletion: Yes (see below).
- [ ] **Account deletion** (required for apps with accounts): in-app path + web URL
      `https://reynrel.in/delete-account` (explains what is deleted and kept, and how long).
- [ ] **Target audience and content**: 18+ (business users); not directed at children. Content rating questionnaire
      (IARC): no violence etc. → expect "Everyone"/"3+".
- [ ] **Financial features declaration** (App content): the app makes invoices and records payments; it does not
      provide loans, payments processing, banking or investment services — answer accordingly.
- [ ] **Permissions**: notifications (due-date reminders), Bluetooth (thermal printer). No `SEND_SMS` in the Play build.
- [ ] **Ads consent**: Google UMP consent form for EEA/UK users before ads (if distributed there).
- [ ] **Government apps / news / health**: not applicable.
- [ ] **Store settings**: category *Business*; tags (section 4).
- [ ] **Release**: internal testing first, then closed testing (new personal developer accounts must run a closed test
      with testers for the required period before production), then production with a staged rollout.
- [ ] **After launch**: reply to reviews (in the reviewer's language), watch Android vitals (crash and ANR rates), and
      run *Store listing experiments* on the title/short description/first screenshot one at a time.

## 10. On the website

The website links to the Play listing wherever the Android app is mentioned (home page "DocGen for Android"
section, the /mobile banner, /free-download), using the package URL above unless Admin → Website → *DocGen for
Android* sets another link.
