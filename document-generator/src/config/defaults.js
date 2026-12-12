/** Default application settings. Stored values in SQLite override these key by key. */

import { DEFAULT_VISIBLE_TYPES, getType, normaliseTemplate } from './documentTypes.js';
import { STATE_NAMES } from './states.js';
import { DEFAULT_UNITS } from './units.js';
import { defaultDeclarationFor, defaultTermsFor } from './documentTerms.js';

export { DEFAULT_UNITS };

export const CURRENCY_PRESETS = [
  { code: 'INR', symbol: '₹', name: 'Indian Rupee', decimals: 2 },
  { code: 'USD', symbol: '$', name: 'US Dollar', decimals: 2 },
  { code: 'EUR', symbol: '€', name: 'Euro', decimals: 2 },
  { code: 'GBP', symbol: '£', name: 'British Pound', decimals: 2 },
  { code: 'AED', symbol: 'AED ', name: 'UAE Dirham', decimals: 2 },
  { code: 'SAR', symbol: 'SAR ', name: 'Saudi Riyal', decimals: 2 },
  { code: 'SGD', symbol: 'S$', name: 'Singapore Dollar', decimals: 2 },
  { code: 'AUD', symbol: 'A$', name: 'Australian Dollar', decimals: 2 },
  { code: 'CAD', symbol: 'C$', name: 'Canadian Dollar', decimals: 2 },
  { code: 'NPR', symbol: 'Rs ', name: 'Nepalese Rupee', decimals: 2 },
  { code: 'BDT', symbol: '৳', name: 'Bangladeshi Taka', decimals: 2 },
  { code: 'KWD', symbol: 'KD ', name: 'Kuwaiti Dinar', decimals: 3 },
  { code: 'JPY', symbol: '¥', name: 'Japanese Yen', decimals: 0 },
  { code: 'OMR', symbol: 'OMR ', name: 'Omani Rial', decimals: 3 },
  { code: 'BHD', symbol: 'BD ', name: 'Bahraini Dinar', decimals: 3 },
  { code: 'QAR', symbol: 'QR ', name: 'Qatari Riyal', decimals: 2 },
  { code: 'NZD', symbol: 'NZ$', name: 'New Zealand Dollar', decimals: 2 },
  { code: 'MYR', symbol: 'RM ', name: 'Malaysian Ringgit', decimals: 2 },
  { code: 'LKR', symbol: 'Rs ', name: 'Sri Lankan Rupee', decimals: 2 },
  { code: 'PKR', symbol: 'Rs ', name: 'Pakistani Rupee', decimals: 2 },
  { code: 'ZAR', symbol: 'R ', name: 'South African Rand', decimals: 2 },
  { code: 'KES', symbol: 'KSh ', name: 'Kenyan Shilling', decimals: 2 },
  { code: 'NGN', symbol: '₦', name: 'Nigerian Naira', decimals: 2 },
  { code: 'PHP', symbol: '₱', name: 'Philippine Peso', decimals: 2 },
  { code: 'IDR', symbol: 'Rp ', name: 'Indonesian Rupiah', decimals: 0 },
];

/**
 * Tax name chosen in the first-start setup. `system` decides how tax is calculated
 * (GST: CGST + SGST / IGST; VAT: one rate per item; NONE: no tax); `name` is printed on documents.
 */
export const TAX_CHOICES = [
  { id: 'GST', name: 'GST', system: 'GST', title: 'GST (India)', description: 'CGST + SGST within your state, IGST to other states. HSN/SAC codes and the GST summary are printed.' },
  { id: 'VAT', name: 'VAT', system: 'VAT', title: 'VAT', description: 'Value Added Tax, e.g. UAE, Saudi Arabia, UK, Europe, Nepal.' },
  { id: 'SALES_TAX', name: 'Sales Tax', system: 'VAT', title: 'Sales Tax', description: 'One sales tax rate on each item, e.g. USA.' },
  { id: 'OTHER', name: '', system: 'VAT', title: 'Another name', description: 'Type the name printed on your documents, e.g. TVA, IVA, HST, Consumption Tax.' },
  { id: 'NONE', name: '', system: 'NONE', title: 'No tax', description: 'You are not registered for tax. Documents show no tax columns.' },
];

/** Common standard rate (%) for the currency, suggested in setup for VAT-style taxes. */
export const STANDARD_TAX_RATE = { AED: '5', SAR: '15', GBP: '20', EUR: '20', SGD: '9', AUD: '10', CAD: '5', NPR: '13', BDT: '15', JPY: '10', OMR: '5', BHD: '10', NZD: '15', MYR: '10', LKR: '18', PKR: '18', ZAR: '15', KES: '16', NGN: '7.5', PHP: '12', IDR: '12' };

/** The tax choice that suits a currency when nothing has been picked yet. */
export const defaultTaxChoice = (currency) => (currency === 'INR' ? 'GST' : 'VAT');

/** India's GST slabs for new setups (GST 2.0, from 22 September 2025: 5 %, 18 % and 40 %; 0.25 % and 3 % stay in the selector). */
export const GST_SLABS = ['0', '5', '18', '40'];

/**
 * Settings saved for a setup tax choice. GST keeps the GST rate list; other taxes get 0% plus
 * the given standard rate. The default template suits the tax: Professional for GST, Modern otherwise.
 */
export function taxSettingsFor(choiceId, { name = '', rate = '', rates = [] } = {}) {
  const choice = TAX_CHOICES.find((c) => c.id === choiceId) || TAX_CHOICES[0];
  if (choice.system === 'GST') return { taxSystem: 'GST', taxLabel: 'GST', taxRates: GST_SLABS, defaultTaxRate: DEFAULT_SETTINGS.defaultTaxRate, showHsn: true, documentStyle: 'tally-pro' };
  if (choice.system === 'NONE') return { taxSystem: 'NONE', showHsn: false, documentStyle: 'modern' };
  const r = String(rate).trim();
  const valid = /^\d+(\.\d+)?$/.test(r) && Number(r) > 0;
  return {
    taxSystem: 'VAT',
    taxLabel: (choice.id === 'OTHER' ? name : choice.name).trim() || 'Tax',
    // The country's zero / reduced / standard rates, plus the standard rate typed in setup.
    taxRates: [...new Set(['0', ...rates.filter((x) => /^\d+(\.\d+)?$/.test(String(x))).map(String), ...(valid ? [r] : [])])].sort((a, b) => Number(a) - Number(b)),
    defaultTaxRate: valid ? r : '0',
    showHsn: false,
    documentStyle: 'modern',
  };
}

/** @deprecated use STATE_NAMES from states.js */
export const INDIAN_STATES = STATE_NAMES;

export const DEFAULT_SETTINGS = {
  setupComplete: false,
  documentStyle: 'tally-pro', // template id, see TEMPLATES in documentTypes.js
  businessType: 'trading',
  documentAccent: '#1f4fd8',
  theme: 'light', // 'light' | 'dark' | 'system'
  baseCurrency: 'INR',
  currencies: [{ code: 'INR', symbol: '₹', name: 'Indian Rupee', decimals: 2, rate: '1' }],
  taxSystem: 'GST', // 'GST' | 'VAT' | 'NONE'
  taxLabel: 'VAT',
  taxRates: ['0', '5', '12', '18', '28'],
  defaultTaxRate: '18',
  showBank: true,
  showHsn: true,
  showCustomerTaxId: true,
  showAmountInWords: true,
  showSignature: true,
  showStamp: true,
  autoRoundOff: true,
  defaultPaymentTerms: 'Payment due within 15 days of invoice date.',
  dateFormat: 'DD-MM-YYYY',
  fiscalYearStartMonth: 4,
  visibleDocTypes: DEFAULT_VISIBLE_TYPES, // the business's four main types (see BUSINESS_TYPES)
  dashboardTypes: [], // empty = the business type's first 8 document types
  showShippingAddress: false, // new invoices start with the Shipping address switch off (config/shipping.js)
  documentCopies: 1, // 1–4 copies when printing / downloading
  thermalPaper: '58', // thermal receipt roll: '58' or '80' mm (Settings → Documents)
  issueOnSave: false, // a new bill, quotation, order … is saved as Issued instead of Draft (Settings → Documents)
  customersModule: false, // Customers screen (config/partyModules.js); off until switched on
  vendorsModule: false, // Vendors screen
  ledgerModule: false, // Payment & Ledger (services/billPayment.js): payments on bills, balances and the ledger
  orderDocsModule: false, // Other Documents (features/orderdocs): letters, certificates, notices and agreements
  units: DEFAULT_UNITS,
  qrContent: 'UPI', // 'UPI' | 'DOCUMENT' | 'CONTACT' | 'CUSTOM'
  qrCustomText: '',
  footerText: 'This is a computer-generated document.',
  jurisdiction: '',
  declaration: 'We declare that this invoice shows the actual price of the goods described and that all particulars are true and correct.',
};

/** Settings every document type understands (with their meaning for the settings UI). */
export const DOC_SETTING_FIELDS = [
  { key: 'title', label: 'Printed title', type: 'text', placeholder: 'e.g. TAX INVOICE' },
  {
    key: 'paperSize', label: 'Paper size (print & PDF)', type: 'select',
    options: [{ value: 'A4', label: 'A4 (210 × 297 mm)' }, { value: 'A5', label: 'A5 (148 × 210 mm, half of A4)' }],
  },
  { key: 'template', label: 'Template', type: 'template' },
  { key: 'showPrices', label: 'Show prices & amounts', type: 'bool' },
  { key: 'showTax', label: 'Show tax columns', type: 'bool' },
  { key: 'showHsn', label: 'Show HSN/SAC', type: 'bool' },
  { key: 'showTaxBreakup', label: 'Show GST / tax breakup table', type: 'bool' },
  { key: 'showBank', label: 'Show bank details', type: 'bool' },
  { key: 'showAmountInWords', label: 'Show amount in words', type: 'bool' },
  { key: 'showCustomerTaxId', label: 'Show customer GSTIN / Tax ID', type: 'bool' },
  { key: 'showQr', label: 'Show QR code', type: 'bool' },
  { key: 'showSignature', label: 'Show signature block', type: 'bool' },
  { key: 'showStamp', label: 'Show company stamp', type: 'bool' },
  { key: 'showPackage', label: 'Show package information column', type: 'bool' },
  { key: 'showDeclaration', label: 'Show declaration', type: 'bool' },
  { key: 'dueDays', label: 'Default due in (days)', type: 'number', only: ['dueDays'] },
  { key: 'validityDays', label: 'Default validity (days)', type: 'number', only: ['validityDays'] },
  { key: 'deliveryDays', label: 'Default delivery in (days)', type: 'number', only: ['deliveryDays'] },
  { key: 'notes', label: 'Default notes', type: 'textarea', placeholder: 'e.g. Thank you for your business!' },
  { key: 'terms', label: 'Default terms & conditions', type: 'textarea', placeholder: '1. Payment due within 15 days.\n2. Goods once sold will not be taken back.' },
  { key: 'declaration', label: 'Default declaration', type: 'textarea', placeholder: 'e.g. We declare that the particulars given above are true and correct.' },
];

/**
 * Resolve effective settings for a document type:
 * built-in type defaults ← global settings ← saved per-type overrides.
 */
export function resolveDocSettings(typeId, settings, docSettings = {}) {
  const type = getType(typeId);
  const base = {
    title: type.title,
    showPrices: true,
    showTax: settings.taxSystem !== 'NONE',
    showHsn: settings.showHsn,
    showTaxBreakup: settings.taxSystem === 'GST',
    showBank: settings.showBank,
    showAmountInWords: settings.showAmountInWords,
    showCustomerTaxId: settings.showCustomerTaxId,
    showQr: false,
    showSignature: settings.showSignature,
    showStamp: settings.showStamp,
    showPackage: false,
    showDeclaration: type.financial && type.group !== 'payment',
    notes: '',
    terms: defaultTermsFor(type.id, settings),
    declaration: defaultDeclarationFor(type.id, settings),
    template: '',
    paperSize: 'A4',
  };
  const resolved = { ...base, ...type.defaults, ...(docSettings[typeId] || {}) };
  // Template: per-type override, else the global default.
  resolved.template = normaliseTemplate(resolved.template || settings.documentStyle);
  if (resolved.paperSize !== 'A5') resolved.paperSize = 'A4';
  return resolved;
}

/** This document's own choices (e.g. "Show bank details" on a quotation) on top of its type's settings. */
export function withDocumentOptions(ds, doc) {
  const meta = doc?.meta && typeof doc.meta === 'object' ? doc.meta : {};
  if (['A4', 'A5'].includes(meta.paperSize)) ds = { ...ds, paperSize: meta.paperSize };
  // The declaration written on this document (set when it was created; older documents use the type's).
  if (typeof meta.declaration === 'string') ds = { ...ds, declaration: meta.declaration };
  if (getType(doc?.document_type).bankOption && typeof meta.showBank === 'boolean') return { ...ds, showBank: meta.showBank };
  return ds;
}

/** Fields shown for a document type in Settings → Document types. */
export const docSettingFieldsFor = (type) =>
  DOC_SETTING_FIELDS.filter((f) => (!f.only || f.only.includes(type.dueSetting)) && (!f.layouts || f.layouts.includes(type.layout)));

/** Whether a document type shows monetary amounts (e.g. challans do not). */
export const pricesVisible = (typeId, settings, docSettings) =>
  resolveDocSettings(typeId, settings, docSettings).showPrices !== false;

/**
 * Everything the first-start setup pre-fills for a country (config/countries.js): currency, tax, date format and
 * financial year. `taxSettingsFor` decides the tax columns; the user can still pick another tax in setup.
 */
export function countryDefaults(country) {
  const preset = CURRENCY_PRESETS.find((c) => c.code === country.currency) || CURRENCY_PRESETS.find((c) => c.code === 'USD');
  return {
    currency: preset.code,
    tax: country.tax,
    taxName: country.tax === 'OTHER' ? country.taxName : '',
    rate: country.rate,
    settings: { baseCurrency: preset.code, currencies: [{ ...preset, rate: '1' }], dateFormat: country.dateFormat, fiscalYearStartMonth: country.fy },
  };
}
