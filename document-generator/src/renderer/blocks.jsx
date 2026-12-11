/**
 * Reusable building blocks of a printed document. Every document type is
 * rendered from these components; what is shown is decided by the resolved
 * per-type settings (`settings.doc`) and the document type definition.
 *
 * All text is rendered through React (escaped); no raw HTML is ever injected.
 */

import { shipToOf } from '../config/shipping.js';
import { bankCodeLabel, vatNumberLabel } from '../config/countries.js';
import { formatMoney, formatQty, formatRate } from '../utils/format.js';
import { formatDate } from '../utils/dates.js';
import { amountInWords } from '../utils/numberToWords.js';
import { dec, div, isZero, toPlain } from '../utils/decimal.js';
import { chargeLines } from '../utils/calc.js';
import { EXTRA_FIELDS } from '../config/documentTypes.js';
import { stateCode } from '../config/states.js';

const lines = (...parts) => parts.filter((p) => p && String(p).trim()).join('\n');

/** "Maharashtra, Code: 27" (GST state code when known). */
export const stateLine = (state) => {
  if (!state) return '';
  const code = stateCode(state);
  return code ? `${state}, Code: ${code}` : state;
};

/** Filled "additional details" of a document as [label, value] pairs. */
/** Proof of Delivery fields printed in the acknowledgement box, not among the document details. */
export const POD_FIELDS = ['deliveredAt', 'receivedBy', 'receiverContact', 'deliveryCondition'];

export function extraDetails(doc, type, dateFormat) {
  const meta = doc.meta || {};
  return type.optional
    .filter((k) => k !== 'reverseCharge' && !POD_FIELDS.includes(k) && meta[k] && String(meta[k]).trim())
    .map((k) => [EXTRA_FIELDS[k]?.label || k, EXTRA_FIELDS[k]?.type === 'date' ? formatDate(meta[k], dateFormat) : meta[k]]);
}

export const isCancelledDoc = (doc) => doc.status === 'CANCELLED' || doc.status === 'VOID';

/** Large diagonal CANCELLED mark over the page (screen and print). */
export function CancelledMark({ doc }) {
  if (!isCancelledDoc(doc)) return null;
  return (
    <div className="doc-watermark" aria-hidden="true">
      {doc.status === 'VOID' ? 'VOID' : 'CANCELLED'}
    </div>
  );
}

export function CompanyBlock({ company }) {
  const cityLine = [company.city, company.state, company.pin].filter(Boolean).join(', ');
  const contact = [company.phone && `Ph: ${company.phone}`, company.email].filter(Boolean).join('  |  ');
  const ids = [
    company.gstin && `GSTIN: ${company.gstin}`,
    company.pan && `PAN: ${company.pan}`,
    company.vat_number && `${vatNumberLabel(company)}: ${company.vat_number}`,
  ].filter(Boolean);
  return (
    <div className="doc-company">
      <div className="doc-company-name">{company.name || 'Your Company'}</div>
      {company.legal_name && company.legal_name !== company.name && <div className="doc-company-legal">{company.legal_name}</div>}
      <div className="doc-pre">{lines(company.address, cityLine, company.country !== 'India' ? company.country : '')}</div>
      {contact && <div>{contact}</div>}
      {company.website && <div>{company.website}</div>}
      {ids.length > 0 && <div className="doc-ids">{ids.join('  |  ')}</div>}
      {company.gstin && company.state && <div>State Name: {stateLine(company.state)}</div>}
    </div>
  );
}

export function DocumentHeader({ company, title, doc }) {
  return (
    <header className="doc-header">
      <div className="doc-header-left">
        {company.logo && <img className="doc-logo" src={company.logo} alt="" />}
        <CompanyBlock company={company} />
      </div>
      <div className="doc-header-right">
        <div className="doc-title">{title}</div>
        {isCancelledDoc(doc) ? <div className="doc-stamp-status">{doc.status}</div> : null}
      </div>
    </header>
  );
}

export function PartyBlock({ doc, label, showTaxId }) {
  return (
    <div className="doc-party">
      <div className="doc-label">{label}</div>
      <div className="doc-party-name">{doc.party_name || '—'}</div>
      {doc.party_company && doc.party_company !== doc.party_name && <div>{doc.party_company}</div>}
      <div className="doc-pre">{doc.party_address}</div>
      {doc.party_phone && <div>Ph: {doc.party_phone}</div>}
      {doc.party_email && <div>{doc.party_email}</div>}
      {showTaxId && doc.party_gstin && <div className="doc-ids">GSTIN: {doc.party_gstin}</div>}
      {showTaxId && doc.party_tax_id && <div className="doc-ids">Tax ID: {doc.party_tax_id}</div>}
      {doc.party_state && <div>State: {stateLine(doc.party_state)}</div>}
    </div>
  );
}

/** Ship To (config/shipping.js): printed below the billing address when the document's switch is on. */
export function ShippingBlock({ doc, showTaxId }) {
  const ship = shipToOf(doc);
  if (!ship) return null;
  return (
    <div className="doc-party doc-ship" data-testid="doc-ship-to">
      <div className="doc-label">Ship To{ship.same ? '' : ' (Consignee)'}</div>
      <div className="doc-party-name">{ship.name || '—'}</div>
      {ship.company && ship.company !== ship.name && <div>{ship.company}</div>}
      {ship.address && <div className="doc-pre">{ship.address}</div>}
      {ship.phone && <div>Ph: {ship.phone}</div>}
      {showTaxId && ship.gstin && <div className="doc-ids">GSTIN: {ship.gstin}</div>}
      {ship.state && <div>State: {stateLine(ship.state)}</div>}
    </div>
  );
}

export function DocumentMeta({ doc, type, dateFormat, parent, baseCurrency }) {
  const rows = [
    [`${type.short} No.`, doc.document_number || 'Auto'],
    [type.dateLabel, formatDate(doc.issue_date, dateFormat)],
  ];
  if (type.dueLabel && doc.due_date) rows.push([type.dueLabel, formatDate(doc.due_date, dateFormat)]);
  if (doc.reference) rows.push(['Reference', doc.reference]);
  if (doc.place_of_supply) rows.push(['Place of Supply', stateLine(doc.place_of_supply)]);
  rows.push(...extraDetails(doc, type, dateFormat));
  if (doc.meta?.reverseCharge === 'Yes') rows.push(['Reverse Charge', 'Yes']);
  if (parent?.document_number) rows.push(['Created From', parent.document_number]);
  if (doc.currency && baseCurrency && doc.currency !== baseCurrency) {
    rows.push(['Currency', `${doc.currency} (1 ${doc.currency} = ${doc.exchange_rate} ${baseCurrency})`]);
  }
  return (
    <div className="doc-meta">
      {rows.map(([k, v]) => (
        <div className="doc-meta-row" key={k}>
          <span className="doc-meta-key">{k}</span>
          <span className="doc-meta-val">{v}</span>
        </div>
      ))}
    </div>
  );
}

/**
 * Item table. The optional props are used when the Modern template is laid out page by page (paging.js):
 * start (numbering offset), colWidths (fixed column widths so every page wraps alike), hideFoot, noEmptyRow, fill (height of
 * the empty ruled space that stretches the table to the foot of the page).
 */
export function ItemsTable({ items, doc, ds, start = 0, colWidths, hideFoot = false, noEmptyRow = false, fill = 0 }) {
  const money = (v) => formatMoney(v, { ...doc, currency_symbol: '' });
  const showTax = ds.showTax !== false && doc.tax_mode !== 'NONE';
  const showPrices = ds.showPrices !== false;
  const showDiscount = showPrices && items.some((i) => !isZero(i.discount_amount));
  const showHsn = ds.showHsn !== false && items.some((i) => i.hsn_sac);
  const showPackage = ds.showPackage && items.some((i) => i.package_info);
  return (
    <table className="doc-items" style={colWidths ? { tableLayout: 'fixed' } : undefined}>
      {colWidths && (
        <colgroup>
          {colWidths.map((w, i) => (
            <col key={i} style={{ width: w }} />
          ))}
        </colgroup>
      )}
      <thead>
        <tr>
          <th className="c-sn">#</th>
          <th className="c-item">Item &amp; Description</th>
          {showHsn && <th className="c-hsn">HSN/SAC</th>}
          <th className="c-num">Qty</th>
          {showPackage && <th className="c-pkg">Package</th>}
          {showPrices && <th className="c-num">Rate</th>}
          {showDiscount && <th className="c-num">Discount</th>}
          {showPrices && showTax && <th className="c-num">{doc.tax_label || 'Tax'} %</th>}
          {showPrices && showTax && <th className="c-num">Tax Amt</th>}
          {showPrices && <th className="c-num c-amt">Amount</th>}
        </tr>
      </thead>
      <tbody>
        {items.map((it, i) => (
          <tr key={it._key || it.id || i} className="doc-item-row">
            <td className="c-sn">{start + i + 1}</td>
            <td className="c-item">
              <div className="doc-item-name">{it.name}</div>
              {it.description && <div className="doc-item-desc">{it.description}</div>}
            </td>
            {showHsn && <td className="c-hsn">{it.hsn_sac}</td>}
            <td className="c-num">
              {formatQty(it.quantity)} {it.unit}
            </td>
            {showPackage && <td className="c-pkg">{it.package_info}</td>}
            {showPrices && <td className="c-num">{money(it.unit_price)}</td>}
            {showDiscount && (
              <td className="c-num">
                {isZero(it.discount_amount) ? '—' : money(it.discount_amount)}
                {it.discount_type === 'PERCENT' && !isZero(it.discount_value) && (
                  <div className="doc-sub">{formatRate(it.discount_value)}%</div>
                )}
              </td>
            )}
            {showPrices && showTax && <td className="c-num">{formatRate(it.tax_rate)}%</td>}
            {showPrices && showTax && <td className="c-num">{money(it.tax_amount)}</td>}
            {showPrices && <td className="c-num c-amt">{money(showTax ? it.total_amount : it.taxable_amount)}</td>}
          </tr>
        ))}
        {items.length === 0 && !noEmptyRow && (
          <tr>
            <td className="doc-empty-row" colSpan={10}>
              No items added yet
            </td>
          </tr>
        )}
        {fill > 0 && colWidths && (
          <tr className="doc-fill-row" style={{ height: fill }}>
            {colWidths.map((_, i) => (
              <td key={i} />
            ))}
          </tr>
        )}
      </tbody>
      {!showPrices && items.length > 0 && !hideFoot && (
        <tfoot>
          <tr>
            <td colSpan={showHsn ? 3 : 2} className="c-right">
              Total Quantity
            </td>
            <td className="c-num">{formatQty(items.reduce((a, it) => a + dec(it.quantity), 0n))}</td>
            {showPackage && <td />}
          </tr>
        </tfoot>
      )}
    </table>
  );
}

export function TaxSummary({ taxes, doc }) {
  if (!taxes?.length) return null;
  const money = (v) => formatMoney(v, { ...doc, currency_symbol: '' });
  const intra = doc.tax_mode === 'INTRA';
  const inter = doc.tax_mode === 'INTER';
  const half = (r) => toPlain(div(r, 2));
  return (
    <table className="doc-taxes">
      <thead>
        <tr>
          <th>{doc.tax_label || 'Tax'} Rate</th>
          <th className="c-num">Taxable Value</th>
          {intra && <th className="c-num">CGST</th>}
          {intra && <th className="c-num">SGST</th>}
          {inter && <th className="c-num">IGST</th>}
          <th className="c-num">Total Tax</th>
        </tr>
      </thead>
      <tbody>
        {taxes.map((t) => (
          <tr key={t.tax_rate}>
            <td>{formatRate(t.tax_rate)}%</td>
            <td className="c-num">{money(t.taxable_amount)}</td>
            {intra && (
              <td className="c-num">
                {money(t.cgst)} <span className="doc-sub-inline">@{half(t.tax_rate)}%</span>
              </td>
            )}
            {intra && (
              <td className="c-num">
                {money(t.sgst)} <span className="doc-sub-inline">@{half(t.tax_rate)}%</span>
              </td>
            )}
            {inter && <td className="c-num">{money(t.igst)}</td>}
            <td className="c-num">{money(t.tax_amount)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function TotalsSummary({ doc, ds }) {
  const m = (v) => formatMoney(v, doc);
  const showTax = ds.showTax !== false && doc.tax_mode !== 'NONE';
  const rows = [['Subtotal', m(doc.subtotal)]];
  if (!isZero(doc.discount)) rows.push(['Discount', `- ${m(doc.discount)}`]);
  // Additional charges are added before tax (their tax is in the tax rows).
  const charges = chargeLines(doc, { taxMode: showTax ? doc.tax_mode : 'NONE' });
  charges.forEach((c) => rows.push([c.label, m(c.amount)]));
  if (charges.length && showTax) rows.push(['Taxable Value', m(doc.taxable)]);
  if (showTax) {
    if (doc.tax_mode === 'INTRA') {
      rows.push(['CGST', m(doc.cgst)]);
      rows.push(['SGST', m(doc.sgst)]);
    } else if (doc.tax_mode === 'INTER') {
      rows.push(['IGST', m(doc.igst)]);
    } else {
      rows.push([doc.tax_label || 'Tax', m(doc.tax)]);
    }
  }
  if (!doc.meta?.charges && !isZero(doc.shipping)) rows.push(['Shipping', m(doc.shipping)]);
  if (!doc.meta?.charges && !isZero(doc.other_charges)) rows.push([doc.other_charges_label || 'Other charges', m(doc.other_charges)]);
  if (!isZero(doc.round_off)) rows.push(['Round Off', m(doc.round_off)]);
  return (
    <div className="doc-totals">
      {rows.map(([k, v], i) => (
        <div className="doc-total-row" key={`${i}-${k}`}>
          <span>{k}</span>
          <span>{v}</span>
        </div>
      ))}
      <div className="doc-total-row doc-grand">
        <span>Grand Total</span>
        <span>{m(doc.grand_total)}</span>
      </div>
    </div>
  );
}

export function AmountInWords({ doc }) {
  return (
    <div className="doc-words">
      <span className="doc-label">Amount in words</span>
      <div className="doc-words-text">{amountInWords(doc.grand_total, doc.currency, Number(doc.currency_decimals ?? 2))}</div>
    </div>
  );
}

export function BankDetails({ company }) {
  const rows = [
    ['Bank', company.bank_name],
    ['A/c Holder', company.account_holder],
    ['A/c No.', company.account_number],
    [bankCodeLabel(company), company.ifsc],
    ['SWIFT', company.swift],
    ['IBAN', company.iban],
    ['Branch', company.branch],
    ['UPI', company.upi_id],
  ].filter(([, v]) => v);
  if (!rows.length) return null;
  return (
    <div className="doc-bank">
      <div className="doc-label">Bank Details</div>
      {rows.map(([k, v]) => (
        <div className="doc-meta-row" key={k}>
          <span className="doc-meta-key">{k}</span>
          <span className="doc-meta-val">{v}</span>
        </div>
      ))}
    </div>
  );
}

export function QrBlock({ src, caption }) {
  if (!src) return null;
  return (
    <div className="doc-qr">
      <img src={src} alt="QR code" />
      {caption && <div className="doc-sub">{caption}</div>}
    </div>
  );
}

export function TermsAndConditions({ notes, terms }) {
  if (!notes?.trim() && !terms?.trim()) return null;
  return (
    <div className="doc-terms">
      {notes?.trim() && (
        <div>
          <div className="doc-label">Notes</div>
          <div className="doc-pre">{notes}</div>
        </div>
      )}
      {terms?.trim() && (
        <div>
          <div className="doc-label">Terms &amp; Conditions</div>
          <div className="doc-pre">{terms}</div>
        </div>
      )}
    </div>
  );
}

export function SignatureBlock({ company, ds, receiverSignature, receiverLabel = "Receiver's Signature" }) {
  return (
    <div className="doc-signatures">
      {receiverSignature ? (
        <div className="doc-sign doc-sign-left">
          <div className="doc-sign-space" />
          <div className="doc-sign-line">{receiverLabel}</div>
        </div>
      ) : (
        <div />
      )}
      {ds.showSignature !== false && (
        <div className="doc-sign">
          <div className="doc-sign-for">For {company.name || 'Your Company'}</div>
          <div className="doc-sign-space">
            {ds.showStamp !== false && company.stamp && <img className="doc-stamp" src={company.stamp} alt="" />}
            {company.signature && <img className="doc-signature" src={company.signature} alt="" />}
          </div>
          <div className="doc-sign-line">Authorised Signatory</div>
        </div>
      )}
    </div>
  );
}

/**
 * Proof of Delivery: the receiver's acknowledgement — condition (ticked when known, or ticked by hand on the
 * printed copy), who received the goods, contact, date & time, and space for exceptions (damage, shortage),
 * which must be written before signing.
 */
export function DeliveryAcknowledgement({ doc, dateFormat }) {
  const m = doc.meta || {};
  const conditions = EXTRA_FIELDS.deliveryCondition.options.filter(Boolean);
  const when = [m.deliveredAt ? formatDate(doc.issue_date, dateFormat) : '', m.deliveredAt].filter(Boolean).join(', ');
  return (
    <section className="doc-pod" data-testid="doc-pod">
      <div className="doc-label">Delivery acknowledgement</div>
      <div className="doc-pod-conditions">
        {conditions.map((c) => (
          <span key={c} className="doc-pod-check">
            <span className="doc-pod-box">{m.deliveryCondition === c ? '✓' : ''}</span>
            {c}
          </span>
        ))}
      </div>
      <div className="doc-pod-grid">
        <div>
          <span className="doc-pod-key">Received by (name)</span>
          <span className="doc-pod-val">{m.receivedBy || ''}</span>
        </div>
        <div>
          <span className="doc-pod-key">Mobile / designation</span>
          <span className="doc-pod-val">{m.receiverContact || ''}</span>
        </div>
        <div>
          <span className="doc-pod-key">Date &amp; time of receipt</span>
          <span className="doc-pod-val">{when}</span>
        </div>
      </div>
      <div className="doc-pod-remarks">
        <span className="doc-pod-key">Remarks / exceptions (damage, shortage, wrong item) — write before signing</span>
      </div>
    </section>
  );
}

export function Declaration({ text }) {
  if (!text?.trim()) return null;
  return (
    <div className="doc-declaration">
      <div className="doc-label">Declaration</div>
      <div className="doc-pre">{text}</div>
    </div>
  );
}

export function DocumentFooter({ text, jurisdiction }) {
  if (!text && !jurisdiction) return null;
  return (
    <footer className="doc-footer">
      {jurisdiction && <div className="doc-jurisdiction">SUBJECT TO {jurisdiction.toUpperCase()} JURISDICTION</div>}
      {text && <div>{text}</div>}
    </footer>
  );
}

/** Pages 2, 3 … of a long bill: a short header instead of the full one. */
export function ContinuationHead({ company, title, doc }) {
  return (
    <div className="doc-cont-head">
      <strong>{company.name || 'Your Company'}</strong>
      <span>
        {title} {doc.document_number} <em>(continued)</em>
      </span>
    </div>
  );
}

/** Foot of the item list on every page but the last. */
export function ContinuedNote({ next }) {
  return <div className="doc-cont-note">Continued on page {next} …</div>;
}

/** "Page 1 of 3" at the foot of every page of a multi-page bill. */
export function PageFooter({ label, pageNo, pageCount }) {
  return (
    <div className="doc-page-foot">
      <span>{label}</span>
      <span>
        Page {pageNo} of {pageCount}
      </span>
    </div>
  );
}
