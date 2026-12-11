/**
 * /orderdocs/new/:template and /orderdocs/:id — fill in a template's fields on the left, see the finished document
 * on A4 on the right. "Edit wording" lets the user change the subject and text freely (kept with the document;
 * "Back to template text" undoes it). Save, print and download as PDF.
 */

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import Icon from '../../components/Icon.jsx';
import { EmptyState, Spinner } from '../../components/Common.jsx';
import { Field, TextArea, TextInput } from '../../components/Form.jsx';
import { useAppData } from '../../hooks/useAppData.jsx';
import { useConfirm, useToast } from '../../hooks/useUi.jsx';
import { setLeaveGuard, useRouter } from '../../router/router.jsx';
import { formatDate, todayISO } from '../../utils/dates.js';
import { printCurrent, savePdf } from '../../services/systemService.js';
import { deleteOrderDoc, getOrderDoc, saveOrderDoc } from '../../services/orderDocsService.js';
import { orderDocsOn } from '../../config/partyModules.js';
import { CATEGORIES, TEMPLATE_BY_ID } from './templates/index.js';
import { buildContext, defaultValues, docTitle, fieldsOf, missingFields, renderParts } from './render.js';
import OrderDocSheet from './OrderDocSheet.jsx';

const MM = 96 / 25.4;
const SHEET_PX = 210 * MM;

function FieldInput({ f, value, onChange }) {
  const common = { 'data-testid': `od-field-${f.key}`, 'aria-label': f.label };
  if (f.type === 'textarea') return <TextArea rows={4} value={value} onChange={onChange} placeholder={f.placeholder} {...common} />;
  if (f.type === 'select')
    return (
      <select className="input" value={value} onChange={(e) => onChange(e.target.value)} {...common}>
        {(f.options || []).map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
    );
  if (f.type === 'date') return <input className="input" type="date" value={value} onChange={(e) => onChange(e.target.value)} {...common} />;
  const type = f.type === 'email' ? 'email' : f.type === 'phone' ? 'tel' : 'text';
  const inputMode = f.type === 'money' || f.type === 'number' ? 'decimal' : undefined;
  return <TextInput type={type} inputMode={inputMode} value={value} onChange={onChange} placeholder={f.placeholder} maxLength={f.type === 'money' || f.type === 'number' ? 20 : 300} {...common} />;
}

/** A4 sheet scaled to the width available (1:1 in print). */
function Preview({ children }) {
  const outer = useRef(null);
  const inner = useRef(null);
  const [scale, setScale] = useState(1);
  const [height, setHeight] = useState(0);
  useLayoutEffect(() => {
    const el = outer.current;
    if (!el) return undefined;
    const update = () => {
      const s = Math.min(1, Math.max(0.35, (el.clientWidth - 2) / SHEET_PX));
      setScale(s);
      setHeight((inner.current?.offsetHeight || 0) * s);
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    if (inner.current) ro.observe(inner.current);
    return () => ro.disconnect();
  }, []);
  return (
    <div className="od-preview" ref={outer}>
      <div className="od-preview-sizer" style={{ height: height || undefined }}>
        <div className="od-preview-paper" ref={inner} style={{ transform: `scale(${scale})` }}>
          {children}
        </div>
      </div>
    </div>
  );
}

export default function OrderDocEditor({ params, query }) {
  const { settings, company } = useAppData();
  const { navigate } = useRouter();
  const toast = useToast();
  const confirm = useConfirm();
  const isNew = !!params.template;
  const [record, setRecord] = useState(null); // saved row (existing document)
  const [template, setTemplate] = useState(isNew ? TEMPLATE_BY_ID[params.template] : null);
  const [values, setValues] = useState(null);
  const [letterDate, setLetterDate] = useState(todayISO());
  const [refNo, setRefNo] = useState('');
  const [override, setOverride] = useState({ subject: '', body: '' });
  const [wording, setWording] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const ctx = useMemo(() => buildContext({ company: company || {}, settings, letterDate, refNo }), [company, settings, letterDate, refNo]);

  // Load: a new document (optionally a copy of another) or a saved one.
  useEffect(() => {
    let live = true;
    const from = isNew ? query?.from : params.id;
    if (isNew && !template) return undefined;
    if (!from) {
      setValues(defaultValues(template, buildContext({ company: company || {}, settings })));
      return undefined;
    }
    getOrderDoc(from)
      .then((d) => {
        if (!live) return;
        const t = TEMPLATE_BY_ID[d.template_id];
        if (!t) {
          setError('The template of this document is no longer in the library.');
          return;
        }
        setTemplate(t);
        setValues({ ...defaultValues(t, buildContext({ company: company || {}, settings })), ...d.fields });
        setOverride({ subject: d.subject || '', body: d.body || '' });
        setWording(!!(d.subject || d.body));
        if (!isNew) {
          setRecord(d);
          setLetterDate(d.letter_date || todayISO());
          setRefNo(d.ref_no || '');
        }
      })
      .catch((e) => live && setError(e.message));
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.id, params.template, query?.from]);

  // Warn before leaving with unsaved changes.
  useEffect(() => {
    setLeaveGuard(() => (dirty ? 'Your changes to this document are not saved.' : ''));
    return () => setLeaveGuard(null);
  }, [dirty]);

  const parts = useMemo(() => (template && values ? renderParts(template, values, ctx, wording ? override : {}) : null), [template, values, ctx, override, wording]);

  if (!orderDocsOn(settings)) {
    return (
      <div className="page narrow">
        <EmptyState icon="file-check" title="Order Documents is switched off" message="Switch on Advanced Order Documents in Settings → Features." action={<button className="btn btn-primary" onClick={() => navigate('/parties')}>Open Features</button>} />
      </div>
    );
  }
  if (error || (isNew && !template)) {
    return (
      <div className="page narrow">
        <EmptyState icon="alert" title="Cannot open this document" message={error || 'This template is not in the library.'} action={<button className="btn" onClick={() => navigate('/orderdocs')}>Back to Order Documents</button>} />
      </div>
    );
  }
  if (!template || !values || !parts) return <Spinner />;

  const set = (key, v) => {
    setValues((x) => ({ ...x, [key]: v }));
    setDirty(true);
  };
  const category = CATEGORIES.find((c) => c.id === template.category);
  const dateText = formatDate(letterDate, settings.dateFormat);
  const fileTitle = (record?.title || docTitle(template, parts)).replace(/[\\/:*?"<>|]+/g, '-');

  const startWording = () => {
    // Start from the current text so the user edits what they see.
    setOverride({ subject: parts.subject, body: parts.body });
    setWording(true);
    setDirty(true);
  };
  const resetWording = async () => {
    const ok = await confirm({ title: 'Go back to the template text?', message: 'Your own wording is replaced by the text made from the fields.', confirmText: 'Use template text' });
    if (!ok) return;
    setOverride({ subject: '', body: '' });
    setWording(false);
    setDirty(true);
  };

  const save = async () => {
    const missing = missingFields(template, values);
    if (missing.length) {
      toast.error(`Please fill in: ${missing.join(', ')}`);
      return null;
    }
    setSaving(true);
    try {
      const saved = await saveOrderDoc({
        id: record?.id,
        template_id: template.id,
        category: template.category,
        title: docTitle(template, parts).slice(0, 200),
        recipient: (parts.to[0] || parts.parties[1]?.name || '').slice(0, 200),
        ref_no: refNo,
        letter_date: letterDate,
        fields: values,
        subject: wording ? override.subject : '',
        body: wording ? override.body : '',
      });
      setRecord(saved);
      setRefNo(saved.ref_no);
      setDirty(false);
      setLeaveGuard(null);
      toast.success(`${saved.title} saved`);
      if (!record) navigate(`/orderdocs/${saved.id}`, { replace: true, force: true });
      return saved;
    } catch (e) {
      toast.error(e.message);
      return null;
    } finally {
      setSaving(false);
    }
  };

  /** Print / PDF save first, so the printed reference number is the saved one. */
  const ready = async () => {
    const saved = dirty || !record ? await save() : record;
    // Let the saved reference number reach the sheet before printing.
    if (saved) await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 60)));
    return saved;
  };
  const print = async () => {
    if (await ready()) printCurrent(fileTitle);
  };
  const pdf = async () => {
    if (!(await ready())) return;
    try {
      const path = await savePdf(`${fileTitle}.pdf`, 'A4');
      if (path) toast.success(`PDF saved to ${path}`);
    } catch (e) {
      if (e.unsupported) printCurrent(fileTitle);
      else toast.error(e.message);
    }
  };
  const remove = async () => {
    const ok = await confirm({ title: `Delete ${record.title}?`, message: 'It moves to Deleted in Order Documents → My documents, where you can restore it.', confirmText: 'Delete', danger: true });
    if (!ok) return;
    try {
      await deleteOrderDoc(record.id);
      setDirty(false);
      setLeaveGuard(null);
      toast.success('Moved to Deleted');
      navigate('/orderdocs?tab=saved', { force: true });
    } catch (e) {
      toast.error(e.message);
    }
  };

  const fields = fieldsOf(template);
  return (
    <div className="editor od-editor" data-testid="od-editor">
      <div className="editor-bar no-print">
        <button className="icon-btn" onClick={() => navigate(record ? '/orderdocs?tab=saved' : '/orderdocs')} title="Back to Order Documents" aria-label="Back to Order Documents">
          <Icon name="back" />
        </button>
        <div className="editor-title">
          <h1>{template.title}</h1>
          <span className="muted hide-sm">{category?.label}</span>
          {dirty && <span className="badge">Not saved</span>}
        </div>
        <div className="editor-actions">
          {record && (
            <button className="btn btn-ghost" onClick={() => navigate(`/orderdocs/new/${template.id}?from=${record.id}`)} title="Make a copy" data-testid="od-duplicate">
              <Icon name="copy" /> <span className="hide-sm">Duplicate</span>
            </button>
          )}
          {record && (
            <button className="btn btn-ghost" onClick={remove} title="Delete" aria-label="Delete" data-testid="od-delete-doc">
              <Icon name="trash" />
            </button>
          )}
          <button className="btn" onClick={print} data-testid="od-print">
            <Icon name="printer" /> <span className="hide-sm">Print</span>
          </button>
          <button className="btn" onClick={pdf} data-testid="od-pdf">
            <Icon name="download" /> <span className="hide-sm">PDF</span>
          </button>
          <button className="btn btn-primary" onClick={save} disabled={saving} data-testid="od-save">
            <Icon name="save" /> {saving ? 'Saving…' : 'Save'}
          </button>
        </div>
      </div>
      <div className="editor-body od-body-grid">
        <aside className="editor-form od-form no-print" data-keynav>
          <p className="muted small od-desc">{template.description}</p>
          <div className="grid-2">
            <Field label="Date">
              <input className="input" type="date" value={letterDate} onChange={(e) => { setLetterDate(e.target.value || todayISO()); setDirty(true); }} data-testid="od-date" />
            </Field>
            <Field label="Reference no." hint={record ? '' : 'Filled in when saved'}>
              <TextInput value={refNo} onChange={(v) => { setRefNo(v); setDirty(true); }} placeholder="Automatic" maxLength={60} data-testid="od-ref" />
            </Field>
          </div>
          <div className="grid-2">
            {fields.map((f) => (
              <Field key={f.key} label={f.label} required={!!f.required} hint={f.hint} className={f.half || f.type === 'date' || f.type === 'money' || f.type === 'number' || f.type === 'select' ? '' : 'span-2'}>
                <FieldInput f={f} value={values[f.key] ?? ''} onChange={(v) => set(f.key, v)} />
              </Field>
            ))}
          </div>
          <div className="od-wording">
            {wording ? (
              <>
                <div className="row between">
                  <strong>Your wording</strong>
                  <button className="btn btn-sm btn-ghost" onClick={resetWording} data-testid="od-reset-wording">
                    <Icon name="undo" size={14} /> Template text
                  </button>
                </div>
                <p className="muted small">Fields above no longer change the text below. Blank line = new paragraph; “1.” numbered list; “- ” bullet; **bold**.</p>
                {template.layout !== 'agreement' && (
                  <Field label="Subject">
                    <TextInput value={override.subject} onChange={(v) => { setOverride((o) => ({ ...o, subject: v })); setDirty(true); }} maxLength={500} data-testid="od-subject" />
                  </Field>
                )}
                <Field label="Text">
                  <TextArea rows={16} value={override.body} onChange={(v) => { setOverride((o) => ({ ...o, body: v })); setDirty(true); }} data-testid="od-body" />
                </Field>
              </>
            ) : (
              <button className="btn btn-block" onClick={startWording} data-testid="od-edit-wording">
                <Icon name="edit" /> Edit wording
              </button>
            )}
          </div>
        </aside>
        <section className="od-paper-col">
          <Preview>
            <OrderDocSheet parts={parts} company={company || {}} refNo={refNo || (record ? '' : 'REF/…')} dateText={dateText} accent={settings.documentAccent} />
          </Preview>
        </section>
      </div>
    </div>
  );
}
