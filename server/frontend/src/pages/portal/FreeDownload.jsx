/**
 * /free-download: the public 15-day free trial of DocGen Desktop. Only the trial installers the admin uploads in
 * Admin → Downloads → "Free trial" (or a trial link) are offered here — never the licensed installers of the client
 * panel. The files come from GET /api/free-download/:platform (backend/src/app.js); the list is part of the website
 * data (sitePayload → freeTrial), so the page is complete in the server-rendered HTML. Nothing uploaded yet →
 * "coming soon" with a link to Help & Support.
 */

import { Link } from 'react-router-dom';
import { bootSite, clientApi, money } from '../../api.js';
import { useLoad } from '../../components/ui.jsx';
import Icon from '../../components/Icons.jsx';
import { fileSize, PLATFORM_INFO } from '../../components/Downloads.jsx';
import { SiteFooter, SiteHeader } from '../../App.jsx';
import { PLAY_STORE_URL } from '../../constants.js';

export const TRIAL_DAYS = 15;
/** Documents that can still be created after the trial, in total (deleting one does not give it back). */
export const FREE_DOCS_AFTER_TRIAL = 3;

const INCLUDED = [
  ['zap', `${TRIAL_DAYS} days free`, 'The full desktop software: GST invoices, quotations, delivery challans, receipts, letters and every other document type, with the templates.'],
  ['monitor', 'Works offline', 'No internet needed to create, print or save documents as PDF. Your business data stays on your computer — never uploaded.'],
  ['lock', 'No payment details', 'Download and install without a card or UPI. Nothing renews automatically.'],
  ['key', 'Then a license — only if you like it', 'After the trial, buy a license (pay once for the period you choose) and sign in with your account to keep using DocGen.'],
];

const REQUIREMENTS = [
  ['windows', 'Windows', 'Windows 10 or 11, 64-bit. The installer adds Microsoft Edge WebView2 when it is missing (needs internet once).'],
  ['macos', 'macOS', 'macOS 10.15 (Catalina) or later, Apple Silicon or Intel.'],
  ['linux', 'Linux', '64-bit Ubuntu, Debian, Fedora and similar distributions (AppImage, .deb or .rpm).'],
];

const STEPS = {
  windows: [
    'Download the installer (.exe) and open it.',
    'If Windows SmartScreen says “Windows protected your PC”, click More info → Run anyway. It appears for new installers that few people have downloaded yet.',
    'Follow the installer (it installs for your Windows user and needs no administrator rights).',
    'Open DocGen from the Start menu, add your business details and create your first document.',
  ],
  macos: [
    'Download the .dmg file and open it.',
    'Drag DocGen into the Applications folder.',
    'The first time, Control-click (right-click) DocGen → Open. If macOS still blocks it, open System Settings → Privacy & Security → Open Anyway.',
    'Add your business details and create your first document.',
  ],
  linux: [
    'AppImage: make it executable (chmod +x DocGen*.AppImage) and double-click it.',
    '.deb (Ubuntu, Debian): sudo apt install ./DocGen*.deb',
    '.rpm (Fedora): sudo dnf install ./DocGen*.rpm',
    'Open DocGen from your applications menu.',
  ],
};

export const FREE_DOWNLOAD_FAQ = [
  ['Is the DocGen free trial really free?', `Yes. The trial is free for ${TRIAL_DAYS} days, with no payment details and no automatic renewal. You pay only if you decide to buy a license.`],
  [`What happens after ${TRIAL_DAYS} days?`, `You can still create ${FREE_DOCS_AFTER_TRIAL} more documents for free (in total — deleting a document does not give it back). After that DocGen asks you to buy a license or sign in with an account that has one. Your documents, customers and products stay on your computer, so you continue right where you left off.`],
  ['Do I need internet?', 'Only to download and install DocGen (and, after the trial, to activate your license). Creating, printing and saving documents works offline.'],
  ['Windows says “Windows protected your PC”. Is DocGen safe?', 'This SmartScreen message appears for new installers that have not been downloaded by many people yet. Click More info → Run anyway. Download DocGen only from this website.'],
  ['Can I use DocGen on my phone?', 'Yes. DocGen for Android is free to start on Google Play. With a license you can also use DocGen Mobile, the installable web app for Android and iPhone.'],
  ['The download is not available yet. How do I get it?', 'Leave your email or phone number in Help & Support and we will send you the link as soon as the free version is ready.'],
];

/** The trial installers from the website data: [{ platform, label, type: 'file'|'link', url, fileName?, size? }]. */
const trialFiles = (data) => (Array.isArray(data?.freeTrial) ? data.freeTrial : []);

export default function FreeDownloadPage() {
  const { data } = useLoad(() => clientApi.get('/site'), [], bootSite());
  const files = trialFiles(data);
  const product = data?.products?.[0];
  const from = product?.prices?.length ? Math.min(...product.prices.map((p) => p.price)) : null;
  const androidUrl = data?.site?.androidAppUrl || PLAY_STORE_URL;
  return (
    <div className="site">
      <SiteHeader nav />
      <main data-testid="free-download-page">
        <section className="lp-section free-hero">
          <span className="lp-eyebrow">Free Download</span>
          <h1>Download DocGen free for {TRIAL_DAYS} days</h1>
          <p className="lp-lead">
            Invoice, quotation and business document software for Windows, macOS and Linux. Try every feature for a month — offline, without payment
            details.
          </p>
          {files.length ? (
            <div className="download-grid free-files" data-testid="free-download-list">
              {files.map((f) => {
                const info = PLATFORM_INFO[f.platform];
                return (
                  <section key={f.platform} className="card download-tile" data-testid={`free-tile-${f.platform}`}>
                    <span className="download-tile-icon">
                      <Icon name={info?.icon || 'monitor'} size={24} />
                    </span>
                    <div className="download-tile-body">
                      <h2>DocGen for {f.label}</h2>
                      <p className="muted small">{info?.text}</p>
                      {f.fileName && (
                        <p className="muted small mono">
                          {f.fileName}
                          {f.size ? ` · ${fileSize(f.size)}` : ''}
                        </p>
                      )}
                    </div>
                    <a
                      className="btn btn-primary"
                      href={f.url}
                      {...(f.type === 'link' ? { target: '_blank', rel: 'noopener noreferrer' } : { download: f.fileName || true })}
                      data-testid={`free-download-${f.platform}`}
                    >
                      <Icon name="download" size={16} /> Free Download
                    </a>
                  </section>
                );
              })}
            </div>
          ) : (
            <div className="card free-soon" data-testid="free-download-soon">
              <Icon name="clock" size={22} />
              <div>
                <h2>The free version is coming soon</h2>
                <p>
                  We are preparing the {TRIAL_DAYS}-day trial download. Leave your email or phone number in{' '}
                  <Link to="/support">Help &amp; Support</Link> (topic “Installing DocGen”) and we will send you the link as soon as it is ready.
                </p>
                <div className="hero-cta">
                  <Link className="btn btn-primary" to="/support" data-testid="free-download-notify">
                    Notify me — Help &amp; Support
                  </Link>
                  <a className="btn" href="/#pricing">
                    {from !== null ? `Buy a license — from ${money(from, product.currency)}` : 'See pricing'}
                  </a>
                </div>
              </div>
            </div>
          )}
        </section>

        <div className="lp-band">
          <section className="lp-section">
            <div className="lp-head">
              <h2 className="lp-title">What the free version includes</h2>
            </div>
            <div className="features features-2">
              {INCLUDED.map(([icon, title, text]) => (
                <div key={title} className="feature">
                  <span className="feature-icon">
                    <Icon name={icon} size={20} />
                  </span>
                  <h3>{title}</h3>
                  <p>{text}</p>
                </div>
              ))}
            </div>
          </section>
        </div>

        <section className="lp-section" id="requirements">
          <div className="lp-head">
            <h2 className="lp-title">System requirements &amp; installation</h2>
          </div>
          <div className="install-grid">
            {REQUIREMENTS.map(([id, label, text]) => (
              <section key={id} className="card install-card" id={`install-${id}`}>
                <h3>{label}</h3>
                <p className="muted small">{text}</p>
                <ol>
                  {STEPS[id].map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ol>
              </section>
            ))}
          </div>
        </section>

        <div className="lp-band">
          <section className="lp-section mobile-options">
            <div className="lp-head">
              <h2 className="lp-title">On your phone</h2>
              <p className="lp-lead">DocGen also runs on Android and iPhone.</p>
            </div>
            <div className="install-grid two">
              <section className="card install-card">
                <h3>DocGen for Android — free to start</h3>
                <p className="muted small">The Google Play app: bills, payments, a customer ledger and reminders, with a free account. Android 7 or newer.</p>
                <a className="btn btn-primary" href={androidUrl} target="_blank" rel="noopener noreferrer" data-testid="free-android">
                  <Icon name="phone" size={16} /> Get it on Google Play
                </a>
              </section>
              <section className="card install-card">
                <h3>DocGen Mobile — the web app</h3>
                <p className="muted small">Installs from the browser on Android and iPhone, with the same document types and templates. Included with a license.</p>
                <Link className="btn" to="/mobile" data-testid="free-mobile">
                  How to install DocGen Mobile
                </Link>
              </section>
            </div>
          </section>
        </div>

        <section className="lp-section narrow" id="faq">
          <div className="lp-head">
            <h2 className="lp-title">Free download — questions</h2>
          </div>
          <div className="faq">
            {FREE_DOWNLOAD_FAQ.map(([q, a]) => (
              <details key={q}>
                <summary>{q}</summary>
                <p>{a}</p>
              </details>
            ))}
          </div>
          <p className="center muted" style={{ marginTop: 20 }}>
            More help: <Link to="/articles">Articles &amp; guides</Link> · <Link to="/support">Help &amp; Support</Link>
          </p>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
