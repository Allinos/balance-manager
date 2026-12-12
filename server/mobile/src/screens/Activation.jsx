/** First start: activate with the license key or the account; and the screens shown when a license stops working. */

import { useState } from 'react';
import { Field, Input, useUi } from '../components/ui.jsx';
import InstallBanner from '../components/InstallBanner.jsx';
import { activateWithKey, activateWithLogin, formatKey, refresh, signOut, startTrial } from '../lib/license.js';
import { native } from '../lib/native.js';
import { shortDate, useApp } from '../data.jsx';

function Logo() {
  return (
    <div className="gate-logo">
      <img src="/app/icons/icon-192.png" alt="" />
      <span className="wordmark">
        <span className="wm-doc">Doc</span>
        <span className="wm-gen">Gen</span>
      </span>
    </div>
  );
}

export default function Activation({ onDone, message, trial, embedded = false }) {
  // The browser app can be tried free with an account (15 days, then 3 documents); the Android app has its own free plan.
  const canTry = !native() && !trial;
  const [mode, setMode] = useState(canTry ? 'trial' : 'key');
  const [key, setKey] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(message || '');
  const valid = mode === 'key' ? /^[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(key) : email.includes('@') && password.length > 0;

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      if (mode === 'key') await activateWithKey(key);
      else if (mode === 'trial') await startTrial(email.trim(), password);
      else await activateWithLogin(email.trim(), password);
      await onDone();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={embedded ? 'card form' : 'gate'} data-testid="activation">
      {!embedded && <Logo />}
      <div>
        <h1 className={embedded ? 'card-h' : ''}>{mode === 'trial' ? 'Try DocGen free for 15 days' : 'Activate DocGen'}</h1>
        <p className="muted">
          {mode === 'trial'
            ? 'Sign in with your free DocGen account. Every feature for 15 days, then 3 more documents for free. Your documents stay on this device.'
            : 'Enter your license key once. DocGen remembers it on this device while the license is valid.'}
        </p>
      </div>
      {trial && !embedded && (
        <div className="alert alert-warn" data-testid="trial-ended">
          Your free trial has ended and the {trial.freeDocsLimit} free documents are used. Your documents are kept — enter a license key to continue.
        </div>
      )}
      <div className="segmented" role="tablist">
        {canTry && (
          <button className={mode === 'trial' ? 'active' : ''} onClick={() => setMode('trial')} role="tab" aria-selected={mode === 'trial'} data-testid="mode-trial">
            Free trial
          </button>
        )}
        <button className={mode === 'key' ? 'active' : ''} onClick={() => setMode('key')} role="tab" aria-selected={mode === 'key'} data-testid="mode-key">
          License key
        </button>
        <button className={mode === 'login' ? 'active' : ''} onClick={() => setMode('login')} role="tab" aria-selected={mode === 'login'} data-testid="mode-login">
          Email & password
        </button>
      </div>
      <form className="form" onSubmit={submit}>
        {mode === 'key' ? (
          <Field label="License key" hint="From your account (My License) or the purchase email">
            <Input
              className="input code-input"
              value={key}
              onChange={(v) => setKey(formatKey(v))}
              placeholder="AB12-CD34-EF56"
              autoCapitalize="characters"
              autoComplete="off"
              spellCheck={false}
              inputMode="text"
              data-testid="license-key"
            />
          </Field>
        ) : (
          <>
            <Field label="Email">
              <Input placeholder="you@example.com" type="email" value={email} onChange={setEmail} autoComplete="username" data-testid="login-email" />
            </Field>
            <Field label="Password">
              <Input placeholder="Your password" type="password" value={password} onChange={setPassword} autoComplete="current-password" data-testid="login-password" />
            </Field>
          </>
        )}
        {error && (
          <div className="alert alert-bad" role="alert" data-testid="activation-error">
            {error}
          </div>
        )}
        <button className="btn btn-primary btn-block" disabled={!valid || busy} data-testid="activate">
          {busy ? (mode === 'trial' ? 'Starting…' : 'Activating…') : mode === 'trial' ? 'Start free trial' : 'Activate'}
        </button>
        {mode === 'trial' && (
          <p className="small muted center" style={{ margin: 0 }}>
            No account? <a href="/register">Create a free account</a> — it takes a minute.
          </p>
        )}
      </form>
      <p className="small muted center">
        No license yet? <a href="/account/services">Buy DocGen</a> · One license works on your computer and on your phones.
      </p>
      {!embedded && <InstallBanner />}
    </div>
  );
}

/** License expired, suspended, or not checked online for too long. */
export function Locked() {
  const { lic, reload } = useApp();
  const { toast } = useUi();
  const [busy, setBusy] = useState(false);
  const l = lic.license;
  const text =
    lic.state === 'expired'
      ? `Your DocGen license expired on ${shortDate(l.expiresAt)}. Extend it in your account, then tap “Check again”. Your documents are safe on this phone.`
      : lic.state === 'blocked'
        ? 'Your DocGen license is not active. Please contact info.reynrel@gmail.com.'
        : 'DocGen needs to check your license once. Please connect to the internet and tap “Check again”.';
  const again = async () => {
    setBusy(true);
    try {
      await refresh();
      const next = await reload();
      if (next.state !== 'active') toast(next.state === 'none' ? 'This phone was removed from the license.' : 'The license is still not active.', 'bad');
    } catch (e) {
      toast(e.message, 'bad');
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="gate" data-testid="locked">
      <Logo />
      <h1>{lic.state === 'offline' ? 'Connect to the internet' : 'License not active'}</h1>
      <div className={`alert ${lic.state === 'offline' ? 'alert-info' : 'alert-warn'}`}>{text}</div>
      {lic.state === 'expired' && (
        <a className="btn btn-primary btn-block" href={`/account/services`}>
          Extend license
        </a>
      )}
      <button className="btn btn-block" onClick={again} disabled={busy} data-testid="check-again">
        {busy ? 'Checking…' : 'Check again'}
      </button>
      <button
        className="btn btn-block btn-danger"
        onClick={async () => {
          await signOut();
          await reload();
        }}
      >
        Use another license key
      </button>
    </div>
  );
}

/** Settings → License while the browser app runs on the account's free trial. */
export function TrialSection() {
  const { lic, check } = useApp();
  const { toast } = useUi();
  const [busy, setBusy] = useState(false);
  const t = lic.trial;
  return (
    <div className="page">
      <div className="card" data-testid="trial-card">
        <div className="card-title">
          <h2>Free trial</h2>
          <span className={`license-chip ${lic.state === 'trial' ? '' : 'warn'}`}>{lic.state === 'trial' ? `${t.daysLeft} days left` : 'Trial ended'}</span>
        </div>
        <dl className="kv">
          <dt>Account</dt>
          <dd>{t.account?.email}</dd>
          <dt>Trial ends</dt>
          <dd>{shortDate(t.endsAt)}</dd>
          <dt>Free documents after the trial</dt>
          <dd data-testid="trial-free-left">
            {t.freeDocsLeft} of {t.freeDocsLimit} left
          </dd>
        </dl>
        <p className="small muted">
          After the {t.days}-day trial you can create {t.freeDocsLimit} more documents for free, in total — deleting a document does not give it back.
          Buy DocGen for unlimited documents on this browser, your computer and your phones.
        </p>
        <div className="grid-2" style={{ marginTop: 14 }}>
          <a className="btn btn-primary" href="/account/services" data-testid="trial-buy">
            Buy DocGen
          </a>
          <button
            className="btn"
            data-testid="trial-check"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              try {
                await check(true);
                toast('Trial is up to date');
              } catch (e) {
                toast(e.message, 'bad');
              } finally {
                setBusy(false);
              }
            }}
          >
            Check now
          </button>
        </div>
      </div>
      <Activation onDone={async () => window.location.reload()} trial={t} embedded />
    </div>
  );
}
