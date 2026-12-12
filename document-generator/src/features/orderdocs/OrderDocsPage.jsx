/**
 * /orderdocs — Other Documents (Other Documents feature): the template library by category with search,
 * and the documents already made (search, open, duplicate, delete / restore).
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import Icon from '../../components/Icon.jsx';
import { EmptyState, PageHeader } from '../../components/Common.jsx';
import { useAppData } from '../../hooks/useAppData.jsx';
import { useConfirm, useToast } from '../../hooks/useUi.jsx';
import { useDebounced } from '../../hooks/useShortcuts.js';
import { useRouter } from '../../router/router.jsx';
import { formatDate } from '../../utils/dates.js';
import { orderDocsOn } from '../../config/partyModules.js';
import { PartyModuleSwitches } from '../parties/PartiesPage.jsx';
import { deleteOrderDoc, listOrderDocs, purgeOrderDoc, restoreOrderDoc } from '../../services/orderDocsService.js';
import { CATEGORIES, TEMPLATES, TEMPLATE_BY_ID } from './templates/index.js';

const LAYOUT_LABEL = { letter: 'Letter', certificate: 'Certificate', memo: 'Notice', agreement: 'Agreement' };

/** Templates whose title, description or keywords contain every word typed. */
export function searchTemplates(query, category = '') {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  return TEMPLATES.filter((t) => {
    if (category && t.category !== category) return false;
    if (!words.length) return true;
    const hay = `${t.title} ${t.description} ${(t.keywords || []).join(' ')} ${CATEGORIES.find((c) => c.id === t.category)?.label || ''}`.toLowerCase();
    return words.every((w) => hay.includes(w));
  });
}

function Library({ onPick }) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');
  const list = useMemo(() => searchTemplates(query, category), [query, category]);
  const groups = CATEGORIES.map((c) => ({ ...c, items: list.filter((t) => t.category === c.id) })).filter((g) => g.items.length);
  return (
    <>
      <div className="od-toolbar">
        <div className="search">
          <Icon name="search" size={16} />
          <input className="input" placeholder={`Search ${TEMPLATES.length} templates — e.g. offer letter, NOC, reminder`} value={query} onChange={(e) => setQuery(e.target.value)} data-testid="od-search" autoFocus />
          {query && (
            <button className="icon-btn" onClick={() => setQuery('')} aria-label="Clear search">
              <Icon name="x" size={14} />
            </button>
          )}
        </div>
      </div>
      <div className="od-cats" role="tablist" aria-label="Categories">
        <button role="tab" aria-selected={!category} className={`od-cat ${!category ? 'active' : ''}`} onClick={() => setCategory('')} data-testid="od-cat-all">
          All <span className="od-count">{TEMPLATES.length}</span>
        </button>
        {CATEGORIES.map((c) => {
          const n = TEMPLATES.filter((t) => t.category === c.id).length;
          if (!n) return null;
          return (
            <button key={c.id} role="tab" aria-selected={category === c.id} className={`od-cat ${category === c.id ? 'active' : ''}`} onClick={() => setCategory(c.id)} data-testid={`od-cat-${c.id}`}>
              <Icon name={c.icon} size={14} /> {c.label} <span className="od-count">{n}</span>
            </button>
          );
        })}
      </div>
      {groups.length === 0 ? (
        <div className="card">
          <EmptyState icon="search" title="No template matches" message="Try another word, e.g. “letter”, “certificate” or “agreement”." />
        </div>
      ) : (
        groups.map((g) => (
          <section key={g.id} className="od-group">
            <h2 className="od-group-title">
              <Icon name={g.icon} size={16} /> {g.label}
              <span className="muted small">{g.description}</span>
            </h2>
            <div className="od-grid">
              {g.items.map((t) => (
                <button key={t.id} className="od-card" onClick={() => onPick(t)} data-testid={`od-template-${t.id}`}>
                  <span className="od-card-top">
                    <strong>{t.title}</strong>
                    <span className="od-badge">{LAYOUT_LABEL[t.layout || 'letter']}</span>
                  </span>
                  <span className="muted small">{t.description}</span>
                </button>
              ))}
            </div>
          </section>
        ))
      )}
    </>
  );
}

function Saved() {
  const { settings } = useAppData();
  const { navigate } = useRouter();
  const toast = useToast();
  const confirm = useConfirm();
  const [rows, setRows] = useState(null);
  const [search, setSearch] = useState('');
  const [deleted, setDeleted] = useState(false);
  const q = useDebounced(search, 200);

  const load = useCallback(() => {
    listOrderDocs({ search: q, deleted })
      .then(setRows)
      .catch((e) => toast.error(e.message));
  }, [q, deleted, toast]);
  useEffect(load, [load]);

  const remove = async (d) => {
    const ok = await confirm({ title: `Delete ${d.title}?`, message: 'It moves to Deleted, where you can restore it.', confirmText: 'Delete', danger: true });
    if (!ok) return;
    try {
      await deleteOrderDoc(d.id);
      toast.success('Moved to Deleted');
      load();
    } catch (e) {
      toast.error(e.message);
    }
  };
  const restore = async (d) => {
    try {
      await restoreOrderDoc(d.id);
      toast.success(`${d.title} restored`);
      load();
    } catch (e) {
      toast.error(e.message);
    }
  };
  const purge = async (d) => {
    const ok = await confirm({ title: `Delete ${d.title} for good?`, message: 'This cannot be undone.', confirmText: 'Delete for good', danger: true });
    if (!ok) return;
    try {
      await purgeOrderDoc(d.id);
      load();
    } catch (e) {
      toast.error(e.message);
    }
  };

  return (
    <>
      <div className="od-toolbar">
        <div className="search">
          <Icon name="search" size={16} />
          <input className="input" placeholder="Search title, name or reference…" value={search} onChange={(e) => setSearch(e.target.value)} data-testid="od-saved-search" />
        </div>
        <button className={`btn btn-ghost btn-sm ${deleted ? 'active' : ''}`} onClick={() => setDeleted((d) => !d)} data-testid="od-show-deleted">
          <Icon name={deleted ? 'back' : 'trash'} size={14} /> {deleted ? 'Back' : 'Deleted'}
        </button>
      </div>
      <div className="card table-card">
        {rows && rows.length === 0 ? (
          <EmptyState
            icon={search ? 'search' : 'file-check'}
            title={search ? 'Nothing found' : deleted ? 'Nothing deleted' : 'No documents made yet'}
            message={search || deleted ? '' : 'Choose a template in the Library to make your first one.'}
          />
        ) : (
          <table className="table" data-testid="od-saved-table">
            <thead>
              <tr>
                <th>Document</th>
                <th>Type</th>
                <th>Date</th>
                <th className="actions-col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {(rows || []).map((d) => {
                const t = TEMPLATE_BY_ID[d.template_id];
                return (
                  <tr key={d.id} onDoubleClick={() => !deleted && navigate(`/orderdocs/${d.id}`)}>
                    <td>
                      <button className="link doc-link" onClick={() => navigate(`/orderdocs/${d.id}`)} disabled={deleted}>
                        <Icon name="file-check" size={15} />
                        {d.title}
                      </button>
                      <div className="muted small">{d.ref_no}</div>
                    </td>
                    <td className="truncate">{t ? CATEGORIES.find((c) => c.id === t.category)?.label : d.category}</td>
                    <td className="nowrap">{formatDate(d.letter_date, settings.dateFormat)}</td>
                    <td className="actions-col">
                      {deleted ? (
                        <div className="row-actions">
                          <button className="btn btn-sm" onClick={() => restore(d)}>
                            <Icon name="undo" size={14} /> Restore
                          </button>
                          <button className="icon-btn" title="Delete for good" aria-label="Delete for good" onClick={() => purge(d)}>
                            <Icon name="trash" size={15} />
                          </button>
                        </div>
                      ) : (
                        <div className="row-actions">
                          <button className="icon-btn" title="Open" aria-label="Open" onClick={() => navigate(`/orderdocs/${d.id}`)}>
                            <Icon name="eye" size={15} />
                          </button>
                          <button className="icon-btn" title="Duplicate" aria-label="Duplicate" onClick={() => navigate(`/orderdocs/new/${d.template_id}?from=${d.id}`)} disabled={!t}>
                            <Icon name="copy" size={15} />
                          </button>
                          <button className="icon-btn" title="Delete" aria-label="Delete" onClick={() => remove(d)} data-testid="od-delete">
                            <Icon name="trash" size={15} />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}

export default function OrderDocsPage({ query }) {
  const { settings } = useAppData();
  const { navigate } = useRouter();
  const [tab, setTab] = useState(query?.tab === 'saved' ? 'saved' : 'library');

  if (!orderDocsOn(settings)) {
    return (
      <div className="page narrow" data-testid="orderdocs-off">
        <PageHeader title="Other Documents" subtitle="Switch on Other Documents to use the library." />
        <div className="card card-pad">
          <PartyModuleSwitches />
        </div>
      </div>
    );
  }
  return (
    <div className="page" data-testid="orderdocs">
      <PageHeader
        title="Other Documents"
        subtitle={`Other Business-Related Documents · ${TEMPLATES.length} ready-made letters, certificates, notices and agreements, printed on your letterhead.`}
        actions={
          <div className="segmented" role="tablist">
            <button role="tab" aria-selected={tab === 'library'} className={tab === 'library' ? 'active' : ''} onClick={() => setTab('library')} data-testid="od-tab-library">
              Library
            </button>
            <button role="tab" aria-selected={tab === 'saved'} className={tab === 'saved' ? 'active' : ''} onClick={() => setTab('saved')} data-testid="od-tab-saved">
              My documents
            </button>
          </div>
        }
      />
      {tab === 'library' ? <Library onPick={(t) => navigate(`/orderdocs/new/${t.id}`)} /> : <Saved />}
    </div>
  );
}
