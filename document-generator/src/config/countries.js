/**
 * Countries offered in the first-start setup (and Settings → Company). Choosing one pre-fills what usually
 * differs between countries — currency, tax name and how it is calculated, standard rate, the name of the tax
 * registration number, the date format, the financial year, the word for state / province and the postal code —
 * and every value stays editable afterwards (Settings → Tax, Currency, General).
 *
 * `tax`: a TAX_CHOICES id (config/defaults.js): GST = India's CGST + SGST / IGST; VAT / SALES_TAX / OTHER = one
 * rate per item, printed under `taxName`; NONE = no tax by default.
 * Standard rates are the usual headline rate at the time of writing (December 2026) — a suggestion only; reduced
 * and zero rates are added in Settings → Tax.
 */

import { STATE_NAMES, stateCode as stateCodeOf } from './states.js';

const US_STATES = [
  'Alabama', 'Alaska', 'Arizona', 'Arkansas', 'California', 'Colorado', 'Connecticut', 'Delaware', 'District of Columbia', 'Florida',
  'Georgia', 'Hawaii', 'Idaho', 'Illinois', 'Indiana', 'Iowa', 'Kansas', 'Kentucky', 'Louisiana', 'Maine', 'Maryland', 'Massachusetts',
  'Michigan', 'Minnesota', 'Mississippi', 'Missouri', 'Montana', 'Nebraska', 'Nevada', 'New Hampshire', 'New Jersey', 'New Mexico',
  'New York', 'North Carolina', 'North Dakota', 'Ohio', 'Oklahoma', 'Oregon', 'Pennsylvania', 'Rhode Island', 'South Carolina',
  'South Dakota', 'Tennessee', 'Texas', 'Utah', 'Vermont', 'Virginia', 'Washington', 'West Virginia', 'Wisconsin', 'Wyoming',
];

export const COUNTRIES = [
  { code: 'IN', name: 'India', currency: 'INR', tax: 'GST', taxName: 'GST', rate: '18', taxId: 'GSTIN', dateFormat: 'DD-MM-YYYY', fy: 4, region: 'State', postal: 'PIN code', phone: '+91', regions: STATE_NAMES },
  { code: 'AE', name: 'United Arab Emirates', currency: 'AED', tax: 'VAT', taxName: 'VAT', rate: '5', taxId: 'TRN', dateFormat: 'DD/MM/YYYY', fy: 1, region: 'Emirate', postal: 'P.O. Box', phone: '+971', regions: ['Abu Dhabi', 'Dubai', 'Sharjah', 'Ajman', 'Umm Al Quwain', 'Ras Al Khaimah', 'Fujairah'] },
  { code: 'SA', name: 'Saudi Arabia', currency: 'SAR', tax: 'VAT', taxName: 'VAT', rate: '15', taxId: 'VAT No.', dateFormat: 'DD/MM/YYYY', fy: 1, region: 'Region', postal: 'Postal code', phone: '+966' },
  { code: 'OM', name: 'Oman', currency: 'OMR', tax: 'VAT', taxName: 'VAT', rate: '5', taxId: 'VATIN', dateFormat: 'DD/MM/YYYY', fy: 1, region: 'Governorate', postal: 'Postal code', phone: '+968' },
  { code: 'BH', name: 'Bahrain', currency: 'BHD', tax: 'VAT', taxName: 'VAT', rate: '10', taxId: 'VAT No.', dateFormat: 'DD/MM/YYYY', fy: 1, region: 'Governorate', postal: 'Postal code', phone: '+973' },
  { code: 'QA', name: 'Qatar', currency: 'QAR', tax: 'NONE', taxName: '', rate: '', taxId: 'Tax No.', dateFormat: 'DD/MM/YYYY', fy: 1, region: 'Municipality', postal: 'P.O. Box', phone: '+974' },
  { code: 'KW', name: 'Kuwait', currency: 'KWD', tax: 'NONE', taxName: '', rate: '', taxId: 'Tax No.', dateFormat: 'DD/MM/YYYY', fy: 4, region: 'Governorate', postal: 'Postal code', phone: '+965' },
  { code: 'GB', name: 'United Kingdom', currency: 'GBP', tax: 'VAT', taxName: 'VAT', rate: '20', taxId: 'VAT reg. no.', dateFormat: 'DD/MM/YYYY', fy: 4, region: 'County', postal: 'Postcode', phone: '+44' },
  { code: 'IE', name: 'Ireland', currency: 'EUR', tax: 'VAT', taxName: 'VAT', rate: '23', taxId: 'VAT No.', dateFormat: 'DD/MM/YYYY', fy: 1, region: 'County', postal: 'Eircode', phone: '+353' },
  { code: 'US', name: 'United States', currency: 'USD', tax: 'SALES_TAX', taxName: 'Sales Tax', rate: '', taxId: 'EIN', dateFormat: 'MM/DD/YYYY', fy: 1, region: 'State', postal: 'ZIP code', phone: '+1', regions: US_STATES },
  { code: 'CA', name: 'Canada', currency: 'CAD', tax: 'OTHER', taxName: 'GST/HST', rate: '5', taxId: 'BN', dateFormat: 'YYYY-MM-DD', fy: 1, region: 'Province', postal: 'Postal code', phone: '+1', regions: ['Alberta', 'British Columbia', 'Manitoba', 'New Brunswick', 'Newfoundland and Labrador', 'Northwest Territories', 'Nova Scotia', 'Nunavut', 'Ontario', 'Prince Edward Island', 'Quebec', 'Saskatchewan', 'Yukon'] },
  { code: 'AU', name: 'Australia', currency: 'AUD', tax: 'OTHER', taxName: 'GST', rate: '10', taxId: 'ABN', dateFormat: 'DD/MM/YYYY', fy: 7, region: 'State', postal: 'Postcode', phone: '+61', regions: ['Australian Capital Territory', 'New South Wales', 'Northern Territory', 'Queensland', 'South Australia', 'Tasmania', 'Victoria', 'Western Australia'] },
  { code: 'NZ', name: 'New Zealand', currency: 'NZD', tax: 'OTHER', taxName: 'GST', rate: '15', taxId: 'GST No.', dateFormat: 'DD/MM/YYYY', fy: 4, region: 'Region', postal: 'Postcode', phone: '+64' },
  { code: 'SG', name: 'Singapore', currency: 'SGD', tax: 'OTHER', taxName: 'GST', rate: '9', taxId: 'GST Reg. No.', dateFormat: 'DD/MM/YYYY', fy: 1, region: 'District', postal: 'Postal code', phone: '+65' },
  { code: 'MY', name: 'Malaysia', currency: 'MYR', tax: 'OTHER', taxName: 'SST', rate: '10', taxId: 'SST No.', dateFormat: 'DD/MM/YYYY', fy: 1, region: 'State', postal: 'Postcode', phone: '+60', regions: ['Johor', 'Kedah', 'Kelantan', 'Kuala Lumpur', 'Labuan', 'Melaka', 'Negeri Sembilan', 'Pahang', 'Penang', 'Perak', 'Perlis', 'Putrajaya', 'Sabah', 'Sarawak', 'Selangor', 'Terengganu'] },
  { code: 'NP', name: 'Nepal', currency: 'NPR', tax: 'VAT', taxName: 'VAT', rate: '13', taxId: 'PAN/VAT No.', dateFormat: 'DD-MM-YYYY', fy: 7, region: 'Province', postal: 'Postal code', phone: '+977', regions: ['Koshi', 'Madhesh', 'Bagmati', 'Gandaki', 'Lumbini', 'Karnali', 'Sudurpashchim'] },
  { code: 'BD', name: 'Bangladesh', currency: 'BDT', tax: 'VAT', taxName: 'VAT', rate: '15', taxId: 'BIN', dateFormat: 'DD-MM-YYYY', fy: 7, region: 'Division', postal: 'Postal code', phone: '+880' },
  { code: 'LK', name: 'Sri Lanka', currency: 'LKR', tax: 'VAT', taxName: 'VAT', rate: '18', taxId: 'VAT No.', dateFormat: 'DD/MM/YYYY', fy: 4, region: 'Province', postal: 'Postal code', phone: '+94' },
  { code: 'PK', name: 'Pakistan', currency: 'PKR', tax: 'OTHER', taxName: 'Sales Tax', rate: '18', taxId: 'NTN/STRN', dateFormat: 'DD-MM-YYYY', fy: 7, region: 'Province', postal: 'Postal code', phone: '+92' },
  { code: 'ZA', name: 'South Africa', currency: 'ZAR', tax: 'VAT', taxName: 'VAT', rate: '15', taxId: 'VAT No.', dateFormat: 'YYYY-MM-DD', fy: 3, region: 'Province', postal: 'Postal code', phone: '+27' },
  { code: 'KE', name: 'Kenya', currency: 'KES', tax: 'VAT', taxName: 'VAT', rate: '16', taxId: 'KRA PIN', dateFormat: 'DD/MM/YYYY', fy: 7, region: 'County', postal: 'Postal code', phone: '+254' },
  { code: 'NG', name: 'Nigeria', currency: 'NGN', tax: 'VAT', taxName: 'VAT', rate: '7.5', taxId: 'TIN', dateFormat: 'DD/MM/YYYY', fy: 1, region: 'State', postal: 'Postal code', phone: '+234' },
  { code: 'PH', name: 'Philippines', currency: 'PHP', tax: 'VAT', taxName: 'VAT', rate: '12', taxId: 'TIN', dateFormat: 'MM/DD/YYYY', fy: 1, region: 'Province', postal: 'ZIP code', phone: '+63' },
  { code: 'ID', name: 'Indonesia', currency: 'IDR', tax: 'OTHER', taxName: 'PPN', rate: '12', taxId: 'NPWP', dateFormat: 'DD/MM/YYYY', fy: 1, region: 'Province', postal: 'Postal code', phone: '+62' },
  { code: 'DE', name: 'Germany', currency: 'EUR', tax: 'OTHER', taxName: 'MwSt.', rate: '19', taxId: 'USt-IdNr.', dateFormat: 'DD/MM/YYYY', fy: 1, region: 'State', postal: 'Postcode', phone: '+49' },
  { code: 'FR', name: 'France', currency: 'EUR', tax: 'OTHER', taxName: 'TVA', rate: '20', taxId: 'N° TVA', dateFormat: 'DD/MM/YYYY', fy: 1, region: 'Region', postal: 'Postcode', phone: '+33' },
  { code: 'NL', name: 'Netherlands', currency: 'EUR', tax: 'OTHER', taxName: 'BTW', rate: '21', taxId: 'BTW-id', dateFormat: 'DD-MM-YYYY', fy: 1, region: 'Province', postal: 'Postcode', phone: '+31' },
  { code: 'ES', name: 'Spain', currency: 'EUR', tax: 'OTHER', taxName: 'IVA', rate: '21', taxId: 'NIF', dateFormat: 'DD/MM/YYYY', fy: 1, region: 'Province', postal: 'Postal code', phone: '+34' },
  { code: 'IT', name: 'Italy', currency: 'EUR', tax: 'OTHER', taxName: 'IVA', rate: '22', taxId: 'Partita IVA', dateFormat: 'DD/MM/YYYY', fy: 1, region: 'Province', postal: 'CAP', phone: '+39' },
  { code: 'JP', name: 'Japan', currency: 'JPY', tax: 'OTHER', taxName: 'Consumption Tax', rate: '10', taxId: 'Registration No.', dateFormat: 'YYYY-MM-DD', fy: 4, region: 'Prefecture', postal: 'Postal code', phone: '+81' },
  { code: 'XX', name: 'Other country', currency: 'USD', tax: 'VAT', taxName: 'VAT', rate: '', taxId: 'Tax ID', dateFormat: 'DD/MM/YYYY', fy: 1, region: 'State / Region', postal: 'Postal code', phone: '' },
];

export const COUNTRY_BY_NAME = Object.fromEntries(COUNTRIES.map((c) => [c.name, c]));
export const COUNTRY_BY_CODE = Object.fromEntries(COUNTRIES.map((c) => [c.code, c]));

/** The country of a company record (`company.country` holds the name; empty = India, as before). */
export const countryOf = (company) => COUNTRY_BY_NAME[company?.country] || (company?.country ? COUNTRY_BY_CODE.XX : COUNTRY_BY_CODE.IN);

/** Name of the tax registration number for documents and forms (GSTIN, TRN, VAT reg. no., EIN …). */
export const taxIdLabelOf = (company, settings) => {
  if (settings?.taxSystem === 'GST') return 'GSTIN';
  return countryOf(company).taxId;
};

/** Options for a country select. */
export const countryOptions = () => COUNTRIES.map((c) => ({ value: c.name, label: c.name, hint: c.currency }));

/** States / regions of a country for a select (empty list = free text). */
export const regionOptions = (country) => (country?.regions || []).map((r) => ({ value: r, label: r }));

const BANK_CODE = { IN: 'IFSC', GB: 'Sort code', US: 'Routing no.', AU: 'BSB', CA: 'Transit no.', NZ: 'Bank code', LK: 'Branch code' };
/** Name of the bank branch code printed with the bank details (stored in `company.ifsc`). */
export const bankCodeLabel = (company) => BANK_CODE[countryOf(company).code] || 'Bank code';

/** Label printed before `company.vat_number` (the tax registration number outside India). */
export const vatNumberLabel = (company) => {
  const c = countryOf(company);
  return c.code === 'IN' ? 'VAT' : c.taxId;
};

/** State / region options for party forms: Indian states with their GST codes, else the company country's regions. */
export function stateOptionsFor(company) {
  const c = countryOf(company);
  if (c.code === 'IN') return STATE_NAMES.map((s) => ({ value: s, label: s, hint: stateCodeOf(s) }));
  return regionOptions(c);
}
/** Label for the state field of a party (State, Emirate, County …). */
export const regionLabelOf = (company) => countryOf(company).region;
