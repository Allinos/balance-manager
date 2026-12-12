/**
 * First start after activation, in three short steps (the same choices as the desktop setup):
 *   1. Country — quick picks or the full list; it sets tax, currency, dates and financial year ("Change" for others).
 *   2. Business — name, tax number, state, kind of business (its four main document types) and logo.
 *   3. Template — the four featured templates with a live sample (all ten stay in Settings → Documents).
 */

import { useMemo, useState } from 'react';
import { CURRENCY_PRESETS, STANDARD_TAX_RATE, TAX_CHOICES, countryDefaults, taxSettingsFor } from '@desktop/config/defaults.js';
import { COUNTRY_BY_NAME, POPULAR_COUNTRIES, countryOptions, fiscalYearLabel, regionOptions } from '@desktop/config/countries.js';
import { FEATURED_TEMPLATES, SETUP_BUSINESS_TYPES, TYPE_MAP } from '@desktop/config/documentTypes.js';
import { STATE_NAMES, isValidGstin, stateCode, stateFromGstin } from '@desktop/config/states.js';
import { saveCompany, saveSettings } from '@desktop/services/settingsService.js';
import TutorialButton from '@desktop/components/TutorialButton.jsx';
import Icon from '../components/Icon.jsx';
import { Field, Input, Picker, useUi } from '../components/ui.jsx';
import { ImagePicker, SamplePreview } from '../components/docs.jsx';
import { useApp } from '../data.jsx';

const indiaStates = STATE_NAMES.map((s) => ({ value: s, label: s, hint: stateCode(s) }));
const currencyOptions = CURRENCY_PRESETS.map((c) => ({ value: c.code, label: `${c.code} — ${c.name}`, hint: c.symbol.trim() }));
const STEPS = ['Country', 'Business', 'Template'];
const TAX_SHORT = { GST: 'CGST + SGST / IGST', VAT: 'per item', SALES_TAX: 'per item', OTHER: 'per item', NONE: 'no tax columns' };

export default function Setup() {
  const { lic, reloadData } = useApp();
  const { toast } = useUi();
  const [step, setStep] = useState(0);
  const [name, setName] = useState(lic?.license?.account?.business || lic?.account?.business || '');
  const [gstin, setGstin] = useState('');
  const [state, setState] = useState('');
  const [logo, setLogo] = useState('');
  const [countryName, setCountryName] = useState('India');
  const [taxNo, setTaxNo] = useState('');
  const [business, setBusiness] = useState('trading');
  const [currency, setCurrency] = useState('INR');
  const [taxPick, setTaxPick] = useState(null); // null = the country's tax
  const [taxName, setTaxName] = useState('');
  const [taxRate, setTaxRate] = useState(null); // null = the country's standard rate
  const [custom, setCustom] = useState(false);
  const [stylePick, setStylePick] = useState(null); // null = suggested from the tax (Professional for GST, Modern otherwise)
  const [busy, setBusy] = useState(false);
  const country = COUNTRY_BY_NAME[countryName] || COUNTRY_BY_NAME.India;
  const india = country.code === 'IN';
  const tax = taxPick || country.tax;
  const ownCurrency = currency === country.currency;
  // The country's usual rate while its own currency is chosen; else the currency's.
  const rate = taxRate ?? (ownCurrency ? country.rate : STANDARD_TAX_RATE[currency]) ?? '';
  const stateOptions = india ? indiaStates : regionOptions(country);
  /** A new country sets currency, tax and rate (each can still be changed with "Change"). */
  const pickCountry = (v) => {
    if (!v || v === countryName) return;
    const next = COUNTRY_BY_NAME[v];
    setCountryName(v);
    setCurrency(countryDefaults(next).currency);
    setTaxPick(null);
    setTaxRate(null);
    setTaxName(next.tax === 'OTHER' ? next.taxName : '');
    setState('');
    setGstin('');
    setTaxNo('');
  };
  const taxSettings = useMemo(() => {
    const t = taxSettingsFor(tax, { name: taxName, rate, rates: tax === country.tax && ownCurrency ? country.rates : [] });
    return { ...t, documentStyle: stylePick || t.documentStyle };
  }, [tax, taxName, rate, stylePick, country, ownCurrency]);
  const style = taxSettings.documentStyle;
  const cur = CURRENCY_PRESETS.find((c) => c.code === currency) || CURRENCY_PRESETS[0];
  const overrides = useMemo(() => ({ ...taxSettings, baseCurrency: currency, currencies: [{ ...cur, rate: '1' }] }), [taxSettings, currency, cur]);
  const previewCompany = useMemo(() => ({ name: name.trim() || 'Your Company', state, gstin, logo }), [name, state, gstin, logo]);
  const taxTitle = tax === 'GST' ? 'GST' : tax === 'NONE' ? 'No tax' : taxSettings.taxLabel;

  const next = () => {
    if (step === 0 && tax === 'OTHER' && !taxName.trim()) {
      setCustom(true);
      return toast('Please type the tax name printed on your documents, e.g. TVA.', 'bad');
    }
    if (step === 1 && !name.trim()) return toast('Please enter your company name.', 'bad');
    if (step === 1 && india && gstin && !isValidGstin(gstin)) return toast('The GSTIN should be 15 characters, e.g. 27AAPFU0939F1ZV. Leave it empty if you are not registered.', 'bad');
    return setStep((s) => s + 1);
  };

  const finish = async () => {
    setBusy(true);
    try {
      await saveCompany({ name: name.trim(), state, gstin: india ? gstin : '', vat_number: india ? '' : taxNo.trim(), logo, currency, country: country.code === 'XX' ? '' : country.name });
      await saveSettings({
        baseCurrency: currency,
        currencies: [{ ...cur, rate: '1' }],
        dateFormat: country.dateFormat,
        fiscalYearStartMonth: country.fy,
        businessType: business,
        visibleDocTypes: SETUP_BUSINESS_TYPES.find((b) => b.id === business)?.types,
        ...taxSettings,
      });
      await saveSettings({ setupComplete: true });
      await reloadData();
    } catch (e) {
      toast(e.message, 'bad');
      setBusy(false);
    }
  };

  return (
    <div className="gate setup" data-testid="setup">
      <div className="setup-steps">
        {STEPS.map((s, i) => (
          <span key={s} className={`${i === step ? 'active' : ''} ${i < step ? 'done' : ''}`}>{s}</span>
        ))}
      </div>
      <TutorialButton className="align-start" onError={(e) => toast(e.message, 'bad')} />
      {step === 0 && (
        <div className="form">
          <div>
            <h1>Where is your business?</h1>
            <p className="muted">Sets the tax, currency and date format. Everything can be changed later in Settings.</p>
          </div>
          <div className="country-quick" role="radiogroup" aria-label="Country">
            {POPULAR_COUNTRIES.map((c) => (
              <button
                key={c.code}
                type="button"
                role="radio"
                aria-checked={countryName === c.name}
                className={`country-chip ${countryName === c.name ? 'active' : ''}`}
                onClick={() => pickCountry(c.name)}
                data-testid={`country-${c.code}`}
              >
                <span className="country-code">{c.code}</span>
                <span className="country-name">{c.short}</span>
              </button>
            ))}
          </div>
          <Field label="Or search all countries">
            <Picker value={countryName} onChange={pickCountry} options={countryOptions()} title="Country" testId="setup-country" />
          </Field>
          <div className="country-summary" data-testid="country-summary">
            <span>
              <Icon name="receipt" size={15} /> <strong>{taxTitle}</strong> <span className="muted">{TAX_SHORT[tax]}</span>
              {taxSettings.taxSystem === 'VAT' && rate !== '' && <span className="muted"> · {rate}%</span>}
            </span>
            <span>
              <Icon name="wallet" size={15} /> <strong>{cur.symbol.trim()}</strong> {currency}
            </span>
            <span>
              <Icon name="calendar" size={15} /> {country.dateFormat} · {fiscalYearLabel(country.fy)}
            </span>
            <button type="button" className="link country-change" onClick={() => setCustom((v) => !v)} aria-expanded={custom} data-testid="setup-change-tax">
              {custom ? 'Done' : 'Change tax or currency'}
            </button>
          </div>
          {custom && (
            <div className="country-custom" data-testid="setup-tax-panel">
              <div className="tax-pills" role="radiogroup" aria-label="Tax">
                {TAX_CHOICES.filter((c) => c.id !== 'GST' || india).map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    role="radio"
                    aria-checked={tax === c.id}
                    className={`tax-pill ${tax === c.id ? 'active' : ''}`}
                    onClick={() => setTaxPick(c.id)}
                    data-testid={`tax-${c.id}`}
                  >
                    {c.title}
                  </button>
                ))}
              </div>
              {tax === 'OTHER' && (
                <Field label="Tax name" required>
                  <Input value={taxName} onChange={setTaxName} maxLength={20} placeholder="e.g. TVA" data-testid="setup-tax-name" />
                </Field>
              )}
              {taxSettings.taxSystem === 'VAT' && (
                <Field label="Standard rate (%)" hint="Leave empty to add rates later">
                  <Input value={rate} onChange={(v) => setTaxRate(v.replace(/[^\d.]/g, ''))} maxLength={6} inputMode="decimal" placeholder="e.g. 5" data-testid="setup-tax-rate" />
                </Field>
              )}
              <Field label="Currency">
                <Picker value={currency} onChange={(v) => v && setCurrency(v)} options={currencyOptions} title="Currency" testId="setup-currency" />
              </Field>
            </div>
          )}
        </div>
      )}
      {step === 1 && (
        <div className="form">
          <div>
            <h1>Your business</h1>
            <p className="muted">Printed at the top of every document. Address and bank details can be added later in Settings.</p>
          </div>
          <Field label="Company name" required>
            <Input value={name} onChange={setName} placeholder="e.g. Sharma Furniture Works" data-testid="company-name" />
          </Field>
          {india ? (
            <Field label="GSTIN (optional)" hint="Leave empty if you are not GST registered">
              <Input
                value={gstin}
                onChange={(v) => {
                  const g = v.toUpperCase().replace(/\s/g, '');
                  setGstin(g);
                  const s = stateFromGstin(g);
                  if (s && !state) setState(s);
                }}
                maxLength={15}
                placeholder="27AAPFU0939F1ZV"
                data-testid="company-gstin"
              />
            </Field>
          ) : (
            <Field label={`${country.taxId} (optional)`}>
              <Input value={taxNo} onChange={setTaxNo} maxLength={40} placeholder="Printed on your invoices" data-testid="company-taxno" />
            </Field>
          )}
          <Field label={country.region} hint={india ? 'Decides CGST + SGST or IGST' : 'Optional'}>
            <Picker value={state} onChange={(v) => setState(v || '')} options={stateOptions} placeholder={`Choose ${country.region.toLowerCase()}`} title={country.region} creatable clearable testId="company-state" />
          </Field>
          <div className="section-label" style={{ margin: 0 }}>
            What kind of business?
          </div>
          <p className="small muted" style={{ margin: 0 }}>
            Its 4 main documents come first. All others stay one tap away.
          </p>
          <div className="business-grid">
            {SETUP_BUSINESS_TYPES.map((b) => (
              <button key={b.id} type="button" className={`business-option ${business === b.id ? 'active' : ''}`} onClick={() => setBusiness(b.id)} data-testid={`business-${b.id}`}>
                <Icon name={b.icon} size={18} />
                <span className="business-text">
                  <span>{b.label}</span>
                  <small className="business-docs">{b.types.map((t) => TYPE_MAP[t]?.short).join(' · ')}</small>
                </span>
              </button>
            ))}
          </div>
          <ImagePicker label="Logo (optional)" value={logo} onChange={setLogo} testId="setup-logo" />
        </div>
      )}
      {step === 2 && (
        <div className="form">
          <div>
            <h1>Pick an invoice template</h1>
            <p className="muted">You can change it any time — 6 more templates are in Settings → Documents.</p>
          </div>
          <div className="template-options">
            {FEATURED_TEMPLATES.map((t) => (
              <button type="button" key={t.id} className={`template-option ${style === t.id ? 'active' : ''}`} onClick={() => setStylePick(t.id)} data-testid={`template-${t.id}`}>
                <strong>{t.label}</strong>
                <span className="small muted">{t.description}</span>
              </button>
            ))}
          </div>
          <SamplePreview overrides={overrides} company={previewCompany} />
        </div>
      )}
      <div className="setup-actions">
        {step > 0 ? (
          <button className="btn" onClick={() => setStep((s) => s - 1)} disabled={busy}>
            Back
          </button>
        ) : (
          <span />
        )}
        {step < STEPS.length - 1 ? (
          <button className="btn btn-primary" onClick={next} data-testid="setup-next">
            Continue
          </button>
        ) : (
          <button className="btn btn-primary" onClick={finish} disabled={busy} data-testid="setup-save">
            {busy ? 'Saving…' : 'Start using DocGen'}
          </button>
        )}
      </div>
    </div>
  );
}
