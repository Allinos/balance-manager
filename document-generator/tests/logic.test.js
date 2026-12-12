import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chooseAd, compareVersions, HOUSE_ADS } from '../src/features/ads/adService.js';
import { isCheckDue } from '../src/services/remoteConfig.js';
import { formatActivationCode, isValidActivationCode } from '../src/services/licenseService.js';
import { isValidGstin, stateCode, stateFromGstin } from '../src/config/states.js';
import { hsnSummary } from '../src/utils/hsn.js';
import { toFixed } from '../src/utils/decimal.js';
import { DOCUMENT_TYPES, EXTRA_FIELDS, statusesFor, normaliseTemplate } from '../src/config/documentTypes.js';
import { unitOptions } from '../src/config/units.js';

const DAY = 86400000;
const FIRST_AD = HOUSE_ADS[0];
const T0 = Date.parse('2026-01-01T10:00:00Z');
const ctx = (over = {}) => ({ t: T0, licensed: false, platform: 'windows', appVersion: '1.1.0', online: true, random: () => 0, ...over });

test('activation code format AB12-CD34-EF56', () => {
  assert.equal(formatActivationCode('ab12cd34ef56'), 'AB12-CD34-EF56');
  assert.equal(formatActivationCode(' ab-12 cd'), 'AB12-CD');
  assert.equal(formatActivationCode('AB12CD34EF56GH'), 'AB12-CD34-EF56');
  assert.ok(isValidActivationCode('AB12-CD34-EF56'));
  assert.ok(!isValidActivationCode('AB12-CD34-EF5'));
  assert.ok(!isValidActivationCode('ab12-cd34-ef56'));
});

test('GST state codes and GSTIN', () => {
  assert.equal(stateCode('Maharashtra'), '27');
  assert.equal(stateCode('karnataka'), '29');
  assert.equal(stateFromGstin('27AAPFU0939F1ZV'), 'Maharashtra');
  assert.ok(isValidGstin('27AAPFU0939F1ZV'));
  assert.ok(!isValidGstin('27AAPFU0939F1Z'));
  assert.ok(!isValidGstin('XXAAPFU0939F1ZV'));
});

test('config check scheduling: monthly, offline catch-up, back-off after failure', () => {
  assert.ok(isCheckDue({}, T0), 'first check is due');
  const ok = { lastConfigFetchAt: T0, nextConfigCheckAt: T0 + 30 * DAY };
  assert.ok(!isCheckDue(ok, T0 + 29 * DAY));
  assert.ok(isCheckDue(ok, T0 + 30 * DAY));
  // Offline for 10 days after the due date → due as soon as the app checks again.
  assert.ok(isCheckDue(ok, T0 + 40 * DAY));
  // A failed attempt waits 6 hours before retrying.
  const failed = { ...ok, lastConfigAttemptAt: T0 + 40 * DAY };
  assert.ok(!isCheckDue(failed, T0 + 40 * DAY + 3600000));
  assert.ok(isCheckDue(failed, T0 + 40 * DAY + 7 * 3600000));
});

test('built-in ad every 15 days when no server config was ever received', () => {
  const state = { firstOpenAt: T0 };
  assert.equal(chooseAd(state, ctx({ t: T0 + 14 * DAY })), null);
  assert.equal(chooseAd(state, ctx({ t: T0 + 15 * DAY })), FIRST_AD);
  assert.equal(chooseAd({ ...state, defaultAdLastShownAt: T0 + 15 * DAY }, ctx({ t: T0 + 20 * DAY })), null);
  assert.equal(chooseAd({ ...state, defaultAdLastShownAt: T0 + 15 * DAY }, ctx({ t: T0 + 30 * DAY })), FIRST_AD);
  assert.equal(chooseAd(state, ctx({ t: T0 + 40 * DAY, licensed: true })), HOUSE_ADS[0], 'licensed users see the same built-in ads');
});

test('built-in ads take turns: billing software, POS, website, custom software — with or without a license', () => {
  const at = (n, licensed) => chooseAd({ firstOpenAt: T0, defaultAdIndex: n }, ctx({ t: T0 + 15 * DAY, licensed }));
  for (const licensed of [false, true]) {
    assert.deepEqual([0, 1, 2, 3, 4].map((n) => at(n, licensed).version), ['billing-1', 'pos-1', 'web-1', 'software-1', 'billing-1']);
  }
  assert.ok(HOUSE_ADS.every((a) => a.builtIn && a.id === 0 && a.image && !a.action), 'every built-in ad has a picture and opens its link');
  assert.ok(HOUSE_ADS.every((a) => /^https:\/\/reynrel\.in\/[^$\s]*utm_source=docgen-desktop/.test(a.linkUrl)), 'links are complete reynrel.in addresses');
  const cachedConfig = { adPolicy: {}, defaultAdEnabled: true, ads: [] };
  assert.equal(chooseAd({ firstOpenAt: T0, cachedConfig }, ctx({ t: T0 + 15 * DAY, licensed: true, online: false })), HOUSE_ADS[0], 'offline with a cached config');
  assert.equal(chooseAd({ firstOpenAt: T0, cachedConfig: { ...cachedConfig, defaultAdEnabled: false } }, ctx({ t: T0 + 15 * DAY, licensed: true })), null, 'server can switch them off');
});

test('remote ads: ad-free start, 15 days between ads, targeting, priority, frequency', () => {
  const ads = [
    { id: 1, title: 'Low', priority: 0, frequencyDays: 20, maxPerMonth: 4, target: { licenseStatus: 'all', platforms: [] } },
    { id: 2, title: 'High', priority: 5, frequencyDays: 60, maxPerMonth: 1, target: { licenseStatus: 'trial', platforms: ['windows'] } },
    { id: 3, title: 'Expired', priority: 9, endAt: '2025-12-01T00:00:00Z', target: {} },
    { id: 4, title: 'Mac only', priority: 9, target: { platforms: ['macos'] } },
    { id: 5, title: 'New app only', priority: 9, target: { minVersion: '2.0.0' } },
  ];
  // The server asks for 3 days / 7 days; the app never goes below 15.
  const cachedConfig = { adPolicy: { firstOpenDelayDays: 3, minDaysBetweenAds: 7, maxPerMonth: 4 }, defaultAdEnabled: true, ads };
  const base = { firstOpenAt: T0, cachedConfig };
  assert.equal(chooseAd(base, ctx({ t: T0 + 5 * DAY })), null, 'no ads in the first 15 days');
  assert.equal(chooseAd(base, ctx({ t: T0 + 14 * DAY })), null);
  assert.equal(chooseAd(base, ctx({ t: T0 + 15 * DAY })).id, 2, 'highest priority matching ad');
  assert.equal(chooseAd(base, ctx({ t: T0 + 15 * DAY, licensed: true })).id, 1, 'trial-only ad skipped for licensed');
  assert.equal(chooseAd(base, ctx({ t: T0 + 15 * DAY, platform: 'linux' })).id, 1);
  assert.equal(chooseAd(base, ctx({ t: T0 + 40 * DAY, licensed: true, licenseStartedAt: T0 + 30 * DAY })), null, '15 ad-free days after the license is activated');
  assert.equal(chooseAd(base, ctx({ t: T0 + 45 * DAY, licensed: true, licenseStartedAt: T0 + 30 * DAY })).id, 1);
  const shown = { ...base, lastAdShownAt: T0 + 15 * DAY, adShown: { 2: { lastShownAt: T0 + 15 * DAY, month: '2026-01', count: 1 } } };
  assert.equal(chooseAd(shown, ctx({ t: T0 + 22 * DAY })), null, 'at least 15 days between ads, even if the server allows 7');
  assert.equal(chooseAd(shown, ctx({ t: T0 + 30 * DAY })).id, 1, 'ad 2 waits for its own frequency');
  assert.equal(chooseAd({ ...base, monthlyAdMonth: '2026-01', monthlyAdCount: 2 }, ctx({ t: T0 + 16 * DAY })), null, 'never more than 2 a month, even if the server allows 4');
  assert.equal(chooseAd({ ...shown, lastAdShownAt: T0 + 40 * DAY }, ctx({ t: T0 + 30 * DAY })), null, 'clock set back: no ad');
  // Offline with a cached config: remote ads are skipped; a built-in ad may still appear.
  assert.equal(chooseAd(base, ctx({ t: T0 + 20 * DAY, online: false })), FIRST_AD);
  assert.equal(chooseAd({ ...base, cachedConfig: { ...cachedConfig, defaultAdEnabled: false } }, ctx({ t: T0 + 20 * DAY, online: false })), null);
  assert.equal(compareVersions('1.10.0', '1.9.9'), 1);
  assert.equal(compareVersions('1.0', '1.0.0'), 0);
});

test('missed ads never pile up: after months closed or offline, exactly one ad, then 15 days of quiet', () => {
  const cachedConfig = { adPolicy: {}, defaultAdEnabled: true, ads: [{ id: 7, title: 'Offer', priority: 1, target: {} }] };
  const state = { firstOpenAt: T0, lastAdShownAt: T0 + 20 * DAY, cachedConfig };
  const later = T0 + 110 * DAY; // ~3 months later; 6 ads would have been "due"
  const ad = chooseAd(state, ctx({ t: later }));
  assert.equal(typeof ad, 'object');
  assert.ok(!Array.isArray(ad) && ad.id === 7, 'one ad, the one that applies now');
  const after = { ...state, lastAdShownAt: later, monthlyAdMonth: '2026-04', monthlyAdCount: 1 };
  for (const d of [0, 1, 7, 14]) assert.equal(chooseAd(after, ctx({ t: later + d * DAY })), null, `nothing more ${d} days later`);
  assert.equal(chooseAd({ firstOpenAt: T0, defaultAdLastShownAt: T0 + 15 * DAY }, ctx({ t: T0 + 200 * DAY })).version, FIRST_AD.version, 'offline: one built-in ad, not a backlog');
});

test('HSN/SAC summary groups by code and rate', () => {
  const rows = hsnSummary([
    { hsn_sac: '9401', tax_rate: '18', taxable_amount: '9000.00', cgst_amount: '810.00', sgst_amount: '810.00', igst_amount: '0', tax_amount: '1620.00' },
    { hsn_sac: '9401', tax_rate: '18', taxable_amount: '1000.00', cgst_amount: '90.00', sgst_amount: '90.00', igst_amount: '0', tax_amount: '180.00' },
    { hsn_sac: '995419', tax_rate: '18', taxable_amount: '1500.00', cgst_amount: '135.00', sgst_amount: '135.00', igst_amount: '0', tax_amount: '270.00' },
    { hsn_sac: '9401', tax_rate: '12', taxable_amount: '100.00', cgst_amount: '6.00', sgst_amount: '6.00', igst_amount: '0', tax_amount: '12.00' },
  ]);
  assert.equal(rows.length, 3);
  const chairs = rows.find((r) => r.hsn === '9401' && r.rate === '18');
  assert.equal(toFixed(chairs.taxable), '10000.00');
  assert.equal(toFixed(chairs.cgst), '900.00');
  assert.equal(toFixed(chairs.tax), '1800.00');
});

test('document type registry is consistent', () => {
  for (const t of DOCUMENT_TYPES) {
    assert.ok(t.statuses.includes('DRAFT'), `${t.id} has DRAFT`);
    assert.ok(t.statuses.includes('CANCELLED'), `${t.id} can be cancelled (never deleted)`);
    for (const k of t.optional) assert.ok(EXTRA_FIELDS[k], `${t.id}: unknown optional field ${k}`);
    for (const c of t.conversions) assert.ok(DOCUMENT_TYPES.some((x) => x.id === c), `${t.id}: unknown conversion ${c}`);
    assert.ok(t.prefix.length <= 5);
  }
  assert.deepEqual(statusesFor('TAX_INVOICE', 'VOID').slice(-1), ['VOID'], 'legacy status kept selectable');
  assert.equal(normaliseTemplate('tally'), 'tally-std');
  assert.equal(normaliseTemplate('zoho'), 'modern');
  assert.equal(normaliseTemplate('nonsense'), 'tally-pro');
});

test('unit options put custom units first', () => {
  const groups = unitOptions(['Nos', 'Crate']);
  assert.equal(groups[0].group, 'Your units');
  assert.deepEqual(groups[0].options, ['Crate']);
  assert.ok(groups.some((g) => g.options.includes('Hour')));
});

test('copy labels follow GST Rule 48', async () => {
  const { copyLabel, clampCopies } = await import('../src/renderer/copies.js');
  const inv = { id: 'TAX_INVOICE', group: 'sales' };
  const svc = { id: 'SERVICE_INVOICE', group: 'service' };
  assert.deepEqual([0, 1, 2, 3].map((i) => copyLabel(inv, i, 4)), ['ORIGINAL FOR RECIPIENT', 'DUPLICATE FOR TRANSPORTER', 'TRIPLICATE FOR SUPPLIER', 'EXTRA COPY']);
  assert.equal(copyLabel(svc, 1, 2), 'DUPLICATE FOR SUPPLIER');
  assert.equal(copyLabel({ id: 'QUOTATION' }, 0, 1), '', 'single copy of a non-GST document has no label');
  assert.equal(copyLabel({ id: 'QUOTATION' }, 1, 2), 'DUPLICATE');
  assert.equal(clampCopies('9'), 4);
  assert.equal(clampCopies(undefined), 1);
});

test('GST rate options and units by kind', async () => {
  const { taxRateOptions, isValidRate, rateValue } = await import('../src/config/taxRates.js');
  const opts = taxRateOptions({ taxSystem: 'GST', taxRates: ['18', '7.5'] }, '18.00');
  assert.deepEqual(opts.map((o) => o.value), ['0', '0.25', '3', '5', '7.5', '12', '18', '28', '40']);
  assert.equal(rateValue('18.00'), '18');
  assert.ok(isValidRate('0.25') && !isValidRate('abc') && !isValidRate('101'));
  const svc = unitOptions([], 'service');
  assert.equal(svc[0].group, 'Service units');
  assert.equal(unitOptions([], 'product')[0].group, 'Product units');
});

test('templates are named without "Tally"; stored ids are unchanged', async () => {
  const { TEMPLATES } = await import('../src/config/documentTypes.js');
  const { FEATURED_TEMPLATES, MORE_TEMPLATES, TEMPLATE_MAP, normaliseTemplate } = await import('../src/config/documentTypes.js');
  // The four existing templates stay the featured ones, with the same ids.
  assert.deepEqual(FEATURED_TEMPLATES.map((t) => [t.id, t.label]), [['tally-pro', 'Professional'], ['tally-std', 'Standard'], ['modern', 'Modern'], ['simple', 'Simple']]);
  // Six more: GST, B2B, retail and standard invoices.
  assert.deepEqual(MORE_TEMPLATES.map((t) => t.id), ['gst-classic', 'b2b', 'retail', 'bold', 'elegant', 'compact']);
  assert.deepEqual([...new Set(TEMPLATES.map((t) => t.kind))].sort(), ['B2B', 'GST', 'Retail', 'Standard']);
  assert.equal(TEMPLATE_MAP['gst-classic'].base, 'tally-std');
  assert.equal(normaliseTemplate('retail'), 'retail');
  assert.equal(normaliseTemplate('zoho'), 'modern');
  assert.ok(TEMPLATES.every((t) => !/tally/i.test(t.label + t.description)));
});

test('setup tax choice: GST, VAT, sales tax, own name, no tax', async () => {
  const { taxSettingsFor, defaultTaxChoice, DEFAULT_SETTINGS } = await import('../src/config/defaults.js');
  const { taxLabelFor, defaultTaxMode } = await import('../src/services/documentService.js');
  assert.equal(defaultTaxChoice('INR'), 'GST');
  assert.equal(defaultTaxChoice('AED'), 'VAT');
  const gst = taxSettingsFor('GST');
  assert.deepEqual([gst.taxSystem, gst.showHsn, gst.documentStyle, gst.taxRates], ['GST', true, 'tally-pro', ['0', '5', '18', '40']]);
  // A country's own rate list (UK: 0 / 5 / 20 %), sorted, with the standard rate typed in setup.
  assert.deepEqual(taxSettingsFor('VAT', { rate: '20', rates: ['0', '5', '20'] }).taxRates, ['0', '5', '20']);
  assert.deepEqual(taxSettingsFor('OTHER', { name: 'MwSt.', rate: '19', rates: ['7'] }).taxRates, ['0', '7', '19']);
  const vat = taxSettingsFor('VAT', { rate: '5' });
  assert.deepEqual([vat.taxSystem, vat.taxLabel, vat.taxRates, vat.defaultTaxRate, vat.showHsn, vat.documentStyle], ['VAT', 'VAT', ['0', '5'], '5', false, 'modern']);
  assert.equal(taxLabelFor({ ...DEFAULT_SETTINGS, ...vat }), 'VAT');
  assert.equal(defaultTaxMode({ ...DEFAULT_SETTINGS, ...vat }), 'SIMPLE');
  assert.equal(taxLabelFor({ ...DEFAULT_SETTINGS, ...taxSettingsFor('SALES_TAX', { rate: '' }) }), 'Sales Tax');
  assert.deepEqual(taxSettingsFor('SALES_TAX', { rate: 'abc' }).taxRates, ['0']);
  assert.equal(taxLabelFor({ ...DEFAULT_SETTINGS, ...taxSettingsFor('OTHER', { name: ' TVA ', rate: '20' }) }), 'TVA');
  const none = taxSettingsFor('NONE');
  assert.equal(defaultTaxMode({ ...DEFAULT_SETTINGS, ...none }), 'NONE');
});

test('A4 paging: short bills fill one page, long bills split with the tail kept on the last page', async () => {
  const { planPages, PAGE_HEIGHT, FOOTER_RESERVE } = await import('../src/renderer/paging.js');
  const m = { headH: 300, theadH: 30, tailH: 350, topCont: 40, bottomCont: 25 };
  // One item: one page, stretched by a filler to the full A4 height.
  const one = planPages({ ...m, rows: [20] });
  assert.equal(one.length, 1);
  assert.ok(Math.abs(300 + 30 + 20 + one[0].fill + 350 - PAGE_HEIGHT) < 0.01);
  // 50 rows of 22 px: several pages, every row placed once and in order, none overfull.
  const rows = Array(50).fill(22);
  const pages = planPages({ ...m, rows });
  assert.ok(pages.length >= 2);
  assert.equal(pages[0].from, 0);
  assert.equal(pages.at(-1).to, 50);
  pages.forEach((p, i) => {
    if (i) assert.equal(p.from, pages[i - 1].to);
    assert.equal(p.first, i === 0);
    assert.equal(p.last, i === pages.length - 1);
    assert.ok(!p.overflow);
    const used = (p.first ? m.headH : m.topCont) + m.theadH + 22 * (p.to - p.from) + (p.last ? m.tailH : m.bottomCont);
    assert.ok(Math.abs(used + p.fill - (PAGE_HEIGHT - FOOTER_RESERVE)) < 0.01, 'each page is filled to the foot');
  });
  // The last page never holds the totals alone.
  assert.ok(pages.at(-1).to - pages.at(-1).from >= 1);
  // Rows that all fit but not with the tail: some rows move with the tail.
  const tight = planPages({ ...m, rows: Array(18).fill(22) });
  assert.ok(tight.length === 2 && tight[1].to - tight[1].from >= 1 && tight[1].to - tight[1].from <= 3);
});

test('payment receipt against an invoice: party, amounts, balance, paper size', async () => {
  const { receiptFromInvoice, detachInvoice, balanceAfter } = await import('../src/services/receiptService.js');
  const { resolveDocSettings, withDocumentOptions, DEFAULT_SETTINGS: defaults, docSettingFieldsFor } = await import('../src/config/defaults.js');
  const { getType } = await import('../src/config/documentTypes.js');
  const receipt = { document_type: 'PAYMENT_RECEIPT', party_name: '', parent_document_id: null, meta: { amount_received: '', payment_mode: 'UPI' } };
  const invoice = {
    id: 7, document_number: 'INV-00007', issue_date: '2026-10-01', grand_total: '11800.00', currency: 'INR', currency_symbol: '₹', currency_decimals: 2,
    party_name: 'Asha Traders', party_gstin: '27AAPFU0939F1ZV', party_state: 'Maharashtra',
  };
  const r = receiptFromInvoice(receipt, invoice, '5000');
  assert.equal(r.parent_document_id, 7);
  assert.equal(r.party_name, 'Asha Traders');
  assert.equal(r.party_gstin, '27AAPFU0939F1ZV');
  assert.equal(r.meta.against, 'INV-00007');
  assert.equal(r.meta.against_total, '11800.00');
  assert.equal(r.meta.received_before, '5000.00');
  assert.equal(r.meta.amount_received, '6800.00', 'the balance due is suggested');
  assert.equal(r.meta.payment_mode, 'UPI', 'other receipt details are kept');
  assert.equal(balanceAfter(r.meta, '6800'), '0.00');
  assert.equal(balanceAfter(r.meta, '3000'), '3800.00');
  assert.equal(balanceAfter(r.meta, '9000'), '0.00', 'never below zero');
  const d = detachInvoice(r);
  assert.equal(d.parent_document_id, null);
  assert.equal(d.meta.against_total, undefined);
  // Paper: A4 by default, A5 per document type (Settings → Document Types) or per document — for every type.
  const s = { ...defaults };
  assert.equal(resolveDocSettings('PAYMENT_RECEIPT', s, {}).paperSize, 'A4');
  assert.equal(resolveDocSettings('PAYMENT_RECEIPT', s, { PAYMENT_RECEIPT: { paperSize: 'A5' } }).paperSize, 'A5');
  assert.equal(resolveDocSettings('TAX_INVOICE', s, {}).paperSize, 'A4');
  assert.equal(resolveDocSettings('TAX_INVOICE', s, { TAX_INVOICE: { paperSize: 'A5' } }).paperSize, 'A5');
  assert.equal(resolveDocSettings('TAX_INVOICE', s, { TAX_INVOICE: { paperSize: 'Letter' } }).paperSize, 'A4', 'unknown sizes fall back to A4');
  assert.equal(withDocumentOptions(resolveDocSettings('PAYMENT_RECEIPT', s, {}), { document_type: 'PAYMENT_RECEIPT', meta: { paperSize: 'A5' } }).paperSize, 'A5');
  assert.equal(withDocumentOptions(resolveDocSettings('QUOTATION', s, { QUOTATION: { paperSize: 'A5' } }), { document_type: 'QUOTATION', meta: { paperSize: 'A4' } }).paperSize, 'A4');
  assert.ok(docSettingFieldsFor(getType('PAYMENT_RECEIPT')).some((f) => f.key === 'paperSize'));
  assert.ok(docSettingFieldsFor(getType('TAX_INVOICE')).some((f) => f.key === 'paperSize'));
});

test('default terms and declarations: one set per document type, editable per type and per document', async () => {
  const { DEFAULT_SETTINGS, resolveDocSettings, withDocumentOptions } = await import('../src/config/defaults.js');
  const { newDocument, modelFromSource } = await import('../src/services/documentService.js');
  const settings = { ...DEFAULT_SETTINGS };
  for (const t of DOCUMENT_TYPES) {
    const ds = resolveDocSettings(t.id, settings, {});
    assert.equal(typeof ds.terms, 'string', t.id);
    assert.equal(typeof ds.declaration, 'string', t.id);
  }
  // Invoices start with the payment terms from Settings → Documents.
  assert.match(resolveDocSettings('TAX_INVOICE', { ...settings, defaultPaymentTerms: 'Pay in 7 days.' }, {}).terms, /^1\. Pay in 7 days\.\n2\. /);
  assert.match(resolveDocSettings('QUOTATION', settings, {}).terms, /valid until/);
  assert.equal(resolveDocSettings('TAX_INVOICE', settings, {}).declaration, settings.declaration);
  // A type's own text wins (Settings → Document Types).
  const docSettings = { QUOTATION: { terms: 'Our own terms', declaration: 'Our own declaration' } };
  const ctx = { settings, docSettings };
  const m = newDocument('QUOTATION', ctx);
  assert.equal(m.document.terms, 'Our own terms');
  assert.equal(m.document.meta.declaration, 'Our own declaration', 'a new document keeps the declaration it was created with');
  // A document's own declaration is printed instead of the type's.
  const ds = withDocumentOptions(resolveDocSettings('QUOTATION', settings, docSettings), { document_type: 'QUOTATION', meta: { declaration: 'Just this one' } });
  assert.equal(ds.declaration, 'Just this one');
  // A duplicate keeps the document's own text, paper size and charges.
  const source = { document: { ...m.document, id: 7, document_number: 'QTN-7', terms: 'Edited', meta: JSON.stringify({ ...m.document.meta, declaration: 'Edited too', paperSize: 'A5', charges: [{ label: 'Freight', amount: '200', tax_rate: '18' }] }) }, items: [], parent: null };
  const dup = modelFromSource(source, 'QUOTATION', 'duplicate', ctx);
  assert.equal(dup.document.terms, 'Edited');
  assert.equal(dup.document.meta.declaration, 'Edited too');
  assert.equal(dup.document.meta.paperSize, 'A5');
  assert.deepEqual(dup.document.meta.charges.map((c) => [c.label, c.amount]), [['Freight', '200']]);
  // Converting starts the new type with its own defaults.
  const inv = modelFromSource(source, 'TAX_INVOICE', 'convert', ctx);
  assert.match(inv.document.terms, /^1\. /);
  assert.equal(inv.document.meta.charges.length, 1, 'charges move to the converted document');
});

test('Customers & Vendors modules are off by default', async () => {
  const { DEFAULT_SETTINGS } = await import('../src/config/defaults.js');
  const { PARTY_MODULES, enabledModules } = await import('../src/config/partyModules.js');
  assert.equal(DEFAULT_SETTINGS.customersModule, false);
  assert.equal(DEFAULT_SETTINGS.vendorsModule, false);
  assert.deepEqual(enabledModules(DEFAULT_SETTINGS), []);
  assert.deepEqual(enabledModules({ ...DEFAULT_SETTINGS, vendorsModule: true }).map((m) => m.kind), ['vendor']);
  assert.equal(PARTY_MODULES.length, 2);
});

test('shipping address: Settings default, per-invoice switch, same-as-billing and a different consignee', async () => {
  const { DEFAULT_SETTINGS } = await import('../src/config/defaults.js');
  const { shipToOf, shippingOn, shippingMetaFor, offersShipping } = await import('../src/config/shipping.js');
  assert.equal(DEFAULT_SETTINGS.showShippingAddress, false, 'off by default');
  assert.deepEqual(shippingMetaFor('TAX_INVOICE', DEFAULT_SETTINGS), { showShipping: false });
  assert.deepEqual(shippingMetaFor('TAX_INVOICE', { showShippingAddress: true }), { showShipping: true });
  assert.deepEqual(shippingMetaFor('PAYMENT_RECEIPT', { showShippingAddress: true }), {}, 'not on receipts');
  const bill = {
    document_type: 'TAX_INVOICE', party_name: 'ABC Traders', party_company: '', party_address: 'MG Road, Pune', party_gstin: '27AAPFU0939F1ZV',
    party_state: 'Maharashtra', party_phone: '9800000000', shipping_address: '', meta: { showShipping: false },
  };
  assert.equal(offersShipping(bill), true);
  assert.equal(shipToOf(bill), null, 'off: only the billing address');
  const same = shipToOf({ ...bill, meta: { showShipping: true } });
  assert.equal(same.same, true);
  assert.equal(same.address, 'MG Road, Pune', 'on without a different address: the billing address is the shipping address');
  assert.equal(same.gstin, '27AAPFU0939F1ZV');
  const other = shipToOf({
    ...bill,
    shipping_address: 'Plot 4, MIDC, Nashik',
    meta: { showShipping: true, ship_name: 'ABC Site Office', ship_gstin: '27AAPFU0939F1ZV', ship_state: 'Maharashtra', ship_phone: '9811111111' },
  });
  assert.deepEqual(other, { same: false, name: 'ABC Site Office', company: '', address: 'Plot 4, MIDC, Nashik', gstin: '27AAPFU0939F1ZV', state: 'Maharashtra', phone: '9811111111' });
  assert.equal(shipToOf({ ...bill, shipping_address: 'Plot 4', meta: { showShipping: false, ship_name: 'X' } }), null, 'the switch wins over a saved address');
  // Documents from before the switch: a saved shipping address is still printed.
  const old = { ...bill, shipping_address: 'Old godown', meta: {} };
  assert.equal(shippingOn(old), true);
  assert.equal(shipToOf(old).name, 'ABC Traders');
  assert.equal(shippingOn({ ...bill, meta: {} }), false);
});

test('new and duplicated documents carry the shipping switch and consignee', async () => {
  const { DEFAULT_SETTINGS } = await import('../src/config/defaults.js');
  const { newDocument, modelFromSource, validate } = await import('../src/services/documentService.js');
  const settings = { ...DEFAULT_SETTINGS, showShippingAddress: true };
  const fresh = newDocument('TAX_INVOICE', { settings, docSettings: {} });
  assert.equal(fresh.document.meta.showShipping, true);
  assert.equal(newDocument('TAX_INVOICE', { settings: DEFAULT_SETTINGS, docSettings: {} }).document.meta.showShipping, false);
  const bundle = {
    document: { ...fresh.document, id: 7, document_number: 'INV-7', party_name: 'ABC', shipping_address: 'Site 2', meta: JSON.stringify({ showShipping: true, ship_name: 'Site office', ship_phone: '98' }) },
    items: [],
    parent: null,
  };
  const dup = modelFromSource(bundle, 'TAX_INVOICE', 'duplicate', { settings: DEFAULT_SETTINGS, docSettings: {} });
  assert.equal(dup.document.meta.showShipping, true);
  assert.equal(dup.document.meta.ship_name, 'Site office');
  assert.equal(dup.document.shipping_address, 'Site 2');
  if (validate) {
    const bad = { document: { ...dup.document, party_name: 'ABC', meta: { ...dup.document.meta, ship_gstin: 'BAD' } }, items: [{ name: 'x', unit_price: '1', description: '', quantity: '1' }] };
    assert.match(validate(bad) || '', /shipping address GST/);
  }
});

test('Proof of Delivery: a stock document without prices, made from an invoice or challan with its references', async () => {
  const { DEFAULT_SETTINGS } = await import('../src/config/defaults.js');
  const { getType, EXTRA_FIELDS: F } = await import('../src/config/documentTypes.js');
  const { newDocument, modelFromSource } = await import('../src/services/documentService.js');
  const { resolveDocSettings } = await import('../src/config/defaults.js');
  const { defaultTermsFor, defaultDeclarationFor } = await import('../src/config/documentTerms.js');
  const pod = getType('PROOF_OF_DELIVERY');
  assert.equal(pod.prefix, 'POD');
  assert.equal(pod.title, 'PROOF OF DELIVERY');
  assert.ok(['receivedBy', 'deliveredAt', 'deliveryCondition', 'invoiceRef'].every((k) => pod.optional.includes(k) && F[k]));
  assert.ok(getType('TAX_INVOICE').conversions.includes('PROOF_OF_DELIVERY') && getType('DELIVERY_CHALLAN').conversions.includes('PROOF_OF_DELIVERY'));
  const ds = resolveDocSettings('PROOF_OF_DELIVERY', DEFAULT_SETTINGS, {});
  assert.equal(ds.showPrices, false);
  assert.match(defaultTermsFor('PROOF_OF_DELIVERY', DEFAULT_SETTINGS), /before signing/);
  assert.match(defaultDeclarationFor('PROOF_OF_DELIVERY', DEFAULT_SETTINGS), /good condition, except as noted/);
  const ctx = { settings: DEFAULT_SETTINGS, docSettings: {} };
  const inv = newDocument('TAX_INVOICE', ctx).document;
  const bundle = { document: { ...inv, id: 3, document_number: 'INV-00003', party_name: 'ABC', meta: JSON.stringify({ vehicleNo: 'MH12AB1234' }) }, items: [], parent: null };
  const made = modelFromSource(bundle, 'PROOF_OF_DELIVERY', 'convert', ctx).document;
  assert.equal(made.meta.invoiceRef, 'INV-00003');
  assert.equal(made.meta.vehicleNo, 'MH12AB1234');
  assert.equal(made.party_name, 'ABC');
  const dc = { document: { ...newDocument('DELIVERY_CHALLAN', ctx).document, id: 4, document_number: 'DC-00004', meta: '{}' }, items: [], parent: null };
  assert.equal(modelFromSource(dc, 'PROOF_OF_DELIVERY', 'convert', ctx).document.meta.deliveryNote, 'DC-00004');
});

test('due date: "Due in" terms, and the due date follows the document date', async () => {
  const { DUE_TERMS, dueTermOf, issueDatePatch } = await import('../src/utils/dates.js');
  assert.deepEqual(DUE_TERMS, [0, 7, 15, 30, 45, 60, 90]);
  assert.equal(dueTermOf('2026-10-01', '2026-10-16'), 15);
  assert.equal(dueTermOf('2026-10-01', ''), null);
  // Moving the invoice date keeps "due in 15 days" (across a month end too).
  assert.deepEqual(issueDatePatch({ issue_date: '2026-10-01', due_date: '2026-10-16' }, '2026-10-20'), { issue_date: '2026-10-20', due_date: '2026-11-04' });
  // No due date: only the document date changes.
  assert.deepEqual(issueDatePatch({ issue_date: '2026-10-01', due_date: '' }, '2026-10-20'), { issue_date: '2026-10-20' });
});

test('download: periods, file names, and a license is required', async () => {
  const { periodRange, periodReady, periodName, financialYear, exportDocuments, LICENSE_NEEDED } = await import('../src/services/exportService.js');
  assert.deepEqual(periodRange('pickMonth', { month: '2026-02' }), { from: '2026-02-01', to: '2026-02-28' });
  assert.equal(periodName(periodRange('pickMonth', { month: '2026-02' })), '2026-02');
  assert.deepEqual(financialYear(4, 0, new Date(2026, 1, 10)), { from: '2025-04-01', to: '2026-03-31' });
  assert.equal(periodName({ from: '2025-04-01', to: '2026-03-31' }), '2025-04-01-to-2026-03-31');
  assert.equal(periodName({ from: '', to: '' }), 'All');
  assert.ok(periodReady('all', { from: '', to: '' }) && !periodReady('custom', { from: '2026-05-02', to: '2026-05-01' }));
  await assert.rejects(exportDocuments({ format: 'csv', typeId: '', range: { from: '', to: '' }, licensed: false }), new RegExp(LICENSE_NEEDED.slice(0, 30)));
});

test('ledger: payments on bills, linked and oldest-first payments, credit notes, vendor bills, running balance', async () => {
  const { buildLedger, positionOf, ledgerTotals, balancesFromSums, allocate, balanceLabel } = await import('../src/services/ledgerService.js');
  const doc = (id, type, total, extra = {}) => ({ id, document_type: type, document_number: `${type.slice(0, 3)}-${id}`, status: 'ISSUED', issue_date: `2026-10-${String(id).padStart(2, '0')}`, grand_total: total, parent_document_id: null, ...extra });
  const paidMeta = (paid, payments) => JSON.stringify({ payment: 'partial', paid, payments });
  const customer = buildLedger([
    doc(1, 'TAX_INVOICE', '1180.00'),
    doc(2, 'TAX_INVOICE', '500.00'),
    doc(3, 'PAYMENT_RECEIPT', '1180.00', { parent_document_id: 1, meta: '{"payment_mode":"UPI"}' }), // linked: settles INV 1
    doc(4, 'TAX_INVOICE', '1000.00', { meta: paidMeta('700.00', [{ amount: '500.00', mode: 'UPI' }, { amount: '200.00', mode: 'Cash' }]) }), // partly paid on the bill
    doc(5, 'CREDIT_NOTE', '50.00'),
    doc(6, 'TAX_INVOICE', '999.00', { status: 'CANCELLED' }), // left out
    doc(7, 'PAYMENT_RECEIPT', '600.00'), // Payment received: oldest bills first (INV 2 500, then 100 of INV 4)
  ]);
  // Each payment taken on the bill is a ledger line (on the bill date when none was entered).
  assert.deepEqual(customer.rows.map((r) => r.balance), ['1180.00', '1680.00', '500.00', '1500.00', '1000.00', '800.00', '750.00', '150.00']);
  const onBill = customer.rows.find((r) => r.key === '4-paid-0');
  assert.deepEqual([onBill.label, onBill.got, onBill.mode, onBill.against, onBill.date], ['Payment received', '500.00', 'UPI', 'TAX-4', '2026-10-04']);
  // A payment made later is placed on its own date, after the documents in between.
  const dated = buildLedger([
    doc(1, 'TAX_INVOICE', '1000', { meta: JSON.stringify({ payment: 'partial', paid: '300.00', payments: [{ amount: '300.00', mode: 'UPI', date: '2026-10-05' }] }) }),
    doc(2, 'TAX_INVOICE', '200'),
  ]);
  assert.deepEqual(dated.rows.map((r) => [r.label, r.date, r.balance]), [
    ['Invoice', '2026-10-01', '1000.00'],
    ['Invoice', '2026-10-02', '1200.00'],
    ['Payment received', '2026-10-05', '900.00'],
  ]);
  assert.equal(customer.rows.find((r) => r.id === 3).mode, 'UPI');
  assert.equal(customer.balance, '150.00');
  assert.deepEqual(customer.bills.map((b) => [b.number, b.paid, b.due, b.state]), [
    ['TAX-1', '1180.00', '0.00', 'paid'],
    ['TAX-2', '500.00', '0.00', 'paid'],
    ['TAX-4', '800.00', '200.00', 'partial'],
  ]);
  assert.deepEqual(customer.open.map((b) => b.number), ['TAX-4']);
  assert.equal(balanceLabel('150.00'), "I'll get");

  // "Payment received" of 500 against bills of 300 and 200 clears both.
  const two = buildLedger([doc(1, 'TAX_INVOICE', '300'), doc(2, 'SERVICE_INVOICE', '200')]);
  const plan = allocate(two, 'customer', '500');
  assert.deepEqual(plan.settles.map((x) => [x.number, x.amount, x.clears]), [['TAX-1', '300.00', true], ['SER-2', '200.00', true]]);
  assert.deepEqual([plan.left, plan.balanceAfter], ['0.00', '0.00']);
  const after = buildLedger([doc(1, 'TAX_INVOICE', '300'), doc(2, 'SERVICE_INVOICE', '200'), doc(3, 'PAYMENT_RECEIPT', '500')]);
  assert.deepEqual([after.open.length, after.balance], [0, '0.00']);
  // Paid more than owed: shows as I'll give.
  assert.deepEqual(allocate(two, 'customer', '650').left, '150.00');
  assert.equal(buildLedger([doc(1, 'PAYMENT_RECEIPT', '5000')]).payable, '5000.00');

  // Vendor: a bill paid in part on the bill and in part by Payment made; payables, not receivables.
  const vendor = buildLedger([
    doc(1, 'PURCHASE_INVOICE', '2500', { meta: paidMeta('500.00', [{ amount: '500.00', mode: 'Cash' }]) }),
    doc(2, 'PAYMENT_VOUCHER', '1000'),
  ]);
  assert.deepEqual([vendor.balance, vendor.payable, vendor.receivable, vendor.open[0].due], ['-1000.00', '1000.00', '0.00', '1000.00']);
  assert.equal(vendor.rows.find((r) => r.key === '1-paid-0').gave, '500.00');
  assert.deepEqual(allocate(vendor, 'vendor', '1000').balanceAfter, '0.00');

  assert.deepEqual(positionOf('-700'), { receivable: '0.00', payable: '700.00' });
  const totals = ledgerTotals([{ ...positionOf('150') }, { ...positionOf('-1500') }, { ...positionOf('-5000') }]);
  assert.deepEqual(totals, { receivable: '150.00', payable: '6500.00' });
  // Backend sums (exact text) → balances; what was paid on the bills is taken off.
  const b = balancesFromSums([
    { party_id: 1, document_type: 'TAX_INVOICE', total: '1000.300', paid: '100.000' },
    { party_id: 1, document_type: 'PAYMENT_RECEIPT', total: '400.050' },
    { party_id: 1, document_type: 'QUOTATION', total: '9' },
    { party_id: 2, document_type: 'PURCHASE_INVOICE', total: '2500.000', paid: '500.000' },
  ]);
  assert.equal(b.get(1), 500250000n);
  assert.equal(b.get(2), -2000000000n);
});

test('bill payment: paid in full by default, partial payments, credit, status moves forward', async () => {
  const { paymentKind, paymentSummary, paymentMeta, paymentError, paidStatus, takesPayment } = await import('../src/services/billPayment.js');
  const bill = (meta = {}, extra = {}) => ({ document_type: 'TAX_INVOICE', currency_decimals: 2, issue_date: '2026-10-30', meta, ...extra });
  assert.equal(paymentKind(bill()), 'full'); // new bill
  assert.equal(paymentKind(bill({}, { id: 5 })), 'credit'); // saved before the feature
  assert.ok(takesPayment(bill(), { ledgerModule: true }) && !takesPayment(bill(), { ledgerModule: false }));
  assert.ok(!takesPayment({ document_type: 'QUOTATION' }, { ledgerModule: true }));
  // Paid in full on the bill date, unless another payment date is chosen.
  assert.deepEqual(paymentMeta(bill({ payment_mode: 'UPI' }), '10030.00'), { payment: 'full', payments: [{ amount: '10030.00', mode: 'UPI', date: '2026-10-30' }], paid: '10030.00' });
  assert.equal(paymentMeta(bill({ payment_date: '2026-11-02' }), '10030.00').payments[0].date, '2026-11-02');
  const partial = bill({ payment: 'partial', payments: [{ amount: '5000', mode: 'UPI' }, { amount: '2000', mode: 'Cash', date: '2026-11-05' }, { amount: '', mode: 'Card' }] });
  assert.deepEqual(paymentSummary(partial, '10030.00'), { kind: 'partial', paid: '7000.00', due: '3030.00', over: false });
  assert.deepEqual(paymentMeta(partial, '10030.00').payments, [{ amount: '5000.00', mode: 'UPI', date: '2026-10-30' }, { amount: '2000.00', mode: 'Cash', date: '2026-11-05' }]);
  assert.match(paymentError(bill({ payment: 'partial', payments: [{ amount: '100', mode: 'UPI', date: '2026-10-01' }] }), '10030.00'), /before the bill date/);
  assert.match(paymentError(bill({ payment_date: '2026-10-29' }), '10030.00'), /before the bill date/);
  assert.match(paymentError(bill({ payment: 'partial', payments: [{ amount: '20000', mode: 'UPI' }] }), '10030.00'), /more than the bill total/);
  assert.deepEqual(paymentMeta(bill({ payment: 'credit' }), '500'), { payment: 'credit', payments: [], paid: '0.00' });
  assert.equal(paidStatus('ISSUED', '7000', '10030'), 'PARTIAL');
  assert.equal(paidStatus('PARTIAL', '10030', '10030'), 'PAID');
  assert.equal(paidStatus('DRAFT', '10030', '10030'), null); // drafts keep their status
  assert.equal(paidStatus('PAID', '0', '10030'), null); // never moved back
});

test('Issue on save: a new draft of a type that can be issued is saved as Issued, only when switched on', async () => {
  const { issuesOnSave } = await import('../src/services/documentService.js');
  const { DEFAULT_SETTINGS } = await import('../src/config/defaults.js');
  assert.equal(DEFAULT_SETTINGS.issueOnSave, false, 'off by default');
  const on = { issueOnSave: true };
  assert.equal(issuesOnSave({ document_type: 'TAX_INVOICE', status: 'DRAFT' }, on), true);
  assert.equal(issuesOnSave({ document_type: 'QUOTATION', status: 'DRAFT' }, on), true);
  assert.equal(issuesOnSave({ document_type: 'TAX_INVOICE', status: 'DRAFT' }, {}), false, 'switched off');
  assert.equal(issuesOnSave({ id: 7, document_type: 'TAX_INVOICE', status: 'DRAFT' }, on), false, 'an existing draft keeps its status');
  assert.equal(issuesOnSave({ document_type: 'TAX_INVOICE', status: 'PAID' }, on), false);
  assert.equal(issuesOnSave({ document_type: 'JOB_COMPLETION', status: 'DRAFT' }, on), false, 'a type without Issued');
});

test('thermal receipt: 58 / 80 mm lines, totals, paid / due, UPI; ESC/POS bytes', async () => {
  const { receiptLines, receiptText, escposBytes, lr, wrap, paperOf } = await import('../src/services/thermal.js');
  assert.equal(paperOf({}), 58);
  assert.equal(paperOf({ thermalPaper: '80' }), 80);
  assert.equal(lr('Total', '1,180.00', 32).length, 32);
  assert.equal(lr('A very long product name that does not fit', '99.00', 32).length, 32);
  assert.deepEqual(wrap('Basmati rice premium quality 5kg bag', 16), ['Basmati rice', 'premium quality', '5kg bag']);
  const bundle = {
    document: {
      document_type: 'TAX_INVOICE', document_number: 'INV-00012', issue_date: '2026-11-04', party_name: 'Kumar Hardware', party_phone: '98450 22222',
      currency_symbol: '₹', currency_decimals: 2, subtotal: '1000', discount: '0', tax: '180', cgst: '90', sgst: '90', igst: '0', round_off: '0', grand_total: '1180',
      meta: { paid: '500', payments: [{ amount: '500', mode: 'UPI' }] },
    },
    items: [{ name: 'PVC pipe 2 inch', quantity: '10', unit: 'Nos', unit_price: '100', total_amount: '1000' }],
  };
  const company = { name: 'Sri Lakshmi Stores', address: '12 MG Road, Pune', phone: '98220 12345', gstin: '27AAPFU0939F1ZV', upi_id: 'lakshmi@okaxis' };
  for (const paper of [58, 80]) {
    const width = paper === 58 ? 32 : 48;
    const lines = receiptLines(bundle, { company, settings: {}, paper });
    for (const l of lines) assert.ok(l.text.length <= (l.big ? Math.ceil(width / 2) + 8 : width), `${paper} mm: "${l.text}" fits`);
    const text = receiptText(lines, paper);
    for (const want of ['Sri Lakshmi', 'INV-00012', 'Kumar Hardware', 'PVC pipe 2 inch', '10 Nos x 100.00', 'CGST', 'SGST', 'TOTAL', '₹1,180.00', 'Paid (UPI)', 'Balance due', '680.00', 'Pay by UPI: lakshmi@okaxis']) {
      assert.ok(text.includes(want), `${paper} mm receipt has "${want}"`);
    }
  }
  const bytes = escposBytes(receiptLines(bundle, { company, settings: {}, paper: 58, symbol: 'Rs.' }));
  assert.deepEqual([...bytes.slice(0, 2)], [0x1b, 0x40], 'starts with ESC @');
  assert.deepEqual([...bytes.slice(-4)], [0x1d, 0x56, 0x42, 0x00], 'ends with a cut');
  assert.ok([...bytes].every((b) => b < 0x80), 'plain ASCII for any printer');
  assert.ok(new TextDecoder().decode(bytes).includes('Rs.1,180.00'));
});

test('ledger entries without a bill: Given / Received count in the balance; payments and goods back clear the oldest bills', async () => {
  const { buildLedger, balancesFromSums, ENTRY_REASONS } = await import('../src/services/ledgerService.js');
  const bill = (id, date, total) => ({ id, document_type: 'TAX_INVOICE', document_number: `INV-${id}`, status: 'ISSUED', issue_date: date, grand_total: total, meta: '{}' });
  const entry = (id, date, total, meta) => ({ id, document_type: 'LEDGER_ENTRY', document_number: `LE-${id}`, status: 'ISSUED', issue_date: date, grand_total: total, meta: JSON.stringify(meta) });
  const l = buildLedger([
    bill(1, '2026-11-01', '1000'),
    entry(2, '2026-11-02', '300', { side: 'gave', reason: 'Goods sold (no bill)', payment_mode: 'Cash' }),
    entry(3, '2026-11-03', '400', { side: 'got', reason: 'Goods returned', payment_mode: 'Cash', settles: 'PAYMENT_RECEIPT' }),
  ]);
  assert.equal(l.balance, '900.00', '1000 + 300 − 400');
  assert.deepEqual(l.rows.map((r) => [r.label, r.gave, r.got, r.entry]), [
    ['Invoice', '1000.00', '', false],
    ['Goods sold (no bill)', '300.00', '', true],
    ['Goods returned', '', '400.00', true],
  ]);
  assert.equal(l.open[0].due, '600.00', 'goods back clear the oldest bill like a payment');
  assert.equal(l.open.length, 1, 'an entry is never an unpaid bill');
  const sums = balancesFromSums([
    { party_id: 5, document_type: 'TAX_INVOICE', total: '1000', paid: '0' },
    { party_id: 5, document_type: 'LEDGER_ENTRY_GAVE', total: '300' },
    { party_id: 5, document_type: 'LEDGER_ENTRY_GOT', total: '400' },
  ]);
  assert.equal(toFixed(sums.get(5), 2), '900.00', 'list balances count the entries too');
  assert.ok(ENTRY_REASONS.customer.got.find((r) => r.id === 'payment').pay === 'customer', 'Payment received is a real receipt');
  assert.ok(ENTRY_REASONS.vendor.gave.find((r) => r.id === 'payment').pay === 'vendor', 'Payment made is a real voucher');
});

test('countries: calling codes for WhatsApp / SMS, rate lists, four main document types', async () => {
  const { intlPhone, dialCodeOf, COUNTRY_BY_CODE, POPULAR_COUNTRIES } = await import('../src/config/countries.js');
  const { mainDocTypes, typesForNew, BUSINESS_TYPES, SETUP_BUSINESS_TYPES } = await import('../src/config/documentTypes.js');
  assert.equal(intlPhone('98450 12345', '91'), '919845012345');
  assert.equal(intlPhone('+91 98450 12345', '91'), '919845012345');
  assert.equal(intlPhone('050 123 4567', dialCodeOf({ country: 'United Arab Emirates' })), '971501234567');
  assert.equal(intlPhone('(416) 555-0199', dialCodeOf({ country: 'Canada' })), '14165550199');
  assert.equal(intlPhone('020 7946 0958', '44'), '442079460958');
  assert.equal(intlPhone('12', '91'), '');
  assert.equal(dialCodeOf({}), '91', 'India by default');
  assert.deepEqual(COUNTRY_BY_CODE.IN.rates, ['0', '5', '18', '40']);
  assert.deepEqual(COUNTRY_BY_CODE.GB.rates, ['0', '5', '20']);
  assert.ok(COUNTRY_BY_CODE.DE.rates.includes('7') && COUNTRY_BY_CODE.DE.rate === '19');
  assert.equal(POPULAR_COUNTRIES[0].code, 'IN');
  assert.equal(SETUP_BUSINESS_TYPES.length, 4);
  assert.ok(BUSINESS_TYPES.every((b) => b.types.length === 4), 'every business type brings four document types');
  assert.deepEqual(mainDocTypes({ businessType: 'services' }), ['SERVICE_INVOICE', 'QUOTATION', 'WORK_ORDER', 'PAYMENT_RECEIPT']);
  assert.equal(mainDocTypes({ visibleDocTypes: ['TAX_INVOICE', 'QUOTATION', 'PROFORMA_INVOICE', 'SALES_ORDER', 'DELIVERY_CHALLAN'] }).length, 4, 'older copies with more types: four first');
  assert.ok(typesForNew({ taxSystem: 'GST' }).some((t) => t.id === 'BILL_OF_SUPPLY'));
  assert.ok(!typesForNew({ taxSystem: 'VAT' }).some((t) => t.id === 'BILL_OF_SUPPLY'), 'no Bill of Supply outside GST');
});
