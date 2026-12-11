/** First start after activation: company → business type & currency → tax name → template (+ live sample). Same choices as the desktop setup. */

import { useMemo, useState } from 'react';
import { CURRENCY_PRESETS, STANDARD_TAX_RATE, TAX_CHOICES, countryDefaults, taxSettingsFor } from '@desktop/config/defaults.js';
import { COUNTRY_BY_NAME, countryOptions, regionOptions } from '@desktop/config/countries.js';
import { BUSINESS_TYPES } from '@desktop/config/documentTypes.js';
import TemplateCards from '@desktop/components/TemplateCards.jsx';
import { STATE_NAMES, isValidGstin, stateCode, stateFromGstin } from '@desktop/config/states.js';
import { saveCompany, saveSettings } from '@desktop/services/settingsService.js';
import TutorialButton from '@desktop/components/TutorialButton.jsx';
import Icon from '../components/Icon.jsx';
import { Field, Input, Picker, useUi } from '../components/ui.jsx';
import { ImagePicker, SamplePreview } from '../components/docs.jsx';
import { useApp } from '../data.jsx';

const indiaStates = STATE_NAMES.map((s) => ({ value: s, label: s, hint: stateCode(s) }));
const currencyOptions = CURRENCY_PRESETS.map((c) => ({ value: c.code, label: `${c.code} — ${c.name}`, hint: c.symbol.trim() }));
const STEPS = ['Company', 'Business', 'Tax', 'Template'];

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
  const [taxPick, setTaxPick] = useState(null); // null = suggested from the currency
  const [taxName, setTaxName] = useState('');
  const [taxRate, setTaxRate] = useState(null); // null = the currency's usual rate
  const [stylePick, setStylePick] = useState(null); // null = suggested from the tax (Professional for GST, Modern otherwise)
  const [busy, setBusy] = useState(false);
  const country = COUNTRY_BY_NAME[countryName] || COUNTRY_BY_NAME.India;
  const india = country.code === 'IN';
  const tax = taxPick || country.tax;
  // The country's usual rate while its own currency is chosen; else the currency's.
  const rate = taxRate ?? (currency === country.currency ? country.rate : STANDARD_TAX_RATE[currency]) ?? '';
  const stateOptions = india ? indiaStates : regionOptions(country);
  /** A new country pre-fills currency, tax and rate (each can still be changed in the next steps). */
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
    const t = taxSettingsFor(tax, { name: taxName, rate });
    return { ...t, documentStyle: stylePick || t.documentStyle };
  }, [tax, taxName, rate, stylePick]);
  const style = taxSettings.documentStyle;
  const overrides = useMemo(() => ({ ...taxSettings, baseCurrency: currency, currencies: [{ ...(CURRENCY_PRESETS.find((c) => c.code === currency) || CURRENCY_PRESETS[0]), rate: '1' }] }), [taxSettings, currency]);
  const previewCompany = useMemo(() => ({ name: name.trim() || 'Your Company', state, gstin, logo }), [name, state, gstin, logo]);

  const next = () => {
    if (step === 0 && !name.trim()) return toast('Please enter your company name.', 'bad');
    if (step === 0 && india && gstin && !isValidGstin(gstin)) return toast('The GSTIN should be 15 characters, e.g. 27AAPFU0939F1ZV. Leave it empty if you are not registered.', 'bad');
    if (step === 2 && tax === 'OTHER' && !taxName.trim()) return toast('Please type the tax name printed on your documents, e.g. TVA.', 'bad');
    return setStep((s) => s + 1);
  };

  const finish = async () => {
    if (tax === 'OTHER' && !taxName.trim()) return toast('Please type the tax name printed on your documents, e.g. TVA.', 'bad');
    setBusy(true);
    try {
      const preset = CURRENCY_PRESETS.find((c) => c.code === currency) || CURRENCY_PRESETS[0];
      await saveCompany({ name: name.trim(), state, gstin: india ? gstin : '', vat_number: india ? '' : taxNo.trim(), logo, currency, country: country.code === 'XX' ? '' : country.name });
      await saveSettings({
        baseCurrency: currency,
        currencies: [{ ...preset, rate: '1' }],
        dateFormat: country.dateFormat,
        fiscalYearStartMonth: country.fy,
        businessType: business,
        visibleDocTypes: BUSINESS_TYPES.find((b) => b.id === business)?.types,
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
            <h1>Your business</h1>
            <p className="muted">Printed at the top of every document. Address and bank details can be added later in Settings.</p>
          </div>
          <Field label="Company name" required>
            <Input value={name} onChange={setName} placeholder="e.g. Sharma Furniture Works" data-testid="company-name" />
          </Field>
          <Field label="Country" hint="Sets the currency, tax and date format — all can be changed">
            <Picker value={countryName} onChange={pickCountry} options={countryOptions()} title="Country" testId="setup-country" />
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
          <ImagePicker label="Logo (optional)" value={logo} onChange={setLogo} testId="setup-logo" />
        </div>
      )}
      {step === 1 && (
        <div className="form">
          <div>
            <h1>What kind of business is it?</h1>
            <p className="muted">DocGen shows the documents you need first. All document types stay available.</p>
          </div>
          <div className="business-grid">
            {BUSINESS_TYPES.map((b) => (
              <button key={b.id} className={`business-option ${business === b.id ? 'active' : ''}`} onClick={() => setBusiness(b.id)} data-testid={`business-${b.id}`}>
                <Icon name={b.icon} size={18} />
                <span>{b.label}</span>
              </button>
            ))}
          </div>
          <Field label="Currency">
            <Picker value={currency} onChange={(v) => v && setCurrency(v)} options={currencyOptions} title="Currency" testId="setup-currency" />
          </Field>
        </div>
      )}
      {step === 2 && (
        <div className="form">
          <div>
            <h1>Which tax do you charge?</h1>
            <p className="muted">Its name is printed on your invoices and in the tax columns. You can change it later in Settings → Tax.</p>
          </div>
          <div className="template-options tax-options">
            {TAX_CHOICES.map((c) => (
              <button key={c.id} className={`template-option ${tax === c.id ? 'active' : ''}`} onClick={() => setTaxPick(c.id)} data-testid={`tax-${c.id}`}>
                <strong>{c.title}</strong>
                <span className="small muted">{c.description}</span>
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
        </div>
      )}
      {step === 3 && (
        <div className="form">
          <div>
            <h1>Pick an invoice template</h1>
            <p className="muted">You can change it any time, even for a single document.</p>
          </div>
          <TemplateCards value={style} onChange={setStylePick} testPrefix="template" optionClass="template-option" />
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
