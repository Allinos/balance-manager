import { useEffect, useState } from 'react';
import Icon from '../../components/Icon.jsx';
import Modal from '../../components/Modal.jsx';
import { EmptyState, PageHeader, Spinner, StatusBadge } from '../../components/Common.jsx';
import { BUSINESS_TYPES, DOCUMENT_TYPES, getType } from '../../config/documentTypes.js';
import { pricesVisible } from '../../config/defaults.js';
import { dashboardStats } from '../../services/documentService.js';
import { formatMoney } from '../../utils/format.js';
import PrivacyToggle from '../../components/PrivacyToggle.jsx';
import { maskAmount, useAmountsHidden } from '../../hooks/usePrivacy.js';
import { formatDate } from '../../utils/dates.js';
import { useRouter } from '../../router/router.jsx';
import { useAppData } from '../../hooks/useAppData.jsx';
import { useToast } from '../../hooks/useUi.jsx';
import ReferralShare from '../../components/ReferralShare.jsx';

/** Card titles (plural). */
const PLURAL = {
  TAX_INVOICE: 'Invoices',
  SERVICE_INVOICE: 'Service Invoices',
  QUOTATION: 'Quotations',
  REVERSE_QUOTATION: 'Reverse Quotations',
  ESTIMATE: 'Estimates',
  PROFORMA_INVOICE: 'Proforma Invoices',
  SALES_ORDER: 'Sales Orders',
  DELIVERY_CHALLAN: 'Delivery Challans',
  PROOF_OF_DELIVERY: 'Proofs of Delivery',
  PURCHASE_ORDER: 'Purchase Orders',
  GOODS_RECEIPT: 'Goods Receipts',
  PURCHASE_INVOICE: 'Purchase Bills',
  CREDIT_NOTE: 'Credit Notes',
  DEBIT_NOTE: 'Debit Notes',
  BILL_OF_SUPPLY: 'Bills of Supply',
  RETAIL_BILL: 'Non-Tax Bills',
  PAYMENT_RECEIPT: 'Receipts',
  PAYMENT_VOUCHER: 'Payment Vouchers',
  WORK_ORDER: 'Work Orders',
  JOB_COMPLETION: 'Job Completions',
};

const MAX_CARDS = 12; // two rows of up to six
const DEFAULT_CARDS = 8; // two rows of four

/**
 * Grid columns for n cards, so a few cards never stretch across the whole page:
 * 1 card → a third of the width, 2 → a quarter each, 3–5 → one row, more → two rows.
 */
export function cardColumns(n) {
  if (n <= 1) return 3;
  if (n === 2) return 4;
  if (n <= 5) return n;
  return Math.ceil(n / 2);
}

/** Document types shown on the Dashboard (Customize), in registry order. */
export function dashboardTypes(settings) {
  const known = new Set(DOCUMENT_TYPES.map((t) => t.id));
  const chosen = (settings.dashboardTypes || []).filter((id) => known.has(id));
  if (chosen.length) return DOCUMENT_TYPES.filter((t) => chosen.includes(t.id));
  const business = BUSINESS_TYPES.find((b) => b.id === settings.businessType) || BUSINESS_TYPES[0];
  const preferred = settings.visibleDocTypes?.length ? settings.visibleDocTypes : business.types;
  return DOCUMENT_TYPES.filter((t) => preferred.includes(t.id)).slice(0, DEFAULT_CARDS);
}

function CustomizeModal({ selected, onClose, onSave }) {
  const [ids, setIds] = useState(selected);
  const toggle = (id) => setIds((x) => (x.includes(id) ? x.filter((i) => i !== id) : x.length >= MAX_CARDS ? x : [...x, id]));
  return (
    <Modal
      title="Customize Dashboard"
      onClose={onClose}
      size="sm"
      footer={
        <>
          <span className="muted small">
            {ids.length} of {MAX_CARDS} cards
          </span>
          <button className="btn btn-primary" disabled={ids.length < 1} onClick={() => onSave(DOCUMENT_TYPES.map((t) => t.id).filter((id) => ids.includes(id)))} data-testid="customize-save">
            Save
          </button>
        </>
      }
    >
      <ul className="customize-list">
        {DOCUMENT_TYPES.map((t) => (
          <li key={t.id}>
            <label className="customize-item">
              <input type="checkbox" checked={ids.includes(t.id)} onChange={() => toggle(t.id)} disabled={!ids.includes(t.id) && ids.length >= MAX_CARDS} data-testid={`customize-${t.id}`} />
              <Icon name={t.icon} size={16} />
              <span>{PLURAL[t.id] || t.label}</span>
            </label>
          </li>
        ))}
      </ul>
    </Modal>
  );
}

/** Last 10 documents: number, type, party, amount, date, status. */
function RecentDocuments({ rows }) {
  const { navigate } = useRouter();
  const { settings, docSettings } = useAppData();
  const [hidden] = useAmountsHidden();
  if (!rows.length) {
    return <EmptyState title="No documents yet" message="Use the + on a card above to create your first document." />;
  }
  return (
    <ul className="recent-list" data-testid="recent-documents">
      {rows.map((d) => {
        const type = getType(d.document_type);
        return (
          <li key={d.id} className="recent-row" onClick={() => navigate(`/doc/${d.id}`)}>
            <span className="recent-icon">
              <Icon name={type.icon} size={18} />
            </span>
            <span className="recent-main">
              <strong>{d.document_number}</strong>
              <small>{type.short}</small>
            </span>
            <span className="recent-party">{d.party_name || '—'}</span>
            <span className="recent-amount">{pricesVisible(d.document_type, settings, docSettings) ? maskAmount(formatMoney(d.grand_total, d), hidden, d.currency_symbol) : '—'}</span>
            <span className="recent-date">{formatDate(d.issue_date, settings.dateFormat)}</span>
            <StatusBadge status={d.status} type={d.document_type} />
          </li>
        );
      })}
    </ul>
  );
}


const GETTING_STARTED_KEY = 'docgen.gettingStarted.hidden';

/** First days: three steps to a first invoice. Hidden once the first own document exists, or when closed. */
function GettingStarted({ stats }) {
  const { company, settings } = useAppData();
  const { navigate } = useRouter();
  // Service businesses start with a Service Invoice, everyone else with a Tax Invoice.
  const invoice = dashboardTypes(settings).some((t) => t.id === 'SERVICE_INVOICE') ? 'SERVICE_INVOICE' : 'TAX_INVOICE';
  const [hidden, setHidden] = useState(() => {
    try {
      return localStorage.getItem(GETTING_STARTED_KEY) === '1';
    } catch {
      return false;
    }
  });
  const own = stats.recent.filter((d) => !d.is_demo).length;
  if (hidden || own > 0) return null;
  const steps = [
    { done: !!(company?.address && (company?.phone || company?.email)), label: 'Add your address and phone', hint: 'Printed on every document', to: '/settings/company', testId: 'start-company' },
    { done: !!company?.logo, label: 'Upload your logo', hint: 'Optional — makes documents look like yours', to: '/settings/company', testId: 'start-logo' },
    { done: false, label: 'Create your first invoice', hint: 'Takes about a minute', to: `/doc/new/${invoice}`, testId: 'start-invoice' },
  ];
  const close = () => {
    try {
      localStorage.setItem(GETTING_STARTED_KEY, '1');
    } catch {
      /* ignore */
    }
    setHidden(true);
  };
  return (
    <section className="card getting-started" data-testid="getting-started">
      <div className="card-header">
        <h2>Get started</h2>
        <button className="icon-btn" onClick={close} aria-label="Hide Get started" title="Hide">
          <Icon name="x" size={16} />
        </button>
      </div>
      <ol className="start-steps">
        {steps.map((s) => (
          <li key={s.testId} className={s.done ? 'done' : ''}>
            <button className="start-step" onClick={() => navigate(s.to)} data-testid={s.testId}>
              <span className="start-check">{s.done ? <Icon name="check" size={14} /> : null}</span>
              <span>
                <strong>{s.label}</strong>
                <small className="muted">{s.hint}</small>
              </span>
              <Icon name="chevronRight" size={16} />
            </button>
          </li>
        ))}
      </ol>
    </section>
  );
}

export default function DashboardPage() {
  const { settings, updateSettings } = useAppData();
  const { navigate } = useRouter();
  const toast = useToast();
  const [stats, setStats] = useState(null);
  const [customize, setCustomize] = useState(false);

  useEffect(() => {
    dashboardStats()
      .then(setStats)
      .catch((e) => toast.error(e.message));
  }, [toast]);

  if (!stats) return <Spinner />;
  const counts = Object.fromEntries(stats.byType.map((r) => [r.document_type, Number(r.count)]));
  const types = dashboardTypes(settings);

  return (
    <div className="page">
      <PageHeader
        title="Dashboard"
        actions={
          <div className="row-actions">
            <PrivacyToggle />
            <button className="btn btn-sm" onClick={() => setCustomize(true)} data-testid="customize-dashboard">
              <Icon name="sliders" size={15} /> Customize
            </button>
            <ReferralShare />
          </div>
        }
      />
      <GettingStarted stats={stats} />
      <div className="type-cards" style={{ '--cols': cardColumns(types.length) }} data-testid="type-cards">
        {types.map((t) => (
          <div key={t.id} className="type-count-card" data-testid={`card-${t.id}`}>
            <button className="type-count-main" onClick={() => navigate(`/manager?q=${encodeURIComponent(t.short)}`)} title={`Show ${PLURAL[t.id] || t.label}`}>
              <span className="type-count-icon">
                <Icon name={t.icon} size={18} />
              </span>
              <span className="type-count-label">{PLURAL[t.id] || t.label}</span>
              <span className="type-count-value">{(counts[t.id] || 0).toLocaleString('en-IN')}</span>
            </button>
            <button className="type-count-add" onClick={() => navigate(`/doc/new/${t.id}`)} title={`New ${t.label}`} aria-label={`New ${t.label}`} data-testid={`create-${t.id}`}>
              <Icon name="plus" size={18} />
            </button>
          </div>
        ))}
      </div>

      <section className="card">
        <div className="card-header">
          <h2>Recent Documents</h2>
          <button className="btn btn-ghost btn-sm" onClick={() => navigate('/manager')}>
            View all <Icon name="arrowRight" size={16} />
          </button>
        </div>
        <RecentDocuments rows={stats.recent} />
      </section>

      {customize && (
        <CustomizeModal
          selected={types.map((t) => t.id)}
          onClose={() => setCustomize(false)}
          onSave={async (ids) => {
            try {
              await updateSettings({ dashboardTypes: ids });
              setCustomize(false);
            } catch (e) {
              toast.error(e.message);
            }
          }}
        />
      )}
    </div>
  );
}
