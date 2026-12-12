import { useMemo, useState } from 'react';
import Icon from '../../components/Icon.jsx';
import SearchSelect from '../../components/SearchSelect.jsx';
import { Field, TextInput } from '../../components/Form.jsx';
import { CURRENCY_PRESETS, STANDARD_TAX_RATE, TAX_CHOICES, countryDefaults, taxSettingsFor } from '../../config/defaults.js';
import { COUNTRY_BY_NAME, POPULAR_COUNTRIES, countryOptions, fiscalYearLabel, regionOptions } from '../../config/countries.js';
import { SETUP_BUSINESS_TYPES, TYPE_MAP } from '../../config/documentTypes.js';
import { FEATURED_TEMPLATES } from '../../config/documentTypes.js';
import { STATE_NAMES, isValidGstin, stateCode, stateFromGstin } from '../../config/states.js';
import { APP_CONFIG } from '../../config/appConfig.js';
import { saveCompany, saveSettings } from '../../services/settingsService.js';
import { loadDemoData } from '../../services/demoService.js';
import { useAppData } from '../../hooks/useAppData.jsx';
import { useToast } from '../../hooks/useUi.jsx';
import { ImagePicker } from '../settings/CompanySettings.jsx';
import { StylePreview } from '../settings/DocumentSettings.jsx';
import ActivationOptions from '../license/ActivationOptions.jsx';
import BrandName from '../../components/BrandName.jsx';
import TutorialButton from '../../components/TutorialButton.jsx';

const STEPS = ['Country', 'Business', 'Template', 'Activate'];
const indiaStates = STATE_NAMES.map((s) => ({ value: s, label: s, hint: stateCode(s) }));
const currencyOptions = CURRENCY_PRESETS.map((c) => ({ value: c.code, label: `${c.code} — ${c.name}`, hint: c.symbol.trim() }));
const TAX_SHORT = { GST: 'CGST + SGST / IGST', VAT: 'One rate per item', SALES_TAX: 'One rate per item', OTHER: 'One rate per item', NONE: 'No tax columns' };

/**
 * First start, in four short steps:
 *   1. Country — quick picks or search; it sets the tax, currency, dates and financial year (shown in one line,
 *      "Change" opens the tax and currency for anyone who needs something else).
 *   2. Business — name, tax number, state and what kind of business (its four main document types).
 *   3. Template — the four featured templates with a live sample (all ten stay in Settings → Documents).
 *   4. Activate — or continue with the 15-day free trial.
 */
export default function SetupWizard() {
  const { reload } = useAppData();
  const toast = useToast();
  const [step, setStep] = useState(0);
  const [name, setName] = useState('');
  const [state, setState] = useState('');
  const [gstin, setGstin] = useState('');
  const [logo, setLogo] = useState('');
  const [countryName, setCountryName] = useState('India');
  const [taxNo, setTaxNo] = useState('');
  const [currency, setCurrency] = useState('INR');
  const [business, setBusiness] = useState('trading');
  const [taxPick, setTaxPick] = useState(null); // null = the country's tax
  const [taxName, setTaxName] = useState('');
  const [taxRate, setTaxRate] = useState(null); // null = the country's standard rate
  const [custom, setCustom] = useState(false); // "Change tax or currency" open
  const [stylePick, setStylePick] = useState(null); // null = suggested from the tax (Professional for GST, Modern otherwise)
  const [demo, setDemo] = useState(false);
  const [busy, setBusy] = useState(false);
  const country = COUNTRY_BY_NAME[countryName] || COUNTRY_BY_NAME.India;
  const india = country.code === 'IN';
  const preset = countryDefaults(country);
  const tax = taxPick || preset.tax;
  const ownCurrency = currency === country.currency;
  // The country's usual rate while its own currency is chosen; else the currency's.
  const rate = taxRate ?? (ownCurrency ? country.rate : STANDARD_TAX_RATE[currency]) ?? '';
  const stateOptions = india ? indiaStates : regionOptions(country);
  const businessTypes = SETUP_BUSINESS_TYPES;

  /** A new country sets currency, tax and rate (each can still be changed with "Change"). */
  const pickCountry = (next) => {
    if (!next || next === countryName) return;
    const c = COUNTRY_BY_NAME[next];
    setCountryName(next);
    setCurrency(countryDefaults(c).currency);
    setTaxPick(null);
    setTaxRate(null);
    setTaxName(c.tax === 'OTHER' ? c.taxName : '');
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
  const styleOverrides = useMemo(() => ({ ...taxSettings, baseCurrency: currency, currencies: [{ ...cur, rate: '1' }] }), [taxSettings, currency, cur]);
  const previewCompany = useMemo(() => ({ name: name.trim() || 'Your Company', state, gstin, logo }), [name, state, gstin, logo]);
  const taxTitle = tax === 'GST' ? 'GST' : tax === 'NONE' ? 'No tax' : taxSettings.taxLabel;

  const onGstin = (v) => {
    const g = v.toUpperCase().replace(/\s/g, '');
    setGstin(g);
    const s = stateFromGstin(g);
    if (s && !state) setState(s);
  };

  /** Save company and preferences (everything except `setupComplete`). */
  const persist = async () => {
    await saveCompany({ name: name.trim(), state, gstin: india ? gstin : '', vat_number: india ? '' : taxNo.trim(), logo, currency, country: country.code === 'XX' ? '' : country.name });
    await saveSettings({
      baseCurrency: currency,
      currencies: [{ ...cur, rate: '1' }],
      dateFormat: country.dateFormat,
      fiscalYearStartMonth: country.fy,
      businessType: business,
      visibleDocTypes: businessTypes.find((b) => b.id === business)?.types,
      ...taxSettings,
    });
    if (demo) {
      const data = await reload();
      if (data) await loadDemoData({ settings: data.settings, company: data.company, docSettings: data.docSettings });
    }
  };

  const next = async () => {
    if (step === 0 && tax === 'OTHER' && !taxName.trim()) {
      setCustom(true);
      toast.error('Please type the tax name printed on your documents, e.g. TVA.');
      return;
    }
    if (step === 1 && !name.trim()) {
      toast.error('Please enter your company name.');
      return;
    }
    if (step === 1 && india && gstin && !isValidGstin(gstin)) {
      toast.error('The GSTIN should be 15 characters, e.g. 27AAPFU0939F1ZV. Leave it empty if you are not registered.');
      return;
    }
    if (step === 2) {
      setBusy(true);
      try {
        await persist();
      } catch (e) {
        toast.error(e.message);
        setBusy(false);
        return;
      }
      setBusy(false);
    }
    setStep((s) => Math.min(STEPS.length - 1, s + 1));
  };

  const complete = async () => {
    setBusy(true);
    try {
      await saveSettings({ setupComplete: true });
      window.location.hash = '#/dashboard';
      await reload();
    } catch (e) {
      toast.error(e.message);
      setBusy(false);
    }
  };

  return (
    <div className="setup">
      <div className={`setup-card ${step === 2 ? 'wide' : ''} ${step === 3 ? 'wide' : ''}`} data-keynav>
        <div className="setup-top">
          <ol className="setup-stepper" aria-label="Setup progress">
            {STEPS.map((s, i) => (
              <li key={s} className={`${i === step ? 'active' : ''} ${i < step ? 'done' : ''}`} aria-current={i === step ? 'step' : undefined}>
                <span className="setup-stepper-n">{i < step ? <Icon name="check" size={12} /> : i + 1}</span>
                <span className="setup-stepper-label">{s}</span>
              </li>
            ))}
          </ol>
          <TutorialButton onError={(e) => toast.error(e.message)} />
        </div>

        {step === 0 && (
          <div className="setup-body" data-testid="setup-country-step">
            <div className="setup-welcome">
              <img className="setup-logo-img small" src={APP_CONFIG.iconUrl} alt="" />
              <div>
                <h1>
                  Welcome to <BrandName />
                </h1>
                <p className="muted">GST & VAT invoices, quotations and business documents — offline, on this computer. Setup takes a minute.</p>
              </div>
            </div>
            <h2 className="setup-q">Where is your business?</h2>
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
              <SearchSelect value={countryName} onChange={pickCountry} options={countryOptions()} testId="setup-country" />
            </Field>
            <div className="country-summary" data-testid="country-summary">
              <span className="country-fact">
                <Icon name="receipt" size={14} /> <strong>{taxTitle}</strong>
                <span className="muted">{TAX_SHORT[tax]}</span>
                {taxSettings.taxSystem === 'VAT' && rate !== '' && <span className="muted">· {rate}%</span>}
              </span>
              <span className="country-fact">
                <Icon name="wallet" size={14} /> <strong>{cur.symbol.trim()}</strong> {currency}
              </span>
              <span className="country-fact">
                <Icon name="calendar" size={14} /> {country.dateFormat} · {fiscalYearLabel(country.fy)}
              </span>
              <button type="button" className="link country-change" onClick={() => setCustom((v) => !v)} aria-expanded={custom} data-testid="setup-change-tax">
                {custom ? 'Done' : 'Change'}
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
                      title={c.description}
                      data-testid={`tax-${c.id}`}
                    >
                      {c.title}
                    </button>
                  ))}
                </div>
                <div className="grid-3">
                  {tax === 'OTHER' && (
                    <Field label="Tax name" required>
                      <TextInput value={taxName} onChange={setTaxName} maxLength={20} placeholder="e.g. TVA" data-testid="setup-tax-name" />
                    </Field>
                  )}
                  {taxSettings.taxSystem === 'VAT' && (
                    <Field label="Standard rate (%)">
                      <TextInput value={rate} onChange={(v) => setTaxRate(v.replace(/[^\d.]/g, ''))} maxLength={6} placeholder="e.g. 5" data-testid="setup-tax-rate" />
                    </Field>
                  )}
                  <Field label="Currency">
                    <SearchSelect value={currency} onChange={(v) => v && setCurrency(v)} options={currencyOptions} testId="setup-currency" />
                  </Field>
                </div>
              </div>
            )}
          </div>
        )}

        {step === 1 && (
          <div className="setup-body">
            <h2>Your business</h2>
            <div className="grid-2">
              <Field label="Company name" required className="span-2">
                <TextInput value={name} onChange={setName} autoFocus placeholder="e.g. Sharma Furniture Works" data-testid="setup-company" />
              </Field>
              {india ? (
                <Field label="GSTIN (optional)">
                  <TextInput value={gstin} onChange={onGstin} maxLength={15} placeholder="27AAPFU0939F1ZV" data-testid="setup-gstin" />
                </Field>
              ) : (
                <Field label={`${country.taxId} (optional)`}>
                  <TextInput value={taxNo} onChange={setTaxNo} maxLength={40} placeholder="Printed on your invoices" data-testid="setup-taxno" />
                </Field>
              )}
              <Field label={country.region} hint={india ? 'Decides CGST+SGST or IGST' : 'Optional'}>
                <SearchSelect value={state} onChange={(v) => setState(v || '')} options={stateOptions} placeholder={`Choose or type ${country.region.toLowerCase()}`} creatable clearable testId="setup-state" />
              </Field>
            </div>
            <div className="setup-q-row">
              <h3 className="setup-q small">What kind of business?</h3>
              <span className="muted small">Its 4 main documents come first. All others stay one click away.</span>
            </div>
            <div className="business-grid">
              {businessTypes.map((b) => (
                <button key={b.id} type="button" className={`business-option ${business === b.id ? 'active' : ''}`} onClick={() => setBusiness(b.id)} data-testid={`business-${b.id}`}>
                  <Icon name={b.icon} size={18} />
                  <span className="business-text">
                    <span>{b.label}</span>
                    <small className="business-docs">{b.types.map((t) => TYPE_MAP[t]?.short).join(' · ')}</small>
                  </span>
                </button>
              ))}
            </div>
            <ImagePicker label="Logo (optional)" value={logo} onChange={setLogo} hint="PNG or JPG, up to 2 MB" />
          </div>
        )}

        {step === 2 && (
          <div className="setup-body">
            <h2>Pick an invoice template</h2>
            <p className="muted">You can change it any time — 6 more templates are in Settings → Documents.</p>
            <div className="setup-template-row">
              <div className="template-options compact one-col">
                {FEATURED_TEMPLATES.map((t) => (
                  <button type="button" key={t.id} className={`style-option ${style === t.id ? 'active' : ''}`} onClick={() => setStylePick(t.id)} data-testid={`template-${t.id}`}>
                    <strong>{t.label}</strong>
                    <span className="muted small">{t.description}</span>
                  </button>
                ))}
                <label className="check">
                  <input type="checkbox" checked={demo} onChange={(e) => setDemo(e.target.checked)} />
                  <span>Add sample data to explore (can be removed later)</span>
                </label>
              </div>
              <div className="setup-preview">
                <StylePreview overrides={styleOverrides} company={previewCompany} />
              </div>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="setup-body">
            <h2>Activate DocGen</h2>
            <ActivationOptions onDone={complete} onSkip={complete} />
          </div>
        )}

        <div className="setup-actions">
          {step > 0 ? (
            <button className="btn btn-ghost" onClick={() => setStep((s) => s - 1)} disabled={busy}>
              Back
            </button>
          ) : (
            <span />
          )}
          {step < STEPS.length - 1 && (
            <button className="btn btn-primary" onClick={next} disabled={busy} data-testid="setup-next" data-keynav-submit>
              {step === 0 ? 'Get started' : busy ? 'Saving…' : 'Continue'} <Icon name="arrowRight" size={16} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
