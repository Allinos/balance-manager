/**
 * "Prices for: [country]" next to the prices. The server picks the visitor's country (their earlier choice, the
 * CDN's country header, else India); on the first visit the device's time zone may correct it (useAutoCountry).
 * Choosing another country is remembered in the `dg_country` cookie and the page reloads
 * with the prices in that country's currency (services/pricing.js in the backend). The amount charged is
 * always looked up on the server.
 */

import { useEffect, useState } from 'react';
import { clientApi } from '../api.js';
import Icon from './Icons.jsx';

const COOKIE = 'dg_country';

function saveCountry(code) {
  try {
    document.cookie = `${COOKIE}=${encodeURIComponent(code)}; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax`;
    return true;
  } catch {
    return false; // cookies blocked: the detected country stays
  }
}

const hasChoice = () => {
  try {
    return document.cookie.split(';').some((c) => c.trim().startsWith(`${COOKIE}=`));
  } catch {
    return true;
  }
};

export function chooseCountry(code) {
  saveCountry(code);
  window.location.reload();
}

/** Time zones of the countries with their own prices (a time zone says more about where someone lives than the browser language). */
const ZONES = {
  'Asia/Kolkata': 'IN', 'Asia/Calcutta': 'IN',
  'Europe/London': 'GB', 'Europe/Dublin': 'IE', 'Europe/Berlin': 'DE', 'Europe/Paris': 'FR', 'Europe/Amsterdam': 'NL',
  'Europe/Madrid': 'ES', 'Europe/Rome': 'IT', 'Pacific/Auckland': 'NZ', 'Asia/Singapore': 'SG', 'Asia/Dubai': 'AE',
  'Asia/Riyadh': 'SA', 'Asia/Qatar': 'QA', 'Asia/Muscat': 'OM', 'Asia/Bahrain': 'BH', 'Asia/Kuwait': 'KW',
  'Asia/Kuala_Lumpur': 'MY', 'Africa/Johannesburg': 'ZA', 'Asia/Kathmandu': 'NP', 'Asia/Dhaka': 'BD', 'Asia/Colombo': 'LK',
  'Asia/Karachi': 'PK', 'Africa/Nairobi': 'KE', 'Africa/Lagos': 'NG', 'Asia/Manila': 'PH', 'Asia/Jakarta': 'ID', 'Asia/Tokyo': 'JP',
};
const CANADA = /^America\/(Toronto|Vancouver|Edmonton|Winnipeg|Halifax|St_Johns|Regina|Moncton|Montreal|Whitehorse|Yellowknife|Iqaluit)$/;
const USA = /^(America\/(New_York|Chicago|Denver|Phoenix|Los_Angeles|Anchorage|Detroit|Boise|Indiana\/.+|Kentucky\/.+)|Pacific\/Honolulu)$/;

export function deviceCountry() {
  try {
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    if (ZONES[zone]) return ZONES[zone];
    if (CANADA.test(zone)) return 'CA';
    if (USA.test(zone)) return 'US';
    if (zone.startsWith('Australia/')) return 'AU';
  } catch {
    // no Intl time zone
  }
  return '';
}

/**
 * The website data, corrected once for the device's country: on the first visit (no country chosen yet), when the
 * device's time zone points to another country that has its own prices (or to India), that country is remembered
 * and the prices are loaded again quietly; the page shows the data it has until then.
 */
export function useCountrySite(data) {
  const [fresh, setFresh] = useState(null);
  const current = data?.pricing?.country;
  useEffect(() => {
    if (!current || hasChoice()) return;
    const device = deviceCountry();
    if (!device || device === current || !data.pricing.countries?.some((c) => c.code === device)) return;
    if (!saveCountry(device)) return;
    clientApi.get('/site').then(setFresh, () => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current]);
  return fresh || data;
}

/** `pricing`: { country, countries: [{ code, name, currency }] } from /api/portal/site. */
export default function CountryPicker({ pricing, className = '' }) {
  const countries = pricing?.countries || [];
  if (countries.length < 2) return null;
  const current = countries.find((c) => c.code === pricing.country) || countries[0];
  return (
    <label className={`country-picker ${className}`} data-testid="country-picker">
      <Icon name="globe" size={14} />
      <span>Prices for</span>
      <select value={current.code} onChange={(e) => chooseCountry(e.target.value)} aria-label="Country for prices" data-testid="country-select">
        {countries.map((c) => (
          <option key={c.code} value={c.code}>
            {c.name} ({c.currency})
          </option>
        ))}
      </select>
    </label>
  );
}

/** The payment methods line under the prices: UPI and netbanking are for payments in rupees only. */
export const payMethods = (currency) => (currency && currency !== 'INR' ? 'international cards' : 'UPI, cards, netbanking');
