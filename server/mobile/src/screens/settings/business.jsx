/** Settings → Company, Documents (template, copies, colours, what is printed) and Document Types. */

import { useMemo, useState } from 'react';
import { DOCUMENT_TYPES, TEMPLATES, getType } from '@desktop/config/documentTypes.js';
import TemplateCards from '@desktop/components/TemplateCards.jsx';
import { docSettingFieldsFor, resolveDocSettings } from '@desktop/config/defaults.js';
import { STATE_NAMES, stateCode } from '@desktop/config/states.js';
import { bankCodeLabel, countryOf, countryOptions, regionOptions } from '@desktop/config/countries.js';
import { saveCompany, saveDocSettings } from '@desktop/services/settingsService.js';
import { Field, Input, Picker, Segmented, Select, TextArea, Toggle, useUi } from '../../components/ui.jsx';
import { ImagePicker, SamplePreview } from '../../components/docs.jsx';
import { useApp } from '../../data.jsx';
import { SaveBar, useSettingsDraft } from './parts.jsx';

const EMPTY = {
  name: '', legal_name: '', trade_name: '', address: '', city: '', state: '', pin: '', country: 'India', phone: '', email: '', website: '', gstin: '',
  pan: '', vat_number: '', logo: '', stamp: '', signature: '', bank_name: '', account_holder: '', account_number: '', ifsc: '', swift: '', iban: '',
  branch: '', upi_id: '',
};
const stateOptions = STATE_NAMES.map((s) => ({ value: s, label: s, hint: stateCode(s) }));

export function CompanySection() {
  const { company, setCompany, settings } = useApp();
  const { toast } = useUi();
  const [c, setC] = useState({ ...EMPTY, ...(company || {}) });
  const [dirty, setDirty] = useState(false);
  const set = (patch) => {
    setC((x) => ({ ...x, ...patch }));
    setDirty(true);
  };
  const save = async () => {
    try {
      setCompany(await saveCompany(c));
      setDirty(false);
      toast('Company details saved');
    } catch (e) {
      toast(e.message, 'bad');
    }
  };
  const country = countryOf(c);
  const india = country.code === 'IN';
  return (
    <>
      <div className="page form" data-testid="settings-company">
        <p className="muted small" style={{ margin: 0 }}>
          These details appear on every document.
        </p>
        <div className="image-row">
          <ImagePicker label="Logo" value={c.logo} onChange={(v) => set({ logo: v })} testId="logo-pick" />
          <ImagePicker label="Signature" value={c.signature} onChange={(v) => set({ signature: v })} testId="signature-pick" />
          <ImagePicker label="Stamp" value={c.stamp} onChange={(v) => set({ stamp: v })} testId="stamp-pick" />
        </div>
        <Field label="Company name" required>
          <Input placeholder="e.g. Sharma Furniture Works" value={c.name} onChange={(v) => set({ name: v })} data-testid="company-name" />
        </Field>
        <div className="grid-2">
          <Field label="Legal name">
            <Input placeholder="Registered name, if different" value={c.legal_name} onChange={(v) => set({ legal_name: v })} />
          </Field>
          <Field label="Trade name">
            <Input placeholder="Brand / trade name, if any" value={c.trade_name} onChange={(v) => set({ trade_name: v })} />
          </Field>
        </div>
        <Field label="Address">
          <TextArea placeholder="Building, street, area" rows={2} value={c.address} onChange={(v) => set({ address: v })} data-testid="company-address" />
        </Field>
        <div className="grid-2">
          <Field label="City">
            <Input placeholder="e.g. Bengaluru" value={c.city} onChange={(v) => set({ city: v })} />
          </Field>
          <Field label={india ? 'PIN code' : country.postal}>
            <Input placeholder={india ? 'e.g. 560058' : ''} value={c.pin} onChange={(v) => set({ pin: v })} inputMode="numeric" />
          </Field>
        </div>
        <Field label={country.region} hint={settings.taxSystem === 'GST' ? 'Decides CGST + SGST or IGST automatically' : ''}>
          <Picker value={c.state} onChange={(v) => set({ state: v || '' })} options={india ? stateOptions : regionOptions(country)} placeholder={`Choose ${country.region.toLowerCase()}`} title={country.region} creatable clearable testId="company-state" />
        </Field>
        <div className="grid-2">
          <Field label="Country">
            <Picker value={c.country} onChange={(v) => set({ country: v || '' })} options={countryOptions()} title="Country" creatable clearable testId="company-country" />
          </Field>
          <Field label="Phone">
            <Input placeholder="e.g. 98450 12345" type="tel" value={c.phone} onChange={(v) => set({ phone: v })} data-testid="company-phone" />
          </Field>
        </div>
        <Field label="Email">
          <Input placeholder="e.g. sales@yourcompany.in" type="email" value={c.email} onChange={(v) => set({ email: v })} autoCapitalize="none" />
        </Field>
        <Field label="Website">
          <Input placeholder="e.g. www.yourcompany.in" value={c.website} onChange={(v) => set({ website: v })} autoCapitalize="none" />
        </Field>
        {(india || c.gstin || c.pan) && (
        <div className="grid-2">
          <Field label="GSTIN">
            <Input placeholder="e.g. 29AAACS1234K1Z9" value={c.gstin} onChange={(v) => set({ gstin: v.toUpperCase() })} maxLength={15} data-testid="company-gstin" />
          </Field>
          <Field label="PAN">
            <Input placeholder="e.g. AAACS1234K" value={c.pan} onChange={(v) => set({ pan: v.toUpperCase() })} maxLength={10} />
          </Field>
        </div>
        )}
        <Field label={india ? 'VAT number' : country.taxId}>
          <Input placeholder={india ? 'e.g. 100123456700003' : 'Printed on your documents'} value={c.vat_number} onChange={(v) => set({ vat_number: v })} data-testid="company-taxno" />
        </Field>

        <div className="section-label">{india ? 'Bank details & UPI' : 'Bank details'}</div>
        {(india || c.upi_id) && (
          <Field label="UPI ID" hint="For the UPI payment QR code on invoices">
            <Input value={c.upi_id} onChange={(v) => set({ upi_id: v })} placeholder="yourname@okhdfcbank" autoCapitalize="none" data-testid="company-upi" />
          </Field>
        )}
        <div className="grid-2">
          <Field label="Bank name">
            <Input placeholder="e.g. State Bank of India" value={c.bank_name} onChange={(v) => set({ bank_name: v })} data-testid="company-bank-name" />
          </Field>
          <Field label="Branch">
            <Input placeholder="e.g. Peenya Industrial Area" value={c.branch} onChange={(v) => set({ branch: v })} />
          </Field>
        </div>
        <Field label="Account holder">
          <Input placeholder="Name on the bank account" value={c.account_holder} onChange={(v) => set({ account_holder: v })} />
        </Field>
        <div className="grid-2">
          <Field label="Account number">
            <Input placeholder="e.g. 38291045671" value={c.account_number} onChange={(v) => set({ account_number: v })} inputMode="numeric" data-testid="company-account-number" />
          </Field>
          <Field label={bankCodeLabel(c)}>
            <Input placeholder={india ? 'e.g. SBIN0001234' : ''} value={c.ifsc} onChange={(v) => set({ ifsc: v.toUpperCase() })} maxLength={india ? 11 : 20} data-testid="company-ifsc" />
          </Field>
          <Field label="SWIFT">
            <Input placeholder="e.g. SBININBB" value={c.swift} onChange={(v) => set({ swift: v.toUpperCase() })} />
          </Field>
          <Field label="IBAN">
            <Input placeholder="For international payments" value={c.iban} onChange={(v) => set({ iban: v.toUpperCase() })} />
          </Field>
        </div>
      </div>
      <SaveBar dirty={dirty} onSave={save} />
    </>
  );
}

const ACCENTS = ['#1f4fd8', '#0f766e', '#7c3aed', '#b91c1c', '#c2410c', '#111827'];

export function DocumentsSection() {
  const { draft, set, dirty, save } = useSettingsDraft([
    'documentStyle', 'documentAccent', 'showBank', 'showHsn', 'showCustomerTaxId', 'showShippingAddress', 'showAmountInWords', 'showSignature', 'showStamp', 'autoRoundOff',
    'defaultPaymentTerms', 'qrContent', 'qrCustomText', 'footerText', 'declaration', 'jurisdiction', 'documentCopies', 'issueOnSave', 'thermalPaper',
  ]);
  const overrides = useMemo(() => ({ ...draft }), [draft]);
  return (
    <>
      <div className="page form" data-testid="settings-documents">
        <p className="muted small" style={{ margin: 0 }}>
          Defaults for every document. Document Types can change them for one type.
        </p>
        <Field label="Template" hint="Only changes the look — your documents and data are never modified">
          <TemplateCards value={draft.documentStyle} onChange={(id) => set({ documentStyle: id })} optionClass="template-option" />
        </Field>
        <SamplePreview overrides={overrides} />
        <Toggle checked={!!draft.issueOnSave} onChange={(v) => set({ issueOnSave: v })} label="Issue on save" hint="New bills, quotations and orders are saved as Issued instead of Draft — a bill paid in full on saving becomes Paid at once" data-testid="issue-on-save" />
        <Field label="Number of copies" hint="Printed / saved as PDF. GST invoices are labelled Original for Recipient, Duplicate for Transporter, Triplicate for Supplier.">
          <Segmented
            value={String(draft.documentCopies || 1)}
            onChange={(v) => set({ documentCopies: Number(v) })}
            options={[
              { value: '1', label: 'Single' },
              { value: '2', label: 'Double' },
              { value: '3', label: 'Triple' },
              { value: '4', label: '4' },
            ]}
            testId="copies"
          />
        </Field>
        <Field label="Thermal receipt paper" hint="For Receipt: a small bill on a 58 mm or 80 mm roll printer">
          <Segmented
            value={String(draft.thermalPaper || '58')}
            onChange={(v) => set({ thermalPaper: v })}
            options={[
              { value: '58', label: '58 mm' },
              { value: '80', label: '80 mm' },
            ]}
            testId="thermal-paper"
          />
        </Field>
        <Field label="Accent colour">
          <div className="swatches">
            {ACCENTS.map((c) => (
              <button key={c} type="button" className={`swatch ${draft.documentAccent === c ? 'active' : ''}`} style={{ background: c }} onClick={() => set({ documentAccent: c })} aria-label={`Accent ${c}`} />
            ))}
            <input type="color" value={draft.documentAccent} onChange={(e) => set({ documentAccent: e.target.value })} aria-label="Custom colour" />
          </div>
        </Field>
        <div className="toggle-list">
          <Toggle checked={draft.showBank} onChange={(v) => set({ showBank: v })} label="Show bank details" />
          <Toggle checked={draft.showHsn} onChange={(v) => set({ showHsn: v })} label="Show HSN/SAC column" />
          <Toggle checked={draft.showCustomerTaxId} onChange={(v) => set({ showCustomerTaxId: v })} label="Show customer GSTIN / Tax ID" />
          <Toggle
            checked={!!draft.showShippingAddress}
            onChange={(v) => set({ showShippingAddress: v })}
            label="Show shipping address in bill"
            hint="New invoices start with Shipping address on; each invoice can switch it on or off"
            data-testid="setting-show-shipping"
          />
          <Toggle checked={draft.showAmountInWords} onChange={(v) => set({ showAmountInWords: v })} label="Show amount in words" />
          <Toggle checked={draft.showSignature} onChange={(v) => set({ showSignature: v })} label="Show signature block" />
          <Toggle checked={draft.showStamp} onChange={(v) => set({ showStamp: v })} label="Show company stamp" />
          <Toggle checked={draft.autoRoundOff} onChange={(v) => set({ autoRoundOff: v })} label="Round off totals to whole amounts" hint="Applies to new documents" />
        </div>
        <Field label="QR code content" hint="Turn the QR code on per document type under Document Types.">
          <Select
            value={draft.qrContent}
            onChange={(v) => set({ qrContent: v })}
            options={[
              { value: 'UPI', label: 'UPI payment (uses your UPI ID)' },
              { value: 'DOCUMENT', label: 'Document reference' },
              { value: 'CONTACT', label: 'Company contact details' },
              { value: 'CUSTOM', label: 'Custom text or link' },
            ]}
          />
        </Field>
        {draft.qrContent === 'CUSTOM' && (
          <Field label="QR custom text">
            <Input placeholder="e.g. https://www.yourcompany.in" value={draft.qrCustomText} onChange={(v) => set({ qrCustomText: v })} />
          </Field>
        )}
        <Field label="Default payment terms (invoices)">
          <TextArea placeholder="e.g. Payment due within 15 days of invoice date." rows={2} value={draft.defaultPaymentTerms} onChange={(v) => set({ defaultPaymentTerms: v })} />
        </Field>
        <Field label="Declaration (tax invoices)">
          <TextArea placeholder="e.g. We declare that this invoice shows the actual price…" rows={3} value={draft.declaration} onChange={(v) => set({ declaration: v })} />
        </Field>
        <Field label="Jurisdiction" hint='"Mumbai" prints "SUBJECT TO MUMBAI JURISDICTION"'>
          <Input placeholder="e.g. Bengaluru" value={draft.jurisdiction} onChange={(v) => set({ jurisdiction: v })} maxLength={60} />
        </Field>
        <Field label="Footer text">
          <Input placeholder="e.g. This is a computer-generated document." value={draft.footerText} onChange={(v) => set({ footerText: v })} />
        </Field>
      </div>
      <SaveBar dirty={dirty} onSave={save} />
    </>
  );
}

/** Per-type overrides (Invoice, Quotation, Challan …): title, template, what is shown, default days, notes and terms. */
export function DocumentTypesSection() {
  const { settings, docSettings, setDocSettings } = useApp();
  const { toast } = useUi();
  const [typeId, setTypeId] = useState('TAX_INVOICE');
  const [draft, setDraft] = useState(() => resolveDocSettings('TAX_INVOICE', settings, docSettings));
  const [dirty, setDirty] = useState(false);
  const type = getType(typeId);
  const choose = (id) => {
    setTypeId(id);
    setDraft(resolveDocSettings(id, settings, docSettings));
    setDirty(false);
  };
  const set = (patch) => {
    setDraft((d) => ({ ...d, ...patch }));
    setDirty(true);
  };
  const save = async () => {
    // Only what differs from the defaults is stored, so later global changes keep applying.
    const base = resolveDocSettings(typeId, settings, {});
    const overrides = Object.fromEntries(Object.entries(draft).filter(([k, v]) => base[k] !== v));
    try {
      await saveDocSettings(typeId, overrides);
      setDocSettings({ ...docSettings, [typeId]: overrides });
      setDirty(false);
      toast(`${type.label} settings saved`);
    } catch (e) {
      toast(e.message, 'bad');
    }
  };
  const reset = async () => {
    await saveDocSettings(typeId, {});
    const next = { ...docSettings, [typeId]: {} };
    setDocSettings(next);
    setDraft(resolveDocSettings(typeId, settings, next));
    setDirty(false);
    toast('Restored defaults');
  };
  const fields = docSettingFieldsFor(type);
  return (
    <>
      <div className="page form" data-testid="settings-types">
        <Field label="Document type">
          <Picker value={typeId} onChange={(v) => v && choose(v)} options={DOCUMENT_TYPES.map((t) => ({ value: t.id, label: t.label }))} title="Document type" testId="type-choose" />
        </Field>
        <Field label="Template">
          <Select
            value={draft.template}
            onChange={(v) => set({ template: v })}
            options={TEMPLATES.map((t) => ({ value: t.id, label: t.id === (settings.documentStyle || 'tally-pro') ? `${t.label} (default)` : t.label }))}
            data-testid="type-template"
          />
        </Field>
        {fields
          .filter((f) => f.type === 'select')
          .map((f) => (
            <Field key={f.key} label={f.label}>
              <Select value={draft[f.key]} onChange={(v) => set({ [f.key]: v })} options={f.options} data-testid={`type-${f.key}`} />
            </Field>
          ))}
        {fields
          .filter((f) => f.type === 'text' || f.type === 'number')
          .map((f) => (
            <Field key={f.key} label={f.label}>
              <Input
                type={f.type === 'number' ? 'number' : 'text'}
                min="0"
                placeholder={f.placeholder || (f.type === 'number' ? 'e.g. 15' : '')}
                value={draft[f.key] ?? ''}
                onChange={(v) => set({ [f.key]: f.type === 'number' ? Math.max(0, parseInt(v || '0', 10)) : v })}
                data-testid={`type-${f.key}`}
              />
            </Field>
          ))}
        <div className="toggle-list">
          {fields
            .filter((f) => f.type === 'bool')
            .map((f) => (
              <Toggle key={f.key} checked={draft[f.key]} onChange={(v) => set({ [f.key]: v })} label={f.label} data-testid={`type-${f.key}`} />
            ))}
        </div>
        {fields
          .filter((f) => f.type === 'textarea')
          .map((f) => (
            <Field key={f.key} label={f.label}>
              <TextArea rows={f.key === 'terms' ? 6 : 3} value={draft[f.key] ?? ''} onChange={(v) => set({ [f.key]: v })} placeholder={f.placeholder} data-testid={`type-${f.key}`} />
            </Field>
          ))}
        <button className="btn btn-ghost" onClick={reset}>
          Restore defaults
        </button>
      </div>
      <SaveBar dirty={dirty} onSave={save} />
    </>
  );
}
