import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CATEGORIES, TEMPLATES } from '../src/features/orderdocs/templates/index.js';
import { buildContext, defaultValues, fieldsOf, parseBody, renderParts } from '../src/features/orderdocs/render.js';
import { COUNTRIES, countryOf } from '../src/config/countries.js';
import { CURRENCY_PRESETS, DEFAULT_SETTINGS, STANDARD_TAX_RATE, countryDefaults } from '../src/config/defaults.js';

const sample = (f) =>
  ({ date: '2026-12-01', money: '45000', number: '12', email: 'hr@example.com', phone: '+91 98450 12345', select: f.options?.[0] || '', textarea: 'First line\nSecond line' })[f.type] ||
  `Sample ${f.label}`;

const settingsFor = (country) => ({ ...DEFAULT_SETTINGS, ...countryDefaults(country).settings, taxSystem: country.tax === 'GST' ? 'GST' : 'VAT' });

test('order documents: ids unique, categories known, fields sane', () => {
  const ids = new Set();
  const cats = new Set(CATEGORIES.map((c) => c.id));
  assert.ok(TEMPLATES.length >= 80, `only ${TEMPLATES.length} templates`);
  for (const t of TEMPLATES) {
    assert.ok(!ids.has(t.id), `duplicate id ${t.id}`);
    ids.add(t.id);
    assert.ok(cats.has(t.category), `${t.id}: unknown category ${t.category}`);
    assert.ok(['letter', 'certificate', 'memo', 'agreement', undefined].includes(t.layout), `${t.id}: layout ${t.layout}`);
    assert.ok(t.title && t.description, `${t.id}: title/description`);
    const keys = fieldsOf(t).map((f) => f.key);
    assert.equal(new Set(keys).size, keys.length, `${t.id}: duplicate field keys`);
  }
});

for (const code of ['IN', 'AE', 'GB', 'US']) {
  test(`order documents: every template renders cleanly (${code})`, () => {
    const country = COUNTRIES.find((c) => c.code === code);
    const company = { name: 'Acme Traders', address: '12 Market Road', city: 'Pune', country: country.name };
    const settings = settingsFor(country);
    const ctx = buildContext({ company, settings, letterDate: '2026-12-11', refNo: 'REF/2026/0001' });
    for (const t of TEMPLATES) {
      for (const mode of ['all', 'required', 'empty']) {
        const values = { ...defaultValues(t, ctx) };
        for (const f of fieldsOf(t)) {
          if (mode === 'all' || (mode === 'required' && f.required)) values[f.key] = sample(f);
          else if (mode === 'empty') values[f.key] = '';
        }
        const parts = renderParts(t, values, ctx);
        const text = JSON.stringify({ ...parts, memo: parts.memo || undefined });
        assert.ok(!/undefined|\bnull\b|NaN|\[object/.test(text), `${t.id} (${mode}): ${text.match(/.{40}(undefined|null|NaN|\[object).{20}/)?.[0]}`);
        if (mode !== 'empty') assert.ok(parts.body.trim().length > 10, `${t.id} (${mode}): body too short`);
        if (mode !== 'empty') assert.ok(parseBody(parts.body).length > 0);
      }
    }
  });
}

test('countries: currency presets, setup defaults', () => {
  for (const c of COUNTRIES) {
    assert.ok(CURRENCY_PRESETS.some((p) => p.code === c.currency), `${c.name}: no currency preset ${c.currency}`);
    const d = countryDefaults(c);
    assert.equal(d.currency, c.currency);
    assert.ok(d.settings.fiscalYearStartMonth >= 1 && d.settings.fiscalYearStartMonth <= 12);
  }
  assert.equal(countryOf({ country: '' }).code, 'IN');
  assert.equal(countryOf({ country: 'United Kingdom' }).taxId, 'VAT reg. no.');
  assert.equal(STANDARD_TAX_RATE.OMR, '5');
});

test('body markup: paragraphs, lists, tables, headings', () => {
  const b = parseBody('Hello\nworld\n\n1. One\n2. Two\n\n- a\n- b\n\n## 1. Term\n\n| A | B |\n|---|---|\n| x | 1 |');
  assert.deepEqual(b.map((x) => x.type), ['p', 'ol', 'ul', 'h', 'table']);
  assert.equal(b[0].text, 'Hello\nworld');
  assert.equal(b[4].rows.length, 2);
});
