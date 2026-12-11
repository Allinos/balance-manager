# Order Documents — template format

Each file in this folder (`hr.js`, `business.js`, …) has a **default export: an array of templates**.
`index.js` joins them. A template turns a few form fields into a finished, printable document
(letter, certificate, memo/notice or agreement) on the company's letterhead.

```js
/** @type {import('./types').LetterTemplate[]} */
export default [
  {
    id: 'experience-certificate',          // unique, kebab-case, never change once shipped
    category: 'hr',                        // see CATEGORIES in index.js
    title: 'Experience Certificate',       // name in the library and printed title for certificates
    description: 'Confirms the period of employment, designation and conduct of a former employee.',
    keywords: ['service certificate', 'work experience'],   // extra search words (optional)
    layout: 'certificate',                 // 'letter' | 'certificate' | 'memo' | 'agreement'
    fields: [
      { key: 'name', label: 'Employee name', required: true, placeholder: 'e.g. Priya Nair' },
      { key: 'gender', label: 'Refer to as', type: 'select', options: ['Ms.', 'Mr.', 'Mx.'], default: 'Ms.' },
      { key: 'designation', label: 'Last designation', required: true, placeholder: 'e.g. Senior Accountant' },
      { key: 'from', label: 'Joined on', type: 'date', required: true },
      { key: 'to', label: 'Last working day', type: 'date', required: true },
      { key: 'salary', label: 'Monthly salary', type: 'money' },
      { key: 'duties', label: 'Main duties (optional)', type: 'textarea', placeholder: 'One per line' },
    ],
    // Recipient block (letter layout). Array of lines; empty/undefined lines are dropped.
    to: (v) => [v.name, v.address],
    subject: (v) => `Experience certificate — ${v.name}`,        // letter/memo: printed as "Subject: …"
    salutation: () => 'To whom it may concern',                 // letter: e.g. `Dear ${v.name},`
    body: (v, c) => `This is to certify that ${v.gender} ${v.name} worked with ${c.company.name} ...

${v.duties ? c.bullets(v.duties) : ''}

We wish ${c.pronoun(v.gender)} every success.`,
    closing: 'Yours faithfully,',            // letter/certificate; default 'Yours sincerely,'
    signatory: (v, c) => ({ name: v.signName, title: v.signTitle || 'Authorised Signatory' }), // optional
    acceptance: (v) => `I, ${v.name}, accept ...`,   // optional: adds an acceptance & signature block for the recipient
    enclosures: (v) => ['Copy of PO'],       // optional list printed as "Encl.:"
    cc: (v) => ['HR file'],                  // optional
    // agreement layout only:
    parties: (v, c) => [
      { role: 'First Party', name: c.company.name, details: c.company.address },
      { role: 'Second Party', name: v.party, details: v.partyAddress },
    ],
    witnesses: true,                         // agreement: two witness lines
  },
];
```

## Fields

- `type`: `text` (default) · `textarea` · `date` · `money` · `number` · `select` (`options`: strings) · `phone` · `email`.
- `default`: a string, or `(c) => string` (e.g. `(c) => c.today`). Dates are ISO `YYYY-MM-DD`.
- `required: true` for the fields the document cannot do without. Keep forms short: 4–10 fields.
- `half: true` puts two short fields side by side.
- Every field value arrives in `v` as a **string** ('' when empty). Write bodies that still read well when an optional
  field is empty (use `v.x ? … : ''`).
- Common signatory fields are added automatically to every template: `signName`, `signTitle` (Authorised Signatory).
  Recipient fields are **not** automatic: add `name`/`address` etc. yourself.
- The letter date and reference number are automatic (`c.date(c.letterDate)`, `c.refNo`) — do not add fields for them.

## Body text

Plain text; the renderer turns it into a document:
- a blank line separates paragraphs;
- lines starting `1. `, `2. ` … form a numbered list; lines starting `- ` form a bullet list;
- `## Heading` makes a section heading (agreements: `## 1. Term`);
- `**bold**` is bold;
- a line `| a | b |` table (first row = header) for short tables (salary breakup etc.).

## Context `c`

| `c.company` | `{ name, address, phone, email, website, gstin, tax_id, state, country }` |
| `c.date(iso)` | date in the user's chosen format (`''` for empty) |
| `c.money(v)` | amount with the currency symbol, e.g. `₹45,000.00`; `c.words(v)` → "Forty-five thousand rupees only" |
| `c.today` | ISO today |
| `c.taxLabel` | `'GST'`, `'VAT'`, `'Sales Tax'` … ; `c.taxIdLabel` → `'GSTIN'`, `'TRN'`, `'VAT No.'`, `'EIN'` … |
| `c.country` | e.g. `'India'`, `'United Arab Emirates'` — use for wording that differs by country |
| `c.bullets(text)` | each non-empty line → `- line` |
| `c.pronoun(title)` / `c.possessive(title)` | 'her'/'him'/'them' and 'her'/'his'/'their' for `Ms.`/`Mr.`/`Mx.` |
| `c.subject(title)` | 'she'/'he'/'they' |

## Writing rules

- Realistic, professional, plain business English — what a real HR manager or accountant would send. No filler.
- Country-neutral by default. Where law differs (notice period, gratuity, PF, GST), keep it general or use `c.country` /
  `c.taxLabel`. Never invent statute section numbers.
- Agreements end with a one-line note in the library description: "Have a lawyer review before signing." (not in the body).
- No real people or companies in placeholders other than generic Indian/international example names.
