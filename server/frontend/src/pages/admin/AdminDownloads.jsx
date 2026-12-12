/**
 * Admin → Downloads: what customers can download from their account and the purchase email.
 *   Windows / macOS / Linux — switch on/off; upload the installer, or give a link (e.g. a GitHub release).
 *   Mobile — switch DocGen Mobile on/off (customers get the /mobile installation page).
 *   Free trial — a separate, public installer per platform (or a link) for the /free-download page. Only these files
 *   are public; the installers above stay for customers with a license.
 */

import { useEffect, useState } from 'react';
import { adminApi, dateTime } from '../../api.js';
import { Check, ErrorText, Input, Spinner, useDialog, useLoad, useToast } from '../../components/ui.jsx';

const size = (bytes) => (bytes >= 1048576 ? `${(bytes / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`);

export default function AdminDownloads() {
  const toast = useToast();
  const dialog = useDialog();
  const { data, loading, error, reload } = useLoad(() => adminApi.get('/downloads'), []);
  const [busy, setBusy] = useState('');
  const [settings, setSettings] = useState(null);
  const [dirty, setDirty] = useState(false);
  const [saveError, setSaveError] = useState(null);
  const [uploadError, setUploadError] = useState(null);
  useEffect(() => {
    if (data) setSettings(structuredClone(data.settings));
  }, [data]);
  if (loading || !settings) return error ? <ErrorText error={error} /> : <Spinner />;

  const change = (platform, patch) => {
    setSettings({ ...settings, [platform]: { ...settings[platform], ...patch } });
    setDirty(true);
  };
  const save = async () => {
    setSaveError(null);
    try {
      const r = await adminApi.put('/downloads/settings', settings);
      setSettings(r.settings);
      setDirty(false);
      toast('Downloads updated. Customers see the change at once.');
    } catch (e) {
      setSaveError(e);
    }
  };
  const upload = async (platform, file, trial = false) => {
    if (!file) return;
    const allowed = data?.platforms?.find((p) => p.id === platform)?.extensions || [];
    const ext = (file.name.match(/\.[^.]+$/) || [''])[0].toLowerCase();
    setUploadError(null);
    if (allowed.length && !allowed.includes(ext)) return setUploadError({ message: `This installer must be ${allowed.join(', ')} — "${file.name}" is not.` });
    if (file.size > 600 * 1024 * 1024) return setUploadError({ message: `${file.name} is larger than 600 MB. Paste a download link (e.g. a GitHub release) instead.` });
    const form = new FormData();
    form.append('file', file);
    setBusy(trial ? `trial-${platform}` : platform);
    try {
      await adminApi.post(trial ? `/downloads/free-trial/${platform}` : `/downloads/${platform}`, form);
      toast(trial ? `${file.name} uploaded. Anyone can download it now on the Free Download page.` : `${file.name} uploaded. Paying customers can download it now.`);
      reload();
    } catch (e) {
      setUploadError({ message: `Upload of ${file.name} failed: ${e.message}` });
    } finally {
      setBusy('');
    }
    return undefined;
  };
  const remove = async (p, installer, trial = false) => {
    const ok = await dialog.confirm({
      title: trial ? `Remove the ${p.label} free trial?` : `Remove the ${p.label} installer?`,
      message: trial ? `${installer.fileName} will no longer be offered on the Free Download page.` : `${installer.fileName} will no longer be offered to customers.`,
      confirmLabel: 'Remove',
      danger: true,
    });
    if (!ok) return;
    await adminApi.del(trial ? `/downloads/free-trial/${p.id}` : `/downloads/${p.id}`);
    toast(trial ? 'Free trial removed' : 'Installer removed');
    reload();
  };

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Downloads</h1>
          <p className="muted">
            What customers with a license can download — in their account (Downloads), after payment and in the purchase email.
          </p>
        </div>
        <button className="btn btn-primary" onClick={save} disabled={!dirty} data-testid="save-downloads">
          Save changes
        </button>
      </div>
      <ErrorText error={saveError} />
      <div data-testid="upload-error">
        <ErrorText error={uploadError} />
      </div>
      <div className="download-admin-list">
        {data.platforms.map((p) => {
          const installer = data.installers.find((i) => i.platform === p.id);
          const s = settings[p.id];
          const offered = s.enabled && (installer || s.url);
          return (
            <section key={p.id} className="card download-admin" data-testid={`admin-download-${p.id}`}>
              <div className="download-admin-head">
                <h3>{p.label}</h3>
                <Check checked={s.enabled} onChange={(v) => change(p.id, { enabled: v })} label="Offer to customers" />
                <span className={`badge ${offered ? 'tone-good' : 'tone-muted'}`}>{offered ? 'Available' : s.enabled ? 'Nothing to download yet' : 'Hidden'}</span>
              </div>
              <div className="installer-row">
                <strong>Installer file</strong>
                <span className={installer ? '' : 'muted'}>
                  {installer ? (
                    <>
                      {installer.fileName}{' '}
                      <span className="muted small">
                        · {size(installer.size)} · uploaded {dateTime(installer.uploadedAt)}
                      </span>
                    </>
                  ) : (
                    `No file (${p.extensions.join(', ')})`
                  )}
                </span>
                <span className="row">
                  <label className={`btn btn-sm ${installer ? '' : 'btn-primary'}`}>
                    {busy === p.id ? 'Uploading…' : installer ? 'Replace' : 'Upload'}
                    <input
                      type="file"
                      hidden
                      accept={p.extensions.join(',')}
                      disabled={!!busy}
                      onChange={(e) => {
                        upload(p.id, e.target.files[0]);
                        e.target.value = '';
                      }}
                      data-testid={`upload-${p.id}`}
                    />
                  </label>
                  {installer && (
                    <button type="button" className="btn btn-sm" onClick={() => remove(p, installer)}>
                      Remove
                    </button>
                  )}
                </span>
              </div>
              <div className="installer-row">
                <strong>Or a link</strong>
                <Input
                  value={s.url}
                  onChange={(v) => change(p.id, { url: v })}
                  placeholder="https://… (used when no file is uploaded)"
                  data-testid={`link-${p.id}`}
                />
                <span />
              </div>
            </section>
          );
        })}
        <section className="card download-admin" data-testid="admin-download-trial">
          <div className="download-admin-head">
            <h3>Free trial (public, shown on /free-download)</h3>
            <span className={`badge ${(data.trialInstallers || []).length || data.platforms.some((p) => settings[p.id].trialUrl) ? 'tone-good' : 'tone-muted'}`}>
              {(data.trialInstallers || []).length || data.platforms.some((p) => settings[p.id].trialUrl) ? 'On the website' : 'Coming soon on the website'}
            </span>
          </div>
          <p className="muted small" style={{ margin: 0 }}>
            The 15-day trial build of the desktop software. Anyone can download these files from the{' '}
            <a href="/free-download" target="_blank" rel="noreferrer">
              Free Download page
            </a>{' '}
            without signing in — upload only the trial version here, never the licensed installers above. Without a file or link the page says
            “coming soon”.
          </p>
          {data.platforms.map((p) => {
            const trial = (data.trialInstallers || []).find((i) => i.platform === p.id);
            return (
              <div key={p.id} className="trial-admin-platform" data-testid={`admin-trial-${p.id}`}>
                <div className="installer-row">
                  <strong>{p.label} trial</strong>
                  <span className={trial ? '' : 'muted'}>
                    {trial ? (
                      <>
                        {trial.fileName}{' '}
                        <span className="muted small">
                          · {size(trial.size)} · uploaded {dateTime(trial.uploadedAt)}
                        </span>
                      </>
                    ) : (
                      `No file (${p.extensions.join(', ')})`
                    )}
                  </span>
                  <span className="row">
                    <label className="btn btn-sm">
                      {busy === `trial-${p.id}` ? 'Uploading…' : trial ? 'Replace' : 'Upload trial'}
                      <input
                        type="file"
                        hidden
                        accept={p.extensions.join(',')}
                        disabled={!!busy}
                        onChange={(e) => {
                          upload(p.id, e.target.files[0], true);
                          e.target.value = '';
                        }}
                        data-testid={`upload-trial-${p.id}`}
                      />
                    </label>
                    {trial && (
                      <button type="button" className="btn btn-sm" onClick={() => remove(p, trial, true)} data-testid={`remove-trial-${p.id}`}>
                        Remove
                      </button>
                    )}
                  </span>
                </div>
                <div className="installer-row">
                  <strong>Or a trial link</strong>
                  <Input
                    value={settings[p.id].trialUrl || ''}
                    onChange={(v) => change(p.id, { trialUrl: v })}
                    placeholder="https://… (used when no trial file is uploaded)"
                    data-testid={`trial-link-${p.id}`}
                  />
                  <span />
                </div>
              </div>
            );
          })}
        </section>
        <section className="card download-admin" data-testid="admin-download-mobile">
          <div className="download-admin-head">
            <h3>Mobile (DocGen Mobile)</h3>
            <Check checked={settings.mobile.enabled} onChange={(v) => change('mobile', { enabled: v })} label="Offer to customers" />
            <span className={`badge ${settings.mobile.enabled ? 'tone-good' : 'tone-muted'}`}>{settings.mobile.enabled ? 'Available' : 'Hidden'}</span>
          </div>
          <p className="muted small" style={{ margin: 0 }}>
            The installable web app for Android and iPhone. Customers get a “Get the mobile app” button that opens the{' '}
            <a href="/mobile" target="_blank" rel="noreferrer">
              installation page
            </a>
            ; the website shows a “DocGen on Mobile” section. How many phones a license may use is set per product (Products &amp; pricing) and per
            license (Licenses).
          </p>
        </section>
      </div>
      <p className="muted small">File links are personal: 30 minutes on the website, 7 days in emails, and only for customers with an active license.</p>
    </>
  );
}
