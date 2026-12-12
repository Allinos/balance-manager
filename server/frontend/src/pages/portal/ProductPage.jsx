/**
 * Public product page: what DocGen is, what it looks like, price cards per license duration, DocGen Mobile,
 * comparison and a short FAQ. Also the numbers band, business-type tabs, three steps and the partner band (HomeSections.jsx), and the intro video, saved customers / products and the 18 document types (Showcase.jsx). Headline, screenshots and videos come from Admin → Website; prices from Admin → Products.
 */

import { useState } from 'react';
import { Link } from 'react-router-dom';
import { bootSite, clientApi, money } from '../../api.js';
import { Spinner, useLoad } from '../../components/ui.jsx';
import Icon from '../../components/Icons.jsx';
import CountryPicker, { payMethods, useCountrySite } from '../../components/CountryPicker.jsx';
import { SiteFooter, SiteHeader } from '../../App.jsx';
import { ProblemSection } from './Pitch.jsx';
import { DocTypes, IntroVideo, SavedOnce } from './Showcase.jsx';
import { AndroidAppSection } from './AndroidApp.jsx';
import { BusinessTypes, HowItWorks, PartnerBand, StatStrip } from './HomeSections.jsx';
import ARTICLE_INDEX from 'virtual:article-index';

const FEATURES = [
  ['file', 'GST invoices in a minute', 'Tax invoices, quotations, challans, credit notes, receipts and more — HSN, CGST, SGST and IGST worked out for you.'],
  ['printer', '10 professional templates', 'Professional, Standard, Modern and Simple, plus GST Classic, Corporate B2B, Retail, Bold, Elegant and Compact — with your logo, signature, bank details and UPI QR code.'],
  ['phone', 'Computer and phone', 'Use DocGen on Windows, Mac and Android or iPhone with one license, with the same templates on both — or start free with the Android app.'],
  ['monitor', 'Works offline', 'No internet needed to create documents. Your business data stays on your device — never uploaded.'],
  ['box', 'Everything in one place', 'Find any document instantly, track it from draft to paid, and reuse saved customers and products.'],
  ['card', 'Payments & dues', "Mark each bill paid in full, part-paid or on credit. Record a payment in two taps and the oldest bills are cleared first."],
  ['users', 'Customers & vendors', "Every customer and supplier in one list, with a running ledger: I'll get from customers, I'll give to suppliers. Filter it by date and send payment reminders."],
  ['chart', 'Reports for your accountant', 'Download a month of documents as one PDF, a CSV list or the GST sales register in a click.'],
  ['rupee', 'One-time payment', 'Pay once for 1, 2 or 5 years. No monthly fees, no per-invoice costs.'],
];

const FAQ = [
  [
    'Do I have to pay every month?',
    'No. You pay once for the period you choose — 1, 2 or 5 years — and use everything during that time. Renew whenever you like from your account.',
  ],
  [
    'Can I use DocGen on my phone?',
    'Yes. The same license works on your computer and on your phone. DocGen Mobile installs from the browser in a few seconds — see the step-by-step guide on the mobile page.',
  ],
  [
    'Is there a free Android app?',
    'Yes. DocGen for Android starts free, without a license: every feature for 20 documents, 20 payments and 20 customers & vendors, with small, occasional ads. Create your free account in the app before your first bill — name, business and mobile, with a 6-digit PIN instead of a password. You log in with your mobile number and PIN, also after a reinstall or on a new phone. Upgrade to Premium and the limits and ads go away; everything you made stays on your phone.',
  ],
  ['Does it work without internet?', 'Yes. You only need internet to activate and, now and then, to check your license.'],
  [
    'How do I get my license?',
    'Right after payment your license key and download link appear on screen and arrive by email. You are signed in to your account at once.',
  ],
  [
    'Can I get a refund?',
    'Yes — within 7 days of payment if the license has not been activated, or if DocGen does not work on your device and we cannot fix it. See Cancellation & Refunds.',
  ],
  [
    'Can I see which customers still owe me?',
    "Yes. Switch on Payment & Ledger in Settings → Features. Each bill is marked paid in full, part-paid or on credit, and every customer and supplier has a simple ledger: I'll get (they owe you) and I'll give (you owe them). Record a payment with just the amount and the mode — it clears the oldest bills first. Filter the ledger by date (on the computer the latest entry is at the top, on the phone at the bottom, like a chat) and send a reminder by WhatsApp or SMS with a due date. No accounting knowledge needed.",
  ],
  [
    'Is my data safe?',
    'Your documents, customers and products stay on your computer or phone and are never uploaded. Back them up to a file whenever you like.',
  ],
];

function Faq() {
  return (
    <section className="lp-section narrow" id="faq">
      <div className="lp-head">
        <span className="lp-eyebrow">FAQ</span>
        <h2 className="lp-title">Questions, answered</h2>
      </div>
      <div className="faq" data-testid="faq">
        {FAQ.map(([q, a]) => (
          <details key={q}>
            <summary>{q}</summary>
            <p>{a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

/** "1-year license", "2-year license", "6-month license", "Lifetime license", "90-day license". */
export function licenseLength(days) {
  if (!days) return 'Lifetime license';
  if (days % 365 === 0) return `${days / 365}-year license`;
  if (days % 30 === 0 && days < 365) return `${days / 30}-month license`;
  return `${days}-day license`;
}

/** "1 year", "2 years", "6 months", "90 days", "lifetime" (same wording as the server). */
export function period(days) {
  if (!days) return 'lifetime';
  if (days % 365 === 0) return days === 365 ? '1 year' : `${days / 365} years`;
  if (days % 30 === 0 && days < 365) return days === 30 ? '1 month' : `${days / 30} months`;
  return `${days} days`;
}

/** YouTube / Vimeo page link → privacy-friendly embed address; '' when not a known video site. */
export function embedUrl(url) {
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\.|^m\./, '');
    let id = '';
    if (host === 'youtu.be') id = u.pathname.slice(1);
    else if (host.endsWith('youtube.com')) id = u.searchParams.get('v') || u.pathname.match(/\/(embed|shorts|live)\/([\w-]+)/)?.[2] || '';
    if (id) return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?rel=0`;
    if (host === 'vimeo.com' && /^\/\d+/.test(u.pathname)) return `https://player.vimeo.com/video${u.pathname.match(/^\/\d+/)[0]}`;
  } catch {
    /* not a URL */
  }
  return '';
}

function Video({ video }) {
  const src = embedUrl(video.url);
  const direct = /\.(mp4|webm)(\?|$)/i.test(video.url);
  return (
    <div className="video">
      <div className="video-frame">
        {src ? (
          <iframe
            src={src}
            title={video.title || 'DocGen video'}
            loading="lazy"
            allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen"
            allowFullScreen
          />
        ) : direct ? (
          <video src={video.url} controls preload="metadata" style={{ width: '100%', height: '100%' }} />
        ) : null}
      </div>
      {video.title && <strong>{video.title}</strong>}
    </div>
  );
}

function AppFrame({ src, alt, eager = false }) {
  return (
    <div className="app-frame">
      <div className="app-frame-bar">
        <i />
        <i />
        <i />
      </div>
      {/* The bundled screenshots are 1280 × 820; width/height keep the space reserved while the image loads. */}
      <img src={src} alt={alt} width="1280" height="820" {...(eager ? { fetchPriority: 'high' } : { loading: 'lazy', decoding: 'async' })} />
    </div>
  );
}

const shortDate = (iso) => (iso ? new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }) : '');

/** "Insights": the 3 newest articles, and links to a few more guides (Articles: src/content/articles). */
function Insights() {
  if (!ARTICLE_INDEX.length) return null;
  // The newest article of three different categories (then the newest of any), and links to six more.
  const latest = [];
  for (const a of ARTICLE_INDEX) if (latest.length < 3 && !latest.some((l) => l.category === a.category)) latest.push(a);
  for (const a of ARTICLE_INDEX) if (latest.length < 3 && !latest.includes(a)) latest.push(a);
  const more = ARTICLE_INDEX.filter((a) => !latest.includes(a)).slice(0, 6);
  return (
    <div className="lp-band">
      <section className="lp-section insights" id="insights" data-testid="insights">
        <div className="lp-head">
          <span className="lp-eyebrow">Insights</span>
          <h2 className="lp-title">Guides for running a small business</h2>
          <p className="lp-lead">Invoices, quotations, GST and business letters — explained simply, with formats you can use.</p>
        </div>
        <div className="article-grid">
          {latest.map((a) => (
            <article key={a.slug} className="article-card" data-testid="insight-card">
              <span className="article-card-cat">{a.category}</span>
              <h3 className="article-card-title">
                <Link to={`/articles/${a.slug}`}>{a.title}</Link>
              </h3>
              {a.description && <p>{a.description}</p>}
              <span className="article-meta">
                <time dateTime={a.updated || a.date}>{shortDate(a.updated || a.date)}</time> · {a.readingTime} min read
              </span>
            </article>
          ))}
        </div>
        {more.length > 0 && (
          <p className="insights-more">
            <strong>More guides:</strong>{' '}
            {more.map((a, i) => (
              <span key={a.slug}>
                {i > 0 && ' · '}
                <Link to={`/articles/${a.slug}`}>{a.title}</Link>
              </span>
            ))}
          </p>
        )}
        <div className="center">
          <Link className="btn" to="/articles" data-testid="insights-all">
            All articles &amp; guides →
          </Link>
        </div>
      </section>
    </div>
  );
}

function Screenshots({ shots }) {
  const [i, setI] = useState(0);
  if (!shots.length) return null;
  const shot = shots[Math.min(i, shots.length - 1)];
  return (
    <section className="lp-section" id="screenshots">
      <div className="lp-head">
        <span className="lp-eyebrow">A look inside</span>
        <h2 className="lp-title">Clean screens, nothing to figure out</h2>
      </div>
      {shots.length > 1 && (
        <div className="shots-tabs" role="tablist">
          {shots.map((s, n) => (
            <button key={s.url} className={n === i ? 'active' : ''} onClick={() => setI(n)} role="tab" aria-selected={n === i}>
              {s.caption || `Screen ${n + 1}`}
            </button>
          ))}
        </div>
      )}
      <div className="shots-view">
        <AppFrame src={shot.url} alt={shot.caption || 'DocGen screenshot'} />
      </div>
    </section>
  );
}

function Comparison({ product, mobile }) {
  const yes = (text = 'Yes') => <span className="yes">✓ {text}</span>;
  const no = (text) => <span className="no">{text}</span>;
  const from = product?.prices?.[0] || product;
  const cost = product ? `${money(from.price, product.currency)} one-time · ${period(from.durationDays)}` : 'One-time payment';
  const rows = [
    ['Cost', cost, mobile ? 'Included in the same license' : null, 'Monthly or yearly subscription', 'Free'],
    ['Runs on', 'Windows & Mac', mobile ? 'Android & iPhone' : null, 'Computer, often online only', 'Computer'],
    ['Ready to use', 'In 5 minutes', mobile ? 'In 2 minutes' : null, 'After setup and training', 'Every document by hand'],
    ['GST (CGST/SGST/IGST, HSN)', 'Automatic', mobile ? 'Automatic' : null, 'Automatic', no('Manual')],
    ['All document types & 10 templates', yes(), mobile ? yes() : null, 'Varies', no('Make your own')],
    ["Payments, dues & I'll get / I'll give", yes('Optional, simple'), mobile ? yes('Optional, simple') : null, 'Full bookkeeping', no('By hand')],
    ['Works without internet', yes(), mobile ? yes() : null, no('Often online only'), yes()],
    ['Print & PDF', yes(), mobile ? yes('Save as PDF, share on WhatsApp') : null, yes(), no('Depends on you')],
    ['Your data stays with you', yes(), mobile ? yes('On your phone') : null, no('Often on their servers'), yes()],
    ['Learning needed', 'Very little', mobile ? 'Very little' : null, no('Accounting knowledge'), 'Little, but error-prone'],
  ];
  const heads = ['DocGen Desktop', mobile ? 'DocGen Mobile' : null, 'Accounting software', 'Word / Excel templates'].filter(Boolean);
  return (
    <section className="lp-section" id="compare">
      <div className="lp-head">
        <span className="lp-eyebrow">Compare</span>
        <h2 className="lp-title">Just what a small business needs</h2>
        <p className="lp-lead">DocGen on your computer and on your phone, with one license.</p>
      </div>
      <div className="compare card table-card">
        <table className="table" data-testid="comparison">
          <thead>
            <tr>
              <th />
              {heads.map((h, i) => (
                <th key={h} className={i < (mobile ? 2 : 1) ? 'ours' : ''}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(([label, ...cells]) => (
              <tr key={label}>
                <td className="muted">{label}</td>
                {cells
                  .filter((c) => c !== null)
                  .map((c, n) => (
                    <td key={n} className={n < (mobile ? 2 : 1) ? 'ours' : ''}>
                      {c}
                    </td>
                  ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <span className="compare-hint muted small">Swipe the table sideways to compare →</span>
    </section>
  );
}

/** Price per year for comparing durations ("₹1,125 / year"); null for lifetime. */
const perYear = (p) => (p.durationDays ? p.price / (p.durationDays / 365) : null);

/**
 * Name and badge of each pricing card. The admin's own name for a price wins ("Premium"); otherwise
 * shortest → "Standard", longest → "Premium", in between → "Plus". The lowest price per year gets "Best value".
 * A single price is simply the product ("DocGen").
 */
export function planCards(product) {
  const prices = product.prices?.length
    ? product.prices
    : [{ id: null, durationDays: product.durationDays, price: product.price, period: period(product.durationDays), tag: '' }];
  const yearly = prices.map(perYear).filter((v) => v !== null);
  const best = prices.length > 1 && yearly.length ? Math.min(...yearly) : null;
  return prices.map((p, i) => {
    const auto = prices.length === 1 ? product.name : i === 0 ? 'Standard' : i === prices.length - 1 ? 'Premium' : 'Plus';
    const isBest = best !== null && perYear(p) === best;
    return { ...p, name: p.tag || auto, isBest, periodText: p.period || period(p.durationDays) };
  });
}

/** Plan length in months: 3 months → 3, 1 year → 12, 5 years → 60. */
export const months = (days) => (days % 365 === 0 ? (days / 365) * 12 : Math.round(days / 30));

/** The plan the page puts first: 1 year (a small step for a new buyer, and cheaper per month than short plans). */
export const recommendedPlan = (cards) => (cards.length > 1 ? cards.find((c) => c.durationDays === 365) || null : null);

/**
 * Price per month and what a longer plan saves against buying the shortest plan again and again
 * (3 months ₹650 ×4 = ₹2,600 vs 1 year ₹1,930 → "Save ₹670 (26%)").
 */
export function planMath(cards) {
  const timed = cards.filter((c) => c.durationDays > 0);
  const shortest = timed.reduce((a, b) => (b.durationDays < a.durationDays ? b : a), timed[0]);
  return (p) => {
    if (!p.durationDays) return { perMonth: 0, save: 0, savePercent: 0 };
    const m = months(p.durationDays);
    const repeat = shortest && p !== shortest ? (shortest.price / months(shortest.durationDays)) * m : 0;
    const save = repeat > p.price ? Math.round(repeat - p.price) : 0;
    // Whole rupees (₹104/month); cents for small amounts in other currencies ($2.42/month, not $2).
    const perMonth = p.price / m >= 20 ? Math.round(p.price / m) : Math.round((p.price / m) * 100) / 100;
    return { perMonth, save, savePercent: save ? Math.round((save / repeat) * 100) : 0, shortest };
  };
}

/** The card's badge: the 1-year plan is "Recommended" ("Most popular" once real orders say so); the cheapest per year "Best value". */
export const planBadge = (p, featured, popularDays) =>
  featured && p.id === featured.id && p.durationDays === featured.durationDays ? (popularDays === p.durationDays ? 'Most popular' : 'Recommended') : p.isBest ? 'Best value' : '';

/**
 * Pricing: one card per plan (3 months, 1 year, 5 years …), each with its price, price per month, what it saves
 * against the shortest plan, and its details. The 1-year plan is highlighted; the cheapest per year says "Best value".
 */
export function PricingCards({ product, popularDays = null }) {
  const cards = planCards(product);
  const featured = recommendedPlan(cards);
  const math = planMath(cards);
  const devices = `${product.maxDevices} ${product.maxDevices === 1 ? 'computer' : 'computers'}${
    product.maxMobileDevices ? ` + ${product.maxMobileDevices} ${product.maxMobileDevices === 1 ? 'phone' : 'phones'}` : ''
  }`;
  return (
    <div className="pricing-cards" data-testid="pricing-cards" style={{ '--cards': Math.min(cards.length, 4) }}>
      {cards.map((p) => {
        const { perMonth, save, savePercent, shortest } = math(p);
        const badge = planBadge(p, featured, popularDays);
        const lead = featured ? p === featured : p.isBest;
        return (
        <div key={p.id ?? p.durationDays} className={`plan-card ${lead ? 'best' : ''}`} data-testid="price-card">
          {badge && <span className={`plan-badge ${lead ? '' : 'alt'}`} data-testid="plan-badge">{badge}</span>}
          <span className="plan-name" data-testid="plan-name">
            {p.name}
          </span>
          <span className="plan-period" data-testid="plan-period">
            {licenseLength(p.durationDays)}
          </span>
          <strong className="plan-price" data-testid="price">
            {money(p.price, product.currency)}
          </strong>
          {perMonth > 0 && cards.length > 1 && (
            <span className="plan-month" data-testid="plan-per-month">
              {money(perMonth, product.currency)}/month
            </span>
          )}
          {save > 0 && (
            <span className="plan-save" data-testid="plan-save" title={`Compared with buying the ${period(shortest.durationDays)} plan again and again`}>
              Save {money(save, product.currency)} ({savePercent}%)
            </span>
          )}
          <span className="plan-sub">
            {p.durationDays ? `Pay once for ${period(p.durationDays)}` : 'Pay once'} · no auto-debit — renew only if you like it
          </span>
          <ul className="ticks small">
            <li>
              <Icon name="check" size={15} strokeWidth={2.4} /> {devices}
            </li>
            <li>
              <Icon name="check" size={15} strokeWidth={2.4} /> All document types &amp; 10 templates
            </li>
            <li>
              <Icon name="check" size={15} strokeWidth={2.4} /> {p.durationDays ? `Valid for ${p.periodText.toLowerCase()} from payment` : 'Valid for life'}
            </li>
            <li>
              <Icon name="check" size={15} strokeWidth={2.4} /> Free updates &amp; support{p.durationDays ? ` for ${p.periodText.toLowerCase()}` : ''}
            </li>
          </ul>
          <Link
            className={`btn btn-block ${lead || cards.length === 1 ? 'btn-primary' : ''}`}
            to={`/buy?product=${product.id}${p.id ? `&price=${p.id}` : ''}`}
            data-testid={`buy-${p.durationDays}`}
          >
            Buy {p.periodText.toLowerCase() === 'lifetime' ? 'lifetime license' : p.periodText}
          </Link>
        </div>
        );
      })}
    </div>
  );
}

export default function ProductPage() {
  const { data: loaded, loading } = useLoad(() => clientApi.get('/site'), [], bootSite());
  const data = useCountrySite(loaded);
  if (loading || !data) {
    return (
      <div className="site">
        <SiteHeader nav />
        <Spinner />
      </div>
    );
  }
  const { site, products } = data;
  const product = products[0];
  const from = product ? (product.prices?.length ? Math.min(...product.prices.map((p) => p.price)) : product.price) : null;
  const shots = site.screenshots || [];
  return (
    <div className="site">
      <SiteHeader nav />
      <main>
        <div className="hero-wrap">
          <section className="lp-section hero">
            <div>
              <span className="lp-eyebrow">Billing &amp; business documents for small businesses</span>
              <h1 data-testid="headline">{site.headline}</h1>
              <p className="lp-lead">{site.subheadline}</p>
              <ul className="hero-points" data-testid="hero-points">
                <li>
                  <Icon name="check" size={16} /> GST, VAT or no-tax invoices, quotations, challans and receipts
                </li>
                <li>
                  <Icon name="check" size={16} /> Who owes you, at a glance — with WhatsApp reminders
                </li>
                <li>
                  <Icon name="check" size={16} /> Works offline on your computer and phone
                </li>
              </ul>
              <div className="hero-cta">
                <a className="btn btn-primary btn-lg" href="#pricing" data-testid="hero-buy">
                  {from !== null ? `Buy now — from ${money(from, product.currency)}` : 'See pricing'}
                </a>
                <a className="btn btn-lg" href="#android-app" data-testid="hero-android">
                  <Icon name="phone" size={18} /> Free Android app
                </a>
                <Link className="hero-link" to="/free-download" data-testid="hero-free-download">
                  <Icon name="download" size={16} /> Free trial download
                </Link>
              </div>
              <div className="trust-row">
                <span>
                  <Icon name="shield" size={16} /> Secure payment
                </span>
                <span>
                  <Icon name="monitor" size={16} /> Windows · Mac · Android · iPhone
                </span>
                <span>
                  <Icon name="mail" size={16} /> License by email instantly
                </span>
              </div>
            </div>
            <div className="hero-visual">
              {shots[0] && <AppFrame src={shots[0].url} alt={shots[0].caption || 'DocGen'} eager />}
              {data.mobileAvailable && <img className="hero-phone" src="/screenshots/mobile-dashboard.png" alt="DocGen Mobile dashboard on a phone" width="780" height="1688" />}
            </div>
          </section>
        </div>

        <StatStrip />

        <BusinessTypes />

        <HowItWorks />

        <div className="lp-band">
          <IntroVideo url={site.introVideo} sub="A short look at DocGen: invoices, quotations and more from saved customers and products." />
        </div>

        <SavedOnce />

        {site.showProblems !== false && <ProblemSection />}

        <DocTypes />

        <div className="lp-band">
          <section className="lp-section" id="features">
            <div className="lp-head">
              <span className="lp-eyebrow">Features</span>
              <h2 className="lp-title">Simple, professional, ready in minutes</h2>
            </div>
            <div className="features">
              {FEATURES.map(([icon, title, text]) => (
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

        <Screenshots shots={shots} />

        {site.videos?.length > 0 && (
          <div className="lp-band">
            <section className="lp-section" id="videos">
              <div className="lp-head">
                <span className="lp-eyebrow">Watch</span>
                <h2 className="lp-title">See DocGen in action</h2>
              </div>
              <div className="videos" data-testid="videos">
                {site.videos.map((v) => (
                  <Video key={v.url} video={v} />
                ))}
              </div>
            </section>
          </div>
        )}

        <div className="lp-band">
          <section className="lp-section" id="pricing">
            <div className="lp-head">
              <span className="lp-eyebrow">Pricing</span>
              <h2 className="lp-title">
                {products.length && products[0].prices.length > 1 ? 'Pay once for the period you choose. No auto-debit.' : 'Pay once. No auto-debit.'}
              </h2>
              <p className="lp-lead">
                {products.length && products[0].prices.length > 1
                  ? 'Every plan includes all features, the desktop and the mobile app. The longer the period, the less you pay per year.'
                  : 'All features, the desktop and the mobile app — one simple price.'}
              </p>
              <CountryPicker pricing={data.pricing} />
            </div>
            {products.length ? (
              products.map((p) => (
                <div key={p.id} className="pricing-group">
                  {products.length > 1 && <h3 className="center">{p.name}</h3>}
                  <PricingCards product={p} popularDays={data.popularDays} />
                </div>
              ))
            ) : (
              <p className="center muted">DocGen will be available here soon.</p>
            )}
            <p className="secure-note center" style={{ marginTop: 18 }}>
              <Icon name="lock" size={14} /> Secure payment by Razorpay · {payMethods(products[0]?.currency)} · License key by email at once
            </p>
          </section>
        </div>

        <AndroidAppSection url={site.androidAppUrl} />

        {data.mobileAvailable && (
          <section className="lp-section mobile-promo" id="mobile" data-testid="mobile-section">
            <div>
              <span className="lp-eyebrow">DocGen Mobile</span>
              <h2 className="lp-title">Your billing, in your pocket</h2>
              <p className="lp-lead">
                All document types and the same templates as on your computer, on Android and iPhone — even without internet. Installs from the browser in
                seconds; one license covers your computer and up to {product?.maxMobileDevices || 2} phones.
              </p>
              <div className="hero-cta" style={{ marginTop: 18 }}>
                <Link className="btn btn-primary btn-lg" to="/mobile" data-testid="get-mobile">
                  <Icon name="phone" size={18} /> Get the mobile app
                </Link>
                <Link className="btn btn-lg" to="/mobile#android">
                  Android install guide
                </Link>
              </div>
            </div>
            <div className="phone-shots">
              <img src="/screenshots/mobile-dashboard.png" alt="DocGen Mobile dashboard" width="780" height="1688" loading="lazy" decoding="async" />
              <img src="/screenshots/mobile-invoice.png" alt="Invoice on DocGen Mobile" width="780" height="1688" loading="lazy" decoding="async" />
            </div>
          </section>
        )}

        {site.showComparison && (
          <div className="lp-band">
            <Comparison product={product} mobile={data.mobileAvailable} />
          </div>
        )}

        <Faq />

        <PartnerBand />

        <Insights />

        <section className="lp-section final-cta">
          <h2 className="lp-title">Start sending professional documents today</h2>
          <p className="lp-lead">
            Questions before you buy? <Link to="/contact">Contact us</Link> or write to <a href="mailto:info.reynrel@gmail.com">info.reynrel@gmail.com</a>.
          </p>
          <div className="hero-cta" style={{ justifyContent: 'center' }}>
            <a className="btn btn-primary btn-lg" href="#pricing">
              See pricing
            </a>
            <Link className="btn btn-lg" to="/free-download" data-testid="home-free-download">
              Free Download
            </Link>
            <Link className="btn btn-lg" to="/support">
              Help &amp; Support
            </Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
