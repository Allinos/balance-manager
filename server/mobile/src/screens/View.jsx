/**
 * A saved document, drawn by the desktop's renderer in its template (Professional, Standard,
 * Modern, Simple). Print / Save as PDF (with the number of copies from settings), share, change status,
 * template for this document, cancel, history, contact the customer, duplicate, convert, delete / restore.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { TEMPLATES, TYPE_MAP, getType, normaliseTemplate, statusLabel, templateOptions } from '@desktop/config/documentTypes.js';
import { resolveDocSettings, withDocumentOptions } from '@desktop/config/defaults.js';
import { getDocument, setDocumentTemplate } from '@desktop/services/documentService.js';
import PagePreview from '@desktop/renderer/PagePreview.jsx';
import { clampCopies } from '@desktop/renderer/copies.js';
import { formatMoney } from '@desktop/utils/format.js';
import { formatDate, formatDateTime } from '@desktop/utils/dates.js';
import Icon from '../components/Icon.jsx';
import { ActionSheet, Header, Picker, Sheet, Spinner, StatusBadge, go, useUi } from '../components/ui.jsx';
import { StatusSheet } from '../components/docs.jsx';
import { isCancelled, useApp, useDocumentActions } from '../data.jsx';
import { canShareFiles, documentPdf, saveFile } from '../lib/pdf.js';
import { bridge, native, nativeFile } from '../lib/native.js';
import { phoneDigits, sendWhatsAppReminder } from '../lib/notify.js';
import { BILL_PAYMENT } from '@desktop/services/billPayment.js';
import { escposBytes, paperOf, printThermal, receiptHtml, receiptLines, toBase64 } from '@desktop/services/thermal.js';
import { dec, toFixed } from '@desktop/utils/decimal.js';

const parseMeta = (meta) => {
  try {
    return typeof meta === 'string' ? JSON.parse(meta || '{}') : meta || {};
  } catch {
    return {};
  }
};

const HISTORY_LABELS = {
  CREATED: 'Created', UPDATED: 'Edited', STATUS: 'Status changed', CANCELLED: 'Cancelled', TEMPLATE: 'Template changed',
  DELETED: 'Deleted', RESTORED: 'Restored', MOVED: 'Moved to folder', CONVERTED: 'Converted',
};

function HistorySheet({ doc, history, onClose }) {
  const describe = (h) => {
    if (h.action === 'STATUS' || h.action === 'CANCELLED') return `${statusLabel(doc.document_type, h.from_status) || '—'} → ${statusLabel(doc.document_type, h.to_status)}`;
    if (h.action === 'TEMPLATE') return TEMPLATES.find((t) => t.id === h.note)?.label || 'Default template';
    return '';
  };
  return (
    <Sheet title="History" onClose={onClose} testId="history">
      {history.length === 0 ? (
        <p className="muted small">No changes recorded yet.</p>
      ) : (
        <ol className="history-list">
          {history.map((h) => (
            <li key={h.id}>
              <strong>{HISTORY_LABELS[h.action] || h.action}</strong>
              {describe(h) && <span>{describe(h)}</span>}
              {h.note && h.action !== 'TEMPLATE' && <span className="muted">“{h.note}”</span>}
              <time className="small muted">{formatDateTime(String(h.created_at).replace(' ', 'T'))}</time>
            </li>
          ))}
        </ol>
      )}
    </Sheet>
  );
}

function ContactSheet({ doc, onClose }) {
  const phone = (doc.party_phone || '').replace(/[^\d+]/g, '');
  const wa = phone.replace(/^\+/, '').replace(/^0+/, '');
  return (
    <Sheet title={doc.party_name} onClose={onClose} testId="contact">
      {doc.party_company && <p className="muted" style={{ margin: 0 }}>{doc.party_company}</p>}
      <dl className="kv">
        <dt>Phone</dt>
        <dd>{doc.party_phone || '—'}</dd>
        <dt>Email</dt>
        <dd>{doc.party_email || '—'}</dd>
        {doc.party_gstin && (
          <>
            <dt>GSTIN</dt>
            <dd>{doc.party_gstin}</dd>
          </>
        )}
      </dl>
      <div className="grid-3">
        <a className={`btn ${phone ? '' : 'disabled'}`} href={phone ? `tel:${phone}` : undefined}>
          <Icon name="phone" size={18} /> Call
        </a>
        <a className={`btn ${wa.length >= 8 ? '' : 'disabled'}`} href={wa.length >= 8 ? `https://wa.me/${phoneDigits(doc.party_phone)}` : undefined} target="_blank" rel="noreferrer" data-testid="contact-whatsapp">
          <Icon name="message" size={18} /> WhatsApp
        </a>
        <a className={`btn ${doc.party_email ? '' : 'disabled'}`} href={doc.party_email ? `mailto:${doc.party_email}?subject=${encodeURIComponent(doc.document_number)}` : undefined}>
          <Icon name="mail" size={18} /> Email
        </a>
      </div>
    </Sheet>
  );
}

/** What is still due on an unpaid / partly paid sales bill (paid on the bill itself), or '' when nothing is. */
function billDue(doc) {
  if (!doc || BILL_PAYMENT[doc.document_type] !== 'PAYMENT_RECEIPT' || !['DRAFT', 'ISSUED', 'PARTIAL'].includes(doc.status)) return '';
  let meta = doc.meta;
  try {
    meta = typeof meta === 'string' ? JSON.parse(meta || '{}') : meta || {};
  } catch {
    meta = {};
  }
  const due = dec(doc.grand_total) - dec(meta?.paid || '0');
  return due > 0n ? toFixed(due, 2) : '';
}

/**
 * Receipt for a 58 / 80 mm thermal printer: a preview, then Print. Android app: straight to the Bluetooth printer
 * chosen in Settings → Printer. Browser: the print dialog with a narrow roll page (a USB thermal printer).
 */
function ReceiptSheet({ bundle, onClose }) {
  const { settings, company } = useApp();
  const { toast } = useUi();
  const [busy, setBusy] = useState(false);
  const paper = paperOf(settings);
  const doc = { ...bundle.document, meta: parseMeta(bundle.document.meta) };
  const lines = receiptLines({ ...bundle, document: doc }, { company: company || {}, settings, paper });
  const printer = settings.thermalPrinter;
  const run = async () => {
    setBusy(true);
    try {
      if (native()) {
        if (!printer?.address) {
          toast('Choose your Bluetooth printer in Settings → Printer first.', 'bad');
          return go('/settings/printer');
        }
        const bytes = escposBytes(receiptLines({ ...bundle, document: doc }, { company: company || {}, settings, paper, symbol: 'Rs.' }));
        const res = await bridge('printer.print', { address: printer.address, base64: toBase64(bytes) });
        if (res?.ok) toast(`Receipt printed on ${printer.name || 'the printer'}`);
        else toast(res?.reason || 'The printer did not answer. Is it on and paired?', 'bad');
      } else {
        await printThermal(lines, paper, () => window.print());
      }
    } finally {
      setBusy(false);
    }
    return undefined;
  };
  return (
    <Sheet title={`Receipt · ${paper} mm`} onClose={onClose} testId="receipt-sheet">
      <div className="receipt-preview" dangerouslySetInnerHTML={{ __html: receiptHtml(lines, paper) }} />
      {native() && (
        <p className="small muted" style={{ margin: '8px 0 0' }}>
          {printer?.address ? `Printer: ${printer.name || printer.address}` : 'No printer chosen yet (Settings → Printer).'}
        </p>
      )}
      <button className="btn btn-primary btn-block" style={{ marginTop: 10 }} onClick={run} disabled={busy} data-testid="receipt-print">
        <Icon name="printer" size={18} /> {busy ? 'Printing…' : 'Print receipt'}
      </button>
    </Sheet>
  );
}

export default function View({ id, query = {} }) {
  const { settings, company, docSettings } = useApp();
  const { toast } = useUi();
  const actions = useDocumentActions();
  const [bundle, setBundle] = useState(null);
  const [error, setError] = useState('');
  const [sheet, setSheet] = useState('');
  const [zoom, setZoom] = useState(false);
  const printed = useRef(false);

  const load = useCallback(async () => {
    try {
      setBundle(await getDocument(id));
    } catch (e) {
      setError(e.message);
    }
  }, [id]);
  useEffect(() => {
    load();
  }, [load]);

  const doc = bundle?.document;
  const ds = useMemo(() => (doc ? withDocumentOptions(resolveDocSettings(doc.document_type, settings, docSettings), { ...doc, meta: parseMeta(doc.meta) }) : null), [doc, settings, docSettings]);
  const template = doc ? normaliseTemplate(doc.template || ds.template) : '';
  const payload = useMemo(
    () =>
      bundle && {
        company: company || {},
        document: { ...bundle.document, meta: parseMeta(bundle.document.meta) },
        items: bundle.items,
        taxes: bundle.taxes,
        settings: { ...settings, doc: ds },
        parent: bundle.parent,
      },
    [bundle, company, settings, ds],
  );
  const fileTitle = doc ? `${doc.document_number} - ${doc.party_name || getType(doc.document_type).short}`.replace(/[\\/:*?"<>|]/g, '-') : '';

  /** The phone's print dialog: print, or choose "Save as PDF" to get a PDF file. */
  const print = useCallback(() => {
    const previous = document.title;
    document.title = fileTitle;
    setZoom(false);
    setTimeout(() => {
      window.print();
      setTimeout(() => {
        document.title = previous;
      }, 1500);
    }, 50);
  }, [fileTitle]);

  useEffect(() => {
    if (payload && query.print === '1' && !printed.current) {
      printed.current = true;
      const t = setTimeout(() => {
        go(`/doc/${id}`, { replace: true });
        print();
      }, 400);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [payload, query.print, print, id]);

  // Download / Share as PDF: made on the phone from the same drawing as the preview.
  const [making, setMaking] = useState('');
  const [receipt, setReceipt] = useState(false);
  const makePdf = (copies) => documentPdf(payload, { copies, fileName: fileTitle });
  const download = async () => {
    if (making) return;
    setMaking('download');
    try {
      saveFile(await makePdf(clampCopies(settings.documentCopies)));
      toast('PDF saved to your phone (Downloads)');
    } catch (e) {
      toast(e.message || 'The PDF could not be made. Use Print → Save as PDF instead.', 'bad');
    } finally {
      setMaking('');
    }
  };
  /** Share the PDF (one copy) to WhatsApp, email or any app; without file sharing, the PDF is saved instead. */
  const share = async () => {
    if (making) return;
    setMaking('share');
    let file;
    try {
      file = await makePdf(1);
    } catch (e) {
      setMaking('');
      return toast(e.message || 'The PDF could not be made.', 'bad');
    }
    setMaking('');
    try {
      if (native()) {
        if (!(await nativeFile('share', file, file.name, shareText()))) toast('The PDF could not be shared.', 'bad');
      } else if (canShareFiles(file)) {
        await navigator.share({ files: [file], title: fileTitle, text: shareText() });
      } else {
        saveFile(file);
        toast('This browser cannot share files — the PDF was saved instead. Attach it in WhatsApp or email.');
      }
    } catch (e) {
      if (e?.name !== 'AbortError') {
        saveFile(file);
        toast('Sharing did not work. The PDF was saved instead.', 'bad');
      }
    }
    return undefined;
  };

  /** A short message sent with the PDF. */
  const shareText = () => {
    const type = getType(doc.document_type);
    const text = [
      `${ds.title || type.title} ${doc.document_number}`,
      `Date: ${formatDate(doc.issue_date, settings.dateFormat)}`,
      ds.showPrices !== false ? `Amount: ${formatMoney(doc.grand_total, doc)}` : '',
      company?.upi_id && ds.showQr !== false && doc.currency === 'INR' ? `Pay by UPI: ${company.upi_id}` : '',
      company?.name || '',
    ]
      .filter(Boolean)
      .join('\n');
    return text;
  };

  const changeTemplate = async (tid) => {
    try {
      await setDocumentTemplate(doc.id, tid === ds.template ? '' : tid);
      toast(`Template: ${TEMPLATES.find((t) => t.id === tid)?.label}`);
      load();
    } catch (e) {
      toast(e.message, 'bad');
    }
  };

  if (error) {
    return (
      <>
        <Header title="Document" onBack={() => go('/documents')} />
        <div className="page">
          <div className="alert alert-bad">{error}</div>
        </div>
      </>
    );
  }
  if (!bundle || !payload) return <Spinner />;

  const type = getType(doc.document_type);
  const deleted = !!doc.deleted_at;
  const cancelled = isCancelled(doc);
  const run = async (fn, ...args) => (await fn(...args)) && load();

  const more = [
    { label: 'History', icon: 'history', onClick: () => setSheet('history'), testId: 'action-history' },
    { label: 'Duplicate', icon: 'copy', onClick: () => actions.duplicate(doc), testId: 'action-duplicate' },
    doc.party_name && { label: 'Contact customer', icon: 'user', onClick: () => setSheet('contact'), testId: 'action-contact' },
    ...(cancelled ? [] : type.conversions.map((target) => ({ label: `Convert to ${TYPE_MAP[target].label}`, icon: 'convert', onClick: () => actions.convert(doc, target), testId: `action-convert-${target}` }))),
    { divider: true, key: 'd' },
    !cancelled && (type.financial || doc.status !== 'DRAFT') && { label: `Cancel ${type.short}`, icon: 'ban', danger: true, onClick: () => run(actions.cancel, doc), testId: 'action-cancel' },
    { label: 'Delete', icon: 'trash', danger: true, onClick: () => run(actions.remove, doc), testId: 'action-delete' },
  ];

  return (
    <>
      <Header
        title={doc.document_number}
        subtitle={type.label}
        onBack={() => go('/documents')}
        actions={
          !deleted && (
            <button className="icon-btn" onClick={() => setSheet('more')} aria-label="More" data-testid="view-more">
              <Icon name="more" size={21} />
            </button>
          )
        }
      />
      <div className="page viewer" data-testid="view">
        <div className="view-status no-print">
          {deleted ? (
            <StatusBadge deleted />
          ) : (
            <button className="status-btn" onClick={() => !cancelled && setSheet('status')} disabled={cancelled} data-testid="view-status">
              <StatusBadge status={doc.status} type={doc.document_type} />
              {!cancelled && <Icon name="edit" size={13} />}
            </button>
          )}
          {doc.is_demo ? <span className="pill demo">Sample</span> : null}
          {doc.party_name && (
            <button className="party-pill" onClick={() => setSheet('contact')} data-testid="party-pill">
              <Icon name="user" size={14} /> {doc.party_name}
            </button>
          )}
        </div>

        {cancelled && (
          <div className="alert alert-bad no-print" data-testid="cancelled-note">
            This {type.short.toLowerCase()} is <strong>cancelled</strong>
            {doc.cancelled_at ? ` since ${formatDateTime(String(doc.cancelled_at).replace(' ', 'T'))}` : ''}
            {doc.cancel_reason ? ` — “${doc.cancel_reason}”` : ''}. It is kept for your records and printed with a CANCELLED mark.
          </div>
        )}
        {(bundle.parent || bundle.children.length > 0) && (
          <div className="lineage no-print">
            {bundle.parent && (
              <span>
                Created from <a href={`#/doc/${bundle.parent.id}`}>{bundle.parent.document_number}</a>
              </span>
            )}
            {bundle.children.length > 0 && (
              <span>
                Converted into{' '}
                {bundle.children.map((c, i) => (
                  <span key={c.id}>
                    {i > 0 && ', '}
                    <a href={`#/doc/${c.id}`}>{c.document_number}</a>
                  </span>
                ))}
              </span>
            )}
          </div>
        )}

        {deleted ? (
          <button className="btn btn-primary btn-block no-print" onClick={() => run(actions.restore, doc)} data-testid="restore-doc">
            <Icon name="undo" size={18} /> Restore
          </button>
        ) : (
          <>
            <div className="view-actions no-print">
              <button className="btn" onClick={print} data-testid="print-doc">
                <Icon name="printer" size={18} /> Print
              </button>
              <button className="btn" onClick={download} disabled={!!making} data-testid="download-pdf">
                <Icon name="download" size={18} /> {making === 'download' ? 'Making…' : 'Download'}
              </button>
              <button className="btn" onClick={() => setReceipt(true)} data-testid="print-receipt">
                <Icon name="receipt" size={18} /> Receipt
              </button>
              <button className="btn btn-primary" onClick={share} disabled={!!making} data-testid="share-doc">
                <Icon name="share" size={18} /> {making === 'share' ? 'Making…' : 'Share'}
              </button>
            </div>
            {!cancelled && (
              <button className="btn btn-block no-print" onClick={() => actions.edit(doc)} data-testid="edit-doc">
                <Icon name="edit" size={18} /> Edit
              </button>
            )}
            {billDue(doc) && (
              <button
                className="btn btn-green btn-block no-print"
                onClick={() => sendWhatsAppReminder({ phone: doc.party_phone, name: doc.party_name, due: billDue(doc), company, upi: company?.upi_id, doc })}
                data-testid="doc-whatsapp"
              >
                <Icon name="share" size={18} /> WhatsApp payment reminder
              </button>
            )}
          </>
        )}
        {!deleted && (
          <div className="row no-print">
            <span className="small muted">Template</span>
            <div className="spacer">
              <Picker value={template} onChange={changeTemplate} options={templateOptions()} title="Template for this document" testId="template-switch" />
            </div>
            <button className="icon-btn" onClick={() => setZoom((z) => !z)} aria-label={zoom ? 'Fit to screen' : 'Zoom in'} data-testid="zoom">
              <Icon name={zoom ? 'zoomOut' : 'zoomIn'} size={21} />
            </button>
          </div>
        )}

        <div className={`doc-scroll ${zoom ? 'zoomed' : ''}`} data-testid="doc-page">
          <div className="doc-scroll-inner">
            <PagePreview payload={payload} copies={clampCopies(settings.documentCopies)} />
          </div>
        </div>
        <p className="small muted center no-print">Share sends this document as a PDF to WhatsApp, email or any app. Download saves the PDF on your phone.</p>
      </div>

      {sheet === 'more' && <ActionSheet title={`${doc.document_number} · ${type.short}`} items={more} onClose={() => setSheet('')} />}
      {sheet === 'status' && <StatusSheet doc={doc} onClose={() => setSheet('')} onChanged={load} />}
      {sheet === 'history' && <HistorySheet doc={doc} history={bundle.history || []} onClose={() => setSheet('')} />}
      {sheet === 'contact' && <ContactSheet doc={doc} onClose={() => setSheet('')} />}
      {receipt && <ReceiptSheet bundle={bundle} onClose={() => setReceipt(false)} />}
    </>
  );
}
