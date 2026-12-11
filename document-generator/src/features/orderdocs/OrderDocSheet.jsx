/**
 * One Order Document on A4 paper: letterhead, reference and date, recipient, subject, body, signature and — per
 * layout — the acceptance slip (letters), the title band (certificates), To/From table (memos) or the parties,
 * signatures and witnesses (agreements). Screen and print use the same markup (print.css / orderdocs.css).
 */

import { Fragment } from 'react';
import { inline, parseBody } from './render.js';
import { vatNumberLabel } from '../../config/countries.js';

function Inline({ text }) {
  return inline(text).map((part, i) => (typeof part === 'string' ? <Fragment key={i}>{part}</Fragment> : <strong key={i}>{part.bold}</strong>));
}

function Body({ text }) {
  return parseBody(text).map((b, i) => {
    if (b.type === 'h') return <h3 key={i} className="od-h"><Inline text={b.text} /></h3>;
    if (b.type === 'ol')
      return (
        <ol key={i} start={b.start} className="od-list">
          {b.items.map((t, j) => <li key={j}><Inline text={t} /></li>)}
        </ol>
      );
    if (b.type === 'ul')
      return (
        <ul key={i} className="od-list">
          {b.items.map((t, j) => <li key={j}><Inline text={t} /></li>)}
        </ul>
      );
    if (b.type === 'table')
      return (
        <table key={i} className="od-table">
          <thead>
            <tr>{b.rows[0].map((c, j) => <th key={j}><Inline text={c} /></th>)}</tr>
          </thead>
          <tbody>
            {b.rows.slice(1).map((r, k) => (
              <tr key={k}>{r.map((c, j) => <td key={j}><Inline text={c} /></td>)}</tr>
            ))}
          </tbody>
        </table>
      );
    return (
      <p key={i} className="od-p">
        {b.text.split('\n').map((l, j) => (
          <Fragment key={j}>
            {j > 0 && <br />}
            <Inline text={l} />
          </Fragment>
        ))}
      </p>
    );
  });
}

export function Letterhead({ company, accent }) {
  const cityLine = [company.city, company.state, company.pin].filter(Boolean).join(', ');
  const contact = [company.phone && `Tel: ${company.phone}`, company.email, company.website].filter(Boolean);
  const ids = [company.gstin && `GSTIN: ${company.gstin}`, company.vat_number && `${vatNumberLabel(company)}: ${company.vat_number}`].filter(Boolean);
  return (
    <header className="od-head" style={{ '--od-accent': accent }}>
      {company.logo && <img className="od-logo" src={company.logo} alt="" />}
      <div className="od-head-text">
        <div className="od-company">{company.name || 'Your Company'}</div>
        {company.legal_name && company.legal_name !== company.name && <div className="od-legal">{company.legal_name}</div>}
        <div className="od-addr">{[company.address, cityLine, company.country && company.country !== 'India' ? company.country : ''].filter(Boolean).join(', ')}</div>
        {contact.length > 0 && <div className="od-contact">{contact.join('  ·  ')}</div>}
        {ids.length > 0 && <div className="od-contact">{ids.join('  ·  ')}</div>}
      </div>
    </header>
  );
}

function Signature({ parts, company, showSeal = true }) {
  return (
    <div className="od-sign">
      {parts.closing && <div>{parts.closing}</div>}
      <div className="od-sign-for">For {company.name || 'Your Company'}</div>
      <div className="od-sign-space">
        {showSeal && company.stamp && <img className="od-stamp" src={company.stamp} alt="" />}
        {company.signature && <img className="od-signature" src={company.signature} alt="" />}
      </div>
      {parts.signatory.name && <div className="od-sign-name">{parts.signatory.name}</div>}
      <div className="od-sign-title">{parts.signatory.title}</div>
    </div>
  );
}

/** @param {{parts: ReturnType<import('./render.js').renderParts>, company: object, refNo: string, dateText: string, accent?: string}} props */
export default function OrderDocSheet({ parts, company, refNo, dateText, accent = '#1f4fd8' }) {
  const { layout } = parts;
  return (
    <article className={`od-sheet od-${layout}`} style={{ '--od-accent': accent }} data-testid="od-sheet">
      <Letterhead company={company} accent={accent} />

      {layout !== 'memo' && (
        <div className="od-refline">
          <span>{refNo ? `Ref: ${refNo}` : ''}</span>
          <span>Date: {dateText}</span>
        </div>
      )}

      {(layout === 'certificate' || layout === 'agreement') && <h1 className="od-title">{parts.title}</h1>}

      {layout === 'memo' && (
        <>
          <h1 className="od-title od-title-memo">{parts.title}</h1>
          <table className="od-memo">
            <tbody>
              {parts.memo?.to && (
                <tr>
                  <th>To</th>
                  <td>{parts.memo.to}</td>
                </tr>
              )}
              <tr>
                <th>From</th>
                <td>{parts.memo?.from}</td>
              </tr>
              <tr>
                <th>Date</th>
                <td>{dateText}</td>
              </tr>
              {refNo && (
                <tr>
                  <th>Ref.</th>
                  <td>{refNo}</td>
                </tr>
              )}
              {parts.subject && (
                <tr>
                  <th>Subject</th>
                  <td><strong>{parts.subject}</strong></td>
                </tr>
              )}
            </tbody>
          </table>
        </>
      )}

      {layout === 'letter' && parts.to.length > 0 && (
        <div className="od-to">
          <div>To,</div>
          {parts.to.map((l, i) => (
            <div key={i} className={i === 0 ? 'od-to-name' : ''}>
              {l}
            </div>
          ))}
        </div>
      )}
      {layout === 'certificate' && parts.to.length > 0 && <div className="od-to">{parts.to.map((l, i) => <div key={i}>{l}</div>)}</div>}

      {layout !== 'memo' && layout !== 'agreement' && parts.subject && (
        <div className="od-subject">
          <strong>Subject: </strong>
          <Inline text={parts.subject} />
        </div>
      )}

      {layout === 'agreement' && parts.parties.length > 0 && (
        <div className="od-parties">
          <p className="od-p">This agreement is made on {dateText} between:</p>
          {parts.parties.map((p, i) => (
            <p key={i} className="od-p od-party">
              <strong>{p.name}</strong>
              {p.details ? `, ${String(p.details).replace(/\n/g, ', ')}` : ''} (hereinafter the <strong>“{p.role}”</strong>)
              {i < parts.parties.length - 1 ? ';' : '.'}
            </p>
          ))}
        </div>
      )}

      {parts.salutation && layout !== 'agreement' && layout !== 'memo' && <p className={`od-p od-salute ${layout === 'certificate' ? 'od-center' : ''}`}>{parts.salutation}</p>}

      <div className="od-body">
        <Body text={parts.body} />
      </div>

      {layout === 'agreement' ? (
        <div className="od-agree-sign">
          {(parts.parties.length ? parts.parties : [{ role: 'First Party', name: company.name }, { role: 'Second Party', name: '' }]).map((p, i) => (
            <div key={i} className="od-agree-box">
              <div className="od-muted">For and on behalf of the {p.role}</div>
              <div className="od-line" />
              <div className="od-sign-name">{p.name}</div>
              <div className="od-muted">Name, designation & signature</div>
            </div>
          ))}
          {parts.witnesses &&
            [1, 2].map((n) => (
              <div key={`w${n}`} className="od-agree-box">
                <div className="od-muted">Witness {n}</div>
                <div className="od-line" />
                <div className="od-muted">Name & address</div>
              </div>
            ))}
        </div>
      ) : (
        <Signature parts={parts} company={company} />
      )}

      {(parts.enclosures.length > 0 || parts.cc.length > 0) && (
        <div className="od-encl">
          {parts.enclosures.length > 0 && (
            <div>
              <strong>Encl.:</strong> {parts.enclosures.length === 1 ? parts.enclosures[0] : null}
              {parts.enclosures.length > 1 && (
                <ol className="od-list">
                  {parts.enclosures.map((e, i) => <li key={i}>{e}</li>)}
                </ol>
              )}
            </div>
          )}
          {parts.cc.length > 0 && (
            <div>
              <strong>Copy to:</strong> {parts.cc.join('; ')}
            </div>
          )}
        </div>
      )}

      {parts.acceptance && (
        <div className="od-accept">
          <div className="od-accept-title">Acknowledgement</div>
          <Body text={parts.acceptance} />
          <div className="od-accept-sign">
            <span>Signature: ____________________</span>
            <span>Date: ______________</span>
          </div>
        </div>
      )}
    </article>
  );
}
