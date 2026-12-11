/**
 * Homepage sections: what DocGen covers in numbers, "made for your business" tabs, the three steps to the first
 * invoice and the partner band. Only facts about the product itself — no customer counts or ratings.
 */

import { useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../../components/Icons.jsx';

export const STATS = [
  ['18', 'document types', 'Invoices, quotations, challans, receipts, notes…'],
  ['10', 'invoice designs', 'With your logo, signature, bank and UPI QR'],
  ['97', 'business letters', 'Offer letters, forwarding letters, notices…'],
  ['30+', 'countries', 'GST, VAT or sales tax set up for you'],
  ['0', 'internet needed', 'Works offline; your data stays on your device'],
];

/** The numbers band under the hero. */
export function StatStrip() {
  return (
    <section className="lp-section stat-strip" data-testid="stat-strip" aria-label="DocGen at a glance">
      {STATS.map(([n, label, hint]) => (
        <div key={label} className="stat">
          <strong>{n}</strong>
          <span className="stat-label">{label}</span>
          <span className="stat-hint">{hint}</span>
        </div>
      ))}
    </section>
  );
}

export const BUSINESS_TYPES = [
  {
    id: 'retail',
    icon: 'box',
    label: 'Shops & retail',
    title: 'Quick bills at the counter, clear dues in the ledger',
    points: [
      'Pick a saved product, the price and tax fill in — a bill in under a minute',
      'Cash, UPI or credit: see who still owes you and send a WhatsApp reminder',
      'A compact retail design that fits on a single page',
      'Works without internet, even when the network drops',
    ],
    docs: ['Tax Invoice', 'Bill of Supply', 'Payment Receipt', 'Credit Note'],
  },
  {
    id: 'wholesale',
    icon: 'share',
    label: 'Wholesale & distributors',
    title: 'From order to delivery to payment, in one place',
    points: [
      'Turn a quotation or sales order into an invoice without retyping',
      'Delivery challans for goods sent ahead of the invoice',
      'Purchase orders and purchase invoices for your suppliers',
      'Party ledgers: what you will get and what you will give',
    ],
    docs: ['Sales Order', 'Delivery Challan', 'Purchase Order', 'Debit Note'],
  },
  {
    id: 'services',
    icon: 'user',
    label: 'Services & freelancers',
    title: 'Look professional from the first quotation',
    points: [
      'Estimates and quotations your client can approve in one read',
      'Service invoices with SAC codes, or simple invoices without tax',
      'Part payments and dues tracked against each bill',
      'Ten designs, so your documents match your brand',
    ],
    docs: ['Quotation', 'Estimate', 'Service Invoice', 'Payment Receipt'],
  },
  {
    id: 'makers',
    icon: 'settings',
    label: 'Manufacturers & contractors',
    title: 'Paperwork for jobs, materials and staff',
    points: [
      'Work orders and proforma invoices before the final bill',
      'Purchase orders and delivery challans for materials',
      'Offer, joining and experience letters for your team (desktop)',
      'Monthly PDF, CSV or GST register for your accountant',
    ],
    docs: ['Proforma Invoice', 'Work Order', 'Goods Receipt Note', 'Offer Letter'],
  },
  {
    id: 'offices',
    icon: 'file',
    label: 'Offices & consultants',
    title: 'Letters and notices on your letterhead',
    points: [
      '97 ready letters: HR, payments, compliance, agreements and notices',
      'Fill a short form; the letter writes itself — change any wording you like',
      'Reference numbers and dates added for you, saved for later',
      'Print or save as PDF with your logo, stamp and signature',
    ],
    docs: ['Forwarding Letter', 'Authorisation Letter', 'Payment Reminder', 'Office Notice'],
  },
];

/** "Made for your kind of business" — tabs by business type. */
export function BusinessTypes() {
  const [active, setActive] = useState(BUSINESS_TYPES[0].id);
  const t = BUSINESS_TYPES.find((b) => b.id === active);
  return (
    <section className="lp-section" id="for-you" data-testid="biz-types">
      <div className="lp-head">
        <span className="lp-eyebrow">Made for your business</span>
        <h2 className="lp-title">One app for the paperwork your business actually does</h2>
        <p className="lp-lead">Pick your kind of business to see how DocGen fits into your day.</p>
      </div>
      <div className="biz-tabs" role="tablist" aria-label="Business types">
        {BUSINESS_TYPES.map((b) => (
          <button
            key={b.id}
            type="button"
            role="tab"
            id={`biz-tab-${b.id}`}
            aria-selected={b.id === active}
            aria-controls="biz-panel"
            className={b.id === active ? 'biz-tab active' : 'biz-tab'}
            onClick={() => setActive(b.id)}
            data-testid={`biz-tab-${b.id}`}
          >
            <Icon name={b.icon} size={18} /> {b.label}
          </button>
        ))}
      </div>
      <div className="biz-panel" id="biz-panel" role="tabpanel" aria-labelledby={`biz-tab-${t.id}`} data-testid="biz-panel">
        <div>
          <h3>{t.title}</h3>
          <ul className="partner-list">
            {t.points.map((p) => (
              <li key={p}>
                <Icon name="check" size={18} /> {p}
              </li>
            ))}
          </ul>
        </div>
        <div className="biz-docs">
          <span className="muted small">Documents you will use most</span>
          {t.docs.map((d) => (
            <span key={d} className="biz-doc">
              <Icon name="file" size={16} /> {d}
            </span>
          ))}
          <a className="btn btn-primary" href="#pricing">
            Get DocGen
          </a>
        </div>
      </div>
    </section>
  );
}

const STEPS = [
  ['download', 'Download or open the app', 'Windows, Mac, Android or iPhone. Install in a minute — or start with the free trial.'],
  ['settings', 'Add your business once', 'Choose your country, add your logo, tax number and bank details. Taxes are set for you.'],
  ['send', 'Send your first invoice', 'Pick a customer and products, choose a design, then print it, save a PDF or share it.'],
];

/** Three steps to the first invoice. */
export function HowItWorks() {
  return (
    <div className="lp-band">
      <section className="lp-section" id="how-it-works" data-testid="how-it-works">
        <div className="lp-head">
          <span className="lp-eyebrow">How it works</span>
          <h2 className="lp-title">Your first invoice in three steps</h2>
        </div>
        <div className="partner-steps">
          {STEPS.map(([icon, title, text], i) => (
            <div className="card partner-step" key={title}>
              <span className="partner-step-no">{i + 1}</span>
              <Icon name={icon} size={22} />
              <strong>{title}</strong>
              <p className="muted">{text}</p>
            </div>
          ))}
        </div>
        <div className="hero-cta" style={{ justifyContent: 'center', marginTop: 28 }}>
          <Link className="btn btn-lg" to="/free-download" data-testid="how-free-download">
            <Icon name="download" size={18} /> Try it free
          </Link>
        </div>
      </section>
    </div>
  );
}

/** Partner programme teaser near the end of the homepage. */
export function PartnerBand() {
  return (
    <section className="lp-section">
      <div className="partner-band" data-testid="partner-band">
        <div>
          <span className="lp-eyebrow">Partner Programme</span>
          <h2 className="lp-title">Accountant, IT shop or distributor? Earn with DocGen.</h2>
          <p className="lp-lead">
            Recommend DocGen to the businesses you already serve and earn a commission on every license they buy through your link — renewals included.
          </p>
          <ul className="partner-band-points">
            <li>
              <Icon name="check" size={16} /> Free to join
            </li>
            <li>
              <Icon name="check" size={16} /> Your own link and code
            </li>
            <li>
              <Icon name="check" size={16} /> Monthly payouts by UPI or bank
            </li>
          </ul>
        </div>
        <div className="partner-band-cta">
          <Link className="btn btn-primary btn-lg" to="/partners" data-testid="home-partners">
            Become a partner
          </Link>
          <Link className="btn btn-lg" to="/partners/login">
            Partner login
          </Link>
        </div>
      </div>
    </section>
  );
}
