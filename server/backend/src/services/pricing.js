/**
 * Prices per country (Admin → Products & pricing → Prices by country).
 *
 * Every price (plan_prices row) has its INR amount. A country can have its own amount in its own currency
 * (country_prices): a visitor from that country sees and pays it; India and every country without its own
 * prices see and pay INR. The amount charged is always looked up here on the server — the browser only says
 * which country the visitor chose; it never sends an amount.
 *
 * The visitor's country, first match wins:
 *   1. their own choice on the website (cookie `dg_country`, set by the country selector),
 *   2. the country a CDN / proxy in front of the server reports (CF-IPCountry, CloudFront-Viewer-Country,
 *      X-Vercel-IP-Country, X-Country-Code),
 *   3. India.
 * The browser language is not used: many visitors in India use en-US. Instead the website checks the device's
 * time zone once (frontend components/CountryPicker.jsx) and asks again with that country when it differs.
 */

export const DEFAULT_COUNTRY = 'IN';
export const COUNTRY_COOKIE = 'dg_country';

/** Names shown in the website's country selector (only countries that have prices, plus India). */
export const COUNTRY_NAMES = {
  IN: 'India', US: 'United States', CA: 'Canada', GB: 'United Kingdom', IE: 'Ireland', DE: 'Germany', FR: 'France',
  NL: 'Netherlands', ES: 'Spain', IT: 'Italy', AU: 'Australia', NZ: 'New Zealand', SG: 'Singapore', AE: 'United Arab Emirates',
  SA: 'Saudi Arabia', QA: 'Qatar', OM: 'Oman', BH: 'Bahrain', KW: 'Kuwait', MY: 'Malaysia', ZA: 'South Africa', NP: 'Nepal',
  BD: 'Bangladesh', LK: 'Sri Lanka', PK: 'Pakistan', KE: 'Kenya', NG: 'Nigeria', PH: 'Philippines', ID: 'Indonesia', JP: 'Japan',
};

/** Currencies a country price may use: two decimals, as the payment providers expect amounts in cents/pence. */
export const PRICE_CURRENCIES = ['USD', 'CAD', 'GBP', 'EUR', 'AUD', 'NZD', 'SGD', 'AED', 'SAR', 'QAR', 'MYR', 'ZAR', 'NPR', 'BDT', 'LKR', 'PKR', 'KES', 'NGN', 'PHP', 'INR'];
/** Three-decimal currencies (amount_minor in fils / baisa). */
export const PRICE_CURRENCIES_3 = ['OMR', 'BHD', 'KWD'];
export const minorUnits = (currency) => (PRICE_CURRENCIES_3.includes(currency) ? 1000 : 100);

const CODE = /^[A-Z]{2}$/;
const cleanCode = (v) => {
  const c = String(v || '').trim().toUpperCase();
  return CODE.test(c) && c !== 'XX' && c !== 'T1' ? c : '';
};

function cookieValue(req, name) {
  const raw = req.headers?.cookie || '';
  for (const part of raw.split(';')) {
    const [k, ...v] = part.trim().split('=');
    if (k === name) return decodeURIComponent(v.join('='));
  }
  return '';
}

/** The visitor's country (two letters). `override`: a country sent with the request (checkout). */
export function detectCountry(req, override = '') {
  const chosen = cleanCode(override) || cleanCode(cookieValue(req, COUNTRY_COOKIE));
  if (chosen) return chosen;
  for (const h of ['cf-ipcountry', 'cloudfront-viewer-country', 'x-vercel-ip-country', 'x-country-code']) {
    const c = cleanCode(req.get?.(h) ?? req.headers?.[h]);
    if (c) return c;
  }
  return DEFAULT_COUNTRY;
}

/** All active country prices: { [priceId]: { [country]: { currency, amountMinor } } } (for the site payload). */
export async function countryPriceMap(knex) {
  const rows = await knex('country_prices').where({ is_active: true });
  const map = {};
  for (const r of rows) {
    (map[r.price_id] ||= {})[r.country] = { currency: r.currency, amountMinor: Number(r.amount_minor) };
  }
  return map;
}

/**
 * A product as a visitor from `country` sees it: every price in the country's currency when ALL its prices have
 * one (a product is never shown in two currencies), otherwise unchanged (INR). `inrPrice` keeps the INR amount.
 */
export function localizeProduct(product, map, country) {
  if (!product || country === DEFAULT_COUNTRY) return product;
  const local = (product.prices || []).map((p) => map?.[p.id]?.[country]);
  if (!local.length || local.some((l) => !l) || new Set(local.map((l) => l.currency)).size !== 1) return product;
  const currency = local[0].currency;
  const unit = minorUnits(currency);
  const prices = product.prices.map((p, i) => ({ ...p, inrPrice: p.price, price: local[i].amountMinor / unit, pricePaise: local[i].amountMinor }));
  const first = prices[0];
  return { ...product, currency, prices, price: first?.price ?? product.price, pricePaise: first?.pricePaise ?? product.pricePaise };
}

/** The countries a visitor can choose on the website: India plus every country with prices. */
export function pricingCountries(map) {
  const codes = new Set([DEFAULT_COUNTRY]);
  const currency = { [DEFAULT_COUNTRY]: 'INR' };
  for (const byCountry of Object.values(map || {})) {
    for (const [c, v] of Object.entries(byCountry)) {
      codes.add(c);
      currency[c] = v.currency;
    }
  }
  return [...codes]
    .map((code) => ({ code, name: COUNTRY_NAMES[code] || code, currency: currency[code] }))
    .sort((a, b) => (a.code === DEFAULT_COUNTRY ? -1 : b.code === DEFAULT_COUNTRY ? 1 : a.name.localeCompare(b.name)));
}

/** The website data for one visitor: products in their country's currency, and the country choices. */
export function siteForCountry(payload, country) {
  const map = payload.countryPrices || {};
  const countries = pricingCountries(map);
  const effective = countries.some((c) => c.code === country) ? country : DEFAULT_COUNTRY;
  const { countryPrices, ...rest } = payload;
  return {
    ...rest,
    // pricingCountry: sent back with the checkout, so the server charges what this visitor was shown.
    products: (payload.products || []).map((p) => {
      const local = localizeProduct(p, map, effective);
      return { ...local, pricingCountry: local.currency === p.currency ? DEFAULT_COUNTRY : effective };
    }),
    pricing: { country: effective, detected: country, countries },
  };
}

/**
 * What a customer from `country` pays for a price: { currency, amountMinor, inrPaise }. INR when the country has
 * no price of its own for every option of the product (the same rule as the website shows).
 */
export async function chargeFor(knex, plan, price, allPrices, country) {
  const inr = { currency: plan.currency || 'INR', amountMinor: price.price_paise, inrPaise: price.price_paise, country: DEFAULT_COUNTRY };
  if (!country || country === DEFAULT_COUNTRY || !price.id) return inr;
  const ids = allPrices.map((p) => p.id).filter(Boolean);
  const rows = ids.length ? await knex('country_prices').whereIn('price_id', ids).where({ country, is_active: true }) : [];
  if (rows.length !== ids.length || new Set(rows.map((r) => r.currency)).size !== 1) return inr;
  const own = rows.find((r) => r.price_id === price.id);
  return own ? { currency: own.currency, amountMinor: Number(own.amount_minor), inrPaise: price.price_paise, country } : inr;
}

/** Suggested prices for the default product (1 year ₹1,250 · 2 years ₹2,250 · 5 years ₹4,999), editable by the admin. */
export const DEFAULT_COUNTRY_PRICES = [
  // country, currency, [1 year, 2 years, 5 years] in major units
  ['US', 'USD', [29, 49, 99]],
  ['CA', 'CAD', [39, 65, 135]],
  ['GB', 'GBP', [24, 39, 79]],
  ['IE', 'EUR', [27, 45, 89]],
  ['DE', 'EUR', [27, 45, 89]],
  ['FR', 'EUR', [27, 45, 89]],
  ['NL', 'EUR', [27, 45, 89]],
  ['ES', 'EUR', [27, 45, 89]],
  ['IT', 'EUR', [27, 45, 89]],
  ['AU', 'AUD', [45, 75, 149]],
  ['NZ', 'NZD', [49, 79, 159]],
  ['SG', 'SGD', [39, 65, 129]],
  ['AE', 'AED', [99, 169, 349]],
  ['SA', 'SAR', [99, 169, 349]],
  ['QA', 'QAR', [99, 169, 349]],
  ['OM', 'OMR', [10, 17, 35]],
  ['BH', 'BHD', [10, 17, 35]],
  ['KW', 'KWD', [8, 14, 29]],
  ['MY', 'MYR', [99, 169, 349]],
  ['ZA', 'ZAR', [399, 679, 1399]],
];

/**
 * Give the default product (DOCGEN, ₹1,250 / ₹2,250 / ₹4,999 for 1 / 2 / 5 years) the suggested prices for other
 * countries, once: only prices that still have the default INR amount and no country prices yet.
 */
export async function seedCountryPrices(knex) {
  const plan = await knex('plans').where({ code: 'DOCGEN' }).first();
  if (!plan) return;
  const prices = await knex('plan_prices').where({ plan_id: plan.id });
  if (!prices.length || (await knex('country_prices').whereIn('price_id', prices.map((p) => p.id)).first('id'))) return;
  const slot = { 125000: 0, 225000: 1, 499900: 2 };
  const now = new Date().toISOString();
  const rows = [];
  for (const price of prices) {
    const i = slot[price.price_paise];
    if (i === undefined || [365, 730, 1825][i] !== price.duration_days) continue;
    for (const [country, currency, amounts] of DEFAULT_COUNTRY_PRICES) {
      rows.push({ price_id: price.id, country, currency, amount_minor: amounts[i] * minorUnits(currency), is_active: true, created_at: now, updated_at: now });
    }
  }
  if (rows.length) await knex.batchInsert('country_prices', rows, 100);
}
