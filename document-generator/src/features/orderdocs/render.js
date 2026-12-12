/**
 * Other Documents: turns a library template (templates/SCHEMA.md) plus the form values into the parts of a printed
 * document, and parses the body's mini-markup into blocks for the renderer.
 */

import { formatDate } from '../../utils/dates.js';
import { formatAmount } from '../../utils/format.js';
import { amountInWords } from '../../utils/numberToWords.js';
import { countryOf, taxIdLabelOf } from '../../config/countries.js';
import { currencyInfo } from '../../services/documentService.js';

const BLANK = '__________';

/** Signatory fields every template gets (after its own fields). */
export const SIGN_FIELDS = [
  { key: 'signName', label: 'Signed by', placeholder: 'e.g. Rakesh Sharma', half: true },
  { key: 'signTitle', label: 'Designation', placeholder: 'Authorised Signatory', half: true },
];

const PRONOUN = { 'Ms.': ['she', 'her', 'her'], 'Mrs.': ['she', 'her', 'her'], 'Mr.': ['he', 'him', 'his'] };
const forms = (title) => PRONOUN[title] || ['they', 'them', 'their'];

/** Plain number from a money field ('45,000' → '45000'); '' when not a number. */
const cleanAmount = (v) => {
  const t = String(v ?? '').replace(/[^\d.-]/g, '');
  return /^-?\d+(\.\d+)?$/.test(t) ? t : '';
};

/** The `c` every template function receives. */
export function buildContext({ company = {}, settings = {}, letterDate = '', refNo = '' }) {
  const cur = currencyInfo(settings, settings.baseCurrency);
  const country = countryOf(company);
  const taxLabel = settings.taxSystem === 'NONE' ? 'Tax' : settings.taxSystem === 'GST' ? 'GST' : settings.taxLabel || 'VAT';
  const money = (v) => {
    const n = cleanAmount(v);
    return n ? formatAmount(n, { decimals: cur.decimals, currency: cur.code, symbol: cur.symbol }) : String(v ?? '');
  };
  return {
    company: {
      name: company.name || 'Your Company',
      address: [company.address, [company.city, company.state, company.pin].filter(Boolean).join(', ')].filter(Boolean).join('\n'),
      phone: company.phone || '',
      email: company.email || '',
      website: company.website || '',
      gstin: company.gstin || '',
      tax_id: company.gstin || company.vat_number || '',
      state: company.state || '',
      country: company.country || country.name,
    },
    date: (iso) => (/^\d{4}-\d{2}-\d{2}/.test(iso || '') ? formatDate(iso, settings.dateFormat) : String(iso || '')),
    money,
    words: (v) => {
      const n = cleanAmount(v);
      return n ? amountInWords(n, cur.code, cur.decimals) : '';
    },
    today: new Date().toISOString().slice(0, 10),
    letterDate,
    refNo,
    taxLabel,
    taxIdLabel: taxIdLabelOf(company, settings),
    country: company.country || country.name,
    bullets: (text) =>
      String(text || '')
        .split('\n')
        .map((l) => l.trim().replace(/^[-•*]\s*/, ''))
        .filter(Boolean)
        .map((l) => `- ${l}`)
        .join('\n'),
    subject: (t) => forms(t)[0],
    pronoun: (t) => forms(t)[1],
    possessive: (t) => forms(t)[2],
  };
}

/** Form fields of a template, with the common signatory fields. */
export const fieldsOf = (template) => [...(template.fields || []), ...SIGN_FIELDS.filter((f) => !(template.fields || []).some((x) => x.key === f.key))];

/** Starting values: each field's default ('' otherwise). */
export function defaultValues(template, ctx) {
  return Object.fromEntries(
    fieldsOf(template).map((f) => {
      const d = typeof f.default === 'function' ? f.default(ctx) : f.default;
      return [f.key, d == null ? (f.type === 'select' && f.options?.length ? f.options[0] : '') : String(d)];
    }),
  );
}

/** Required fields still empty (labels). */
export const missingFields = (template, values) =>
  fieldsOf(template)
    .filter((f) => f.required && !String(values[f.key] ?? '').trim())
    .map((f) => f.label);

const run = (fn, v, c, fallback = '') => {
  if (typeof fn !== 'function') return fn ?? fallback;
  try {
    return fn(v, c) ?? fallback;
  } catch (e) {
    console.error('[orderdocs] template error', e);
    return fallback;
  }
};
const lines = (arr) => (Array.isArray(arr) ? arr : [arr]).map((x) => String(x ?? '').trim()).filter(Boolean);

/**
 * Every printed part of a document. `override` = { subject, body } typed by the user ('' = from the template).
 * Dates in the values are formatted for the template (the raw ISO values stay in `values`).
 */
export function renderParts(template, values, ctx, override = {}) {
  // A required field still empty shows as a blank line to fill in (saving asks for it first).
  const v = Object.fromEntries(
    fieldsOf(template).map((f) => {
      const val = String(values?.[f.key] ?? '').trim();
      return [f.key, val || (f.required ? BLANK : '')];
    }),
  );
  // A field the template does not define reads as '' (never "undefined" in print).
  const vv = new Proxy(v, { get: (o, k) => (typeof k === 'string' && k in o ? o[k] : '') });
  const layout = template.layout || 'letter';
  const sign = run(template.signatory, vv, ctx, null) || {};
  return {
    layout,
    title: template.printTitle ? run(template.printTitle, vv, ctx, template.title) : template.title,
    to: lines(run(template.to, vv, ctx, [])),
    subject: override.subject?.trim() ? override.subject.trim() : String(run(template.subject, vv, ctx, '')),
    salutation: String(run(template.salutation, vv, ctx, layout === 'letter' ? 'Dear Sir / Madam,' : '')),
    // An amount in words left empty would print "()".
    body: override.body?.trim() ? override.body : String(run(template.body, vv, ctx, '')).replace(/ ?\(\s*\)/g, ''),
    closing: layout === 'agreement' || layout === 'memo' ? '' : String(run(template.closing, vv, ctx, 'Yours sincerely,')),
    signatory: { name: sign.name || v.signName, title: sign.title || v.signTitle || 'Authorised Signatory' },
    acceptance: String(run(template.acceptance, vv, ctx, '') || ''),
    enclosures: lines(run(template.enclosures, vv, ctx, [])),
    cc: lines(run(template.cc, vv, ctx, [])),
    parties: (run(template.parties, vv, ctx, []) || []).filter((p) => p && p.name),
    witnesses: !!template.witnesses,
    memo: layout === 'memo' ? { to: String(run(template.memoTo, vv, ctx, '') || lines(run(template.to, vv, ctx, [])).join(', ')), from: String(run(template.from || template.memoFrom, vv, ctx, '') || v.signName || ctx.company.name) } : null,
  };
}

/** A text with `**bold**` → array of strings and { bold } parts. */
export function inline(text) {
  text = String(text).replace(/\*\*\*\*/g, '');
  const out = [];
  const re = /\*\*(.+?)\*\*/g;
  let last = 0;
  let m;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    out.push({ bold: m[1] });
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

/**
 * Body markup → blocks: { type: 'p', text } | { type: 'h', text } | { type: 'ol' | 'ul', items } | { type: 'table', rows }.
 * A blank line ends a paragraph; consecutive plain lines join into one paragraph with line breaks kept.
 */
export function parseBody(body) {
  const blocks = [];
  let para = null;
  const flush = () => {
    if (para) blocks.push({ type: 'p', text: para.join('\n') });
    para = null;
  };
  const last = () => blocks[blocks.length - 1];
  for (const raw of String(body || '').replace(/\r/g, '').split('\n')) {
    const line = raw.trimEnd();
    const t = line.trim();
    if (!t) {
      flush();
      continue;
    }
    let m;
    if ((m = /^#{2,3}\s+(.*)$/.exec(t))) {
      flush();
      blocks.push({ type: 'h', text: m[1] });
    } else if ((m = /^(\d+)[.)]\s+(.*)$/.exec(t))) {
      flush();
      if (last()?.type === 'ol') last().items.push(m[2]);
      else blocks.push({ type: 'ol', start: Number(m[1]), items: [m[2]] });
    } else if ((m = /^[-•*]\s+(.*)$/.exec(t))) {
      flush();
      if (last()?.type === 'ul') last().items.push(m[1]);
      else blocks.push({ type: 'ul', items: [m[1]] });
    } else if (t.startsWith('|') && t.endsWith('|')) {
      flush();
      const cells = t.slice(1, -1).split('|').map((x) => x.trim());
      if (cells.every((x) => /^:?-{2,}:?$/.test(x))) continue; // Markdown separator row
      if (last()?.type === 'table') last().rows.push(cells);
      else blocks.push({ type: 'table', rows: [cells] });
    } else if (para) {
      para.push(t);
    } else {
      para = [t];
    }
  }
  flush();
  return blocks;
}

/** Title saved with a document: "Offer Letter — Priya Nair". */
export const docTitle = (template, parts) => {
  const who = parts.to[0] || parts.parties[1]?.name || '';
  return who ? `${template.title} — ${who}` : template.title;
};
