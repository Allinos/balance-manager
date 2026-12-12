/**
 * Browser end-to-end test of DocGen Mobile (the installable web app at /app/) against a real
 * DocGen server on a temporary SQLite database, in phone-sized Chromium (Pixel-like, touch).
 *
 *   cd server && npm run build && npm run test:mobile
 *
 * Covers the desktop features on the phone: setup, documents of every kind in the 4 templates, numbering, statuses,
 * convert / duplicate / cancel / delete / restore, sales CSV, products & categories, settings, backup,
 * licensing (phone limit, expiry, removed phone) and data from the first mobile version.
 * Also saves the phone screenshots used on the website (frontend/public/screenshots/mobile-*.png).
 */

import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
let chromium;
try {
  ({ chromium } = require('playwright'));
} catch {
  ({ chromium } = require(path.join(process.env.NODE_GLOBAL || '/opt/node22/lib/node_modules', 'playwright')));
}

const here = path.dirname(fileURLToPath(import.meta.url));
const shots = path.join(here, 'screenshots');
const siteShots = path.join(here, '../../frontend/public/screenshots');
const offerImg = path.join(here, '../../frontend/public/img/offer');
fs.mkdirSync(shots, { recursive: true });
const port = 8813;
const base = `http://localhost:${port}`; // localhost: a secure context, so the service worker runs
const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'docgen-mobile-e2e-'));
let passed = 0;
const check = (cond, label) => {
  if (!cond) throw new Error(`Assertion failed: ${label}`);
  passed += 1;
  console.log(`  ✓ ${label}`);
};

const server = spawn('node', [path.join(here, '../../backend/src/index.js')], {
  env: { ...process.env, PORT: String(port), DATA_DIR: dataDir, PORTAL_URL: base, ADMIN_EMAIL: 'owner@docgen.test', ADMIN_PASSWORD: 'owner-password-1', ENABLE_MOCK_PAYMENTS: '' },
  stdio: ['ignore', 'pipe', 'pipe'],
});
server.stderr.on('data', (d) => process.stderr.write(d));
await new Promise((resolve, reject) => {
  server.stdout.on('data', (d) => d.toString().includes('listening') && resolve());
  setTimeout(() => reject(new Error('server did not start')), 15000);
});

let adminToken = '';
async function admin(method, url, body) {
  if (!adminToken) {
    const r = await fetch(`${base}/api/admin/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: 'owner@docgen.test', password: 'owner-password-1' }) });
    adminToken = (await r.json()).token;
  }
  const r = await fetch(`${base}/api/admin${url}`, { method, headers: { Authorization: `Bearer ${adminToken}`, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  const json = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`${method} ${url} → ${r.status} ${JSON.stringify(json)}`);
  return json;
}

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
const PHONE = {
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
  userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Mobile Safari/537.36',
};
const phone = async () => {
  const context = await browser.newContext({ ...PHONE, acceptDownloads: true });
  const page = await context.newPage();
  page.on('dialog', (d) => d.dismiss());
  return { context, page };
};
const shot = (page, name) => page.screenshot({ path: path.join(shots, `${name}.png`) });
const TEMPLATE_LABELS = { 'tally-pro': 'Professional', 'tally-std': 'Standard', modern: 'Modern', simple: 'Simple' };
/** Choose an option in a picker (searchable list in a bottom sheet). */
async function pick(page, testId, label) {
  await page.getByTestId(testId).click();
  const sheet = page.getByTestId(`${testId}-sheet`);
  await sheet.waitFor();
  const search = sheet.getByTestId(`${testId}-search`);
  if (await search.count()) await search.fill(label);
  // An option named exactly so first (a search can also match another option's description).
  const exact = sheet.locator('.picker-option').filter({ has: page.getByText(label, { exact: true }) });
  await ((await exact.count()) ? exact : sheet.locator('.picker-option', { hasText: label })).first().click();
  await sheet.waitFor({ state: 'detached' });
}

try {
  // A customer with a 1-year license (2 phones) and a password.
  const { client } = await admin('POST', '/clients', { name: 'Priya Nair', email: 'priya@example.com', password: 'priya-pass-123', business_name: 'Nair Traders' });
  const [license] = (await admin('POST', '/licenses', { clientId: client.id, activateNow: true, maxMobileDevices: 2 })).licenses;
  check(/^[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(license.code) && license.maxMobileDevices === 2, `license ${license.code} for 2 phones`);

  console.log('Installation page');
  const a = await phone();
  await a.page.goto(`${base}/mobile`);
  await a.page.getByTestId('mobile-page').waitFor();
  check((await a.page.getByTestId('install-mobile').textContent()).includes('Install DocGen Mobile'), 'installation page with the Install button (on a phone)');
  check((await a.page.locator('.install-steps').textContent()).includes('Add to Home screen'), 'Android and iPhone installation steps');
  await a.page.getByTestId('install-mobile').click();
  await a.page.getByTestId('activation').waitFor();
  check(a.page.url().startsWith(`${base}/app/`), 'Install opens the app (/app/)');
  const manifest = await (await fetch(`${base}/app/manifest.webmanifest`)).json();
  check(manifest.display === 'standalone' && manifest.start_url === '/app/?source=pwa' && manifest.icons.some((i) => i.purpose === 'maskable'), 'web app manifest: standalone, /app/ (opened as the installed app), maskable icon (installable on Android)');
  check(await a.page.evaluate(async () => !!(await navigator.serviceWorker.ready).active), 'service worker active (offline support)');
  check(await a.page.getByTestId('install-banner').isVisible(), 'Install banner while running in the browser');

  console.log('Activation and setup');
  check((await a.page.getByTestId('mode-trial').getAttribute('aria-selected')) === 'true', 'the browser app opens on "Free trial" (15 days with an account)');
  await a.page.getByTestId('mode-key').click();
  await a.page.getByTestId('license-key').fill('ZZZZ-ZZZZ-ZZZZ');
  await a.page.getByTestId('activate').click();
  await a.page.getByTestId('activation-error').waitFor();
  check((await a.page.getByTestId('activation-error').textContent()).includes('not valid'), 'a wrong key is refused by the server');
  await a.page.getByTestId('license-key').fill(license.code.toLowerCase().replace(/-/g, ''));
  check((await a.page.getByTestId('license-key').inputValue()) === license.code, 'key formats itself while typing');
  await shot(a.page, '01-activation');
  await a.page.getByTestId('activate').click();
  await a.page.getByTestId('setup').waitFor();
  await a.page.evaluate(() => {
    window.__opened = [];
    window.open = (url, target) => window.__opened.push([url, target]);
  });
  await a.page.getByTestId('setup-tutorial').click();
  const opened = await a.page.evaluate(() => window.__opened);
  check(/youtube\.com\/watch\?v=qycjuev523o/.test(opened[0]?.[0]) && opened[0][1] === '_blank' && (await a.page.getByTestId('setup').count()) === 1,
    'setup: "Watch Configuration Tutorial" opens YouTube in a new tab; setup stays open');
  // Step 1: country (India by default) — quick picks, one line of what it sets up, "Change" for tax / currency.
  check((await a.page.getByTestId('country-IN').getAttribute('class')).includes('active'), 'setup: India is the default country');
  check((await a.page.getByTestId('country-summary').textContent()).includes('GST') && (await a.page.getByTestId('country-summary').textContent()).includes('INR'), 'setup: India sets GST and INR');
  await a.page.getByTestId('country-CA').click();
  const ca = await a.page.getByTestId('country-summary').textContent();
  check(ca.includes('GST/HST') && ca.includes('CAD') && ca.includes('YYYY-MM-DD'), `setup: Canada sets GST/HST, CAD and its date format (${ca})`);
  await a.page.getByTestId('country-IN').click();
  check((await a.page.getByTestId('tax-GST').count()) === 0, 'setup: tax choices stay closed until "Change"');
  await a.page.getByTestId('setup-change-tax').click();
  check((await a.page.getByTestId('tax-GST').getAttribute('class')).includes('active'), 'setup: GST is selected for India');
  await a.page.getByTestId('tax-VAT').click();
  await a.page.getByTestId('setup-tax-rate').fill('5');
  check((await a.page.getByTestId('sample-preview').count()) === 0, 'setup: no invoice on the country step');
  await a.page.getByTestId('tax-GST').click();
  await shot(a.page, '02-setup-country');
  await a.page.getByTestId('setup-next').click();
  // Step 2: business.
  check((await a.page.getByTestId('company-name').inputValue()) === 'Nair Traders', 'activated; business name taken from the account');
  await a.page.getByTestId('company-gstin').fill('27AAPFU0939F1ZV');
  check((await a.page.getByTestId('company-state').textContent()).includes('Maharashtra'), 'GSTIN fills the state');
  check((await a.page.locator('.business-option').count()) === 4, 'setup: four kinds of business');
  await a.page.getByTestId('business-trading').click();
  await a.page.getByTestId('setup-next').click();
  // Step 3: template.
  check((await a.page.getByTestId('template-tally-pro').getAttribute('class')).includes('active'), 'setup: template step, Professional selected for GST');
  check((await a.page.locator('.template-option').count()) === 4, 'setup: the four featured templates only');
  await a.page.getByTestId('template-modern').click();
  await a.page.getByTestId('sample-preview').locator('.doc-modern').waitFor();
  await a.page.getByTestId('template-tally-pro').click();
  await a.page.getByTestId('sample-preview').locator('.doc-tp').waitFor();
  check(true, 'setup: country, business (with its kind), then the template with a live sample invoice');
  await shot(a.page, '02-setup-template');
  await a.page.getByTestId('setup-save').click();
  await a.page.getByTestId('dashboard').waitFor();
  check(/Licensed · 36[56] days left/.test(await a.page.getByTestId('license-chip').textContent()), 'dashboard shows the license validity');
  check((await a.page.getByTestId('type-cards').locator('.type-card').count()) === 4, 'dashboard: 4 document-type cards for a trading business');
  const stored = await a.page.evaluate(() => JSON.parse(localStorage.getItem('docgen.mobile.license')));
  check(stored.key === license.code && stored.expiresAt && stored.startedAt, 'license key, start and expiry kept in local storage');
  const sealed = await a.page.evaluate(
    () =>
      new Promise((resolve) => {
        const req = indexedDB.open('docgen-mobile');
        req.onsuccess = () => {
          const get = req.result.transaction('kv').objectStore('kv').get('license');
          get.onsuccess = () => resolve(!!get.result?.data && !get.result.plain);
        };
      }),
  );
  check(sealed, 'license token stored encrypted in IndexedDB');
  const devices = (await admin('GET', `/licenses/${license.id}`)).devices;
  check(devices.length === 1 && devices[0].kind === 'mobile' && devices[0].platform === 'android', 'server registered the phone (kind mobile)');

  console.log('Settings → Company');
  await a.page.getByTestId('tab-settings').click();
  await a.page.getByTestId('settings-company').click();
  await a.page.getByTestId('company-address').fill('14, Shivaji Road\nPune 411001');
  await a.page.getByTestId('company-phone').fill('98220 12345');
  await a.page.getByTestId('company-upi').fill('nairtraders@okhdfcbank');
  await a.page.getByTestId('company-bank-name').fill('HDFC Bank');
  await a.page.getByTestId('company-ifsc').fill('hdfc0001234');
  await a.page.getByTestId('company-account-number').fill('50100012345678');
  const [logoChooser] = await Promise.all([a.page.waitForEvent('filechooser'), a.page.getByTestId('logo-pick').click()]);
  await logoChooser.setFiles(path.join(here, '../public/icons/icon-192.png'));
  await a.page.getByTestId('settings-company').locator('.image-picker-box img').first().waitFor();
  check(true, 'logo chosen from the phone');
  await a.page.getByTestId('settings-save').click();
  await a.page.getByText('Company details saved').waitFor();
  check(true, 'company address, bank details, UPI and logo saved');

  console.log('Tax invoice');
  await a.page.getByTestId('back').click();
  await a.page.getByTestId('tab-dashboard').click();
  await a.page.getByTestId('create-TAX_INVOICE').click();
  await a.page.getByTestId('editor').waitFor();
  await a.page.waitForFunction(() => document.querySelector('[data-testid=doc-number]')?.placeholder === 'INV-00001');
  await shot(a.page, '03a-editor-top');
  check(true, 'next number shown before saving (INV-00001)');
  check((await a.page.getByTestId('doc-due-term').inputValue()) === '15', 'due date chosen automatically: due in 15 days');
  {
    const date = await a.page.getByTestId('doc-date').inputValue();
    const moved = new Date(new Date(date).getTime() + 86400000 * 3).toISOString().slice(0, 10);
    await a.page.getByTestId('doc-date').fill(moved);
    const due = await a.page.getByTestId('doc-due').inputValue();
    check(Math.round((new Date(due) - new Date(moved)) / 86400000) === 15, `due date follows the invoice date (${moved} → ${due})`);
    await a.page.getByTestId('doc-date').fill(date);
  }
  await a.page.getByTestId('party-name').fill('ABC Construction Pvt Ltd');
  await a.page.getByTestId('party-gstin').fill('29ABCDE1234F1Z5');
  await a.page.getByTestId('party-phone').fill('98765 43210');
  check((await a.page.getByTestId('party-state').textContent()).includes('Karnataka') && (await a.page.getByTestId('place-of-supply').textContent()).includes('Karnataka'), 'customer GSTIN → Karnataka, place of supply follows');
  check((await a.page.getByTestId('tax-mode').inputValue()) === 'INTER', 'other state → IGST chosen automatically');
  await a.page.getByTestId('more-details').click();
  await a.page.getByTestId('meta-vehicleNo').fill('MH12AB1234');
  await a.page.getByTestId('item-name-0').fill('Teak Dining Table');
  await a.page.getByTestId('item-hsn-0').fill('9403');
  await a.page.getByTestId('item-qty-0').fill('2');
  await a.page.getByTestId('item-rate-0').fill('25000');
  await a.page.getByTestId('item-save-product-0').click();
  await a.page.getByText('saved to Products & Services').waitFor();
  check(true, 'item saved to Products & Services from the invoice');
  await a.page.getByTestId('add-item').click();
  await a.page.getByTestId('item-name-1').fill('Delivery & installation');
  await pick(a.page, 'item-unit-1', 'Job');
  await a.page.getByTestId('item-rate-1').fill('1000');
  check((await a.page.getByTestId('total-igst').textContent()).includes('9,180.00'), 'inter-state → IGST 18% (9,180.00)');
  check((await a.page.getByTestId('grand-total').textContent()).includes('60,180.00'), 'grand total 60,180.00');
  check((await a.page.getByTestId('amount-words').textContent()).includes('Sixty Thousand One Hundred Eighty Rupees Only'), 'amount in words');
  // Shipping address: off by default (Settings), switched on per invoice, with a different consignee.
  check(!(await a.page.getByTestId('ship-toggle').isChecked()), 'tax invoice: Shipping address switch starts off');
  await a.page.getByTestId('ship-toggle').check();
  await a.page.getByTestId('ship-add').click();
  await a.page.getByTestId('ship-name').fill('ABC Site Office');
  await a.page.getByTestId('ship-address').fill('Survey 21, Hosur Road, Bengaluru');
  await a.page.getByTestId('ship-gstin').fill('29ABCDE1234F1Z5');
  await a.page.getByTestId('ship-phone').fill('98450 11111');
  check((await a.page.getByTestId('ship-state').textContent()).includes('Karnataka'), 'consignee GST number fills its state');
  await a.page.getByTestId('preview').click();
  await a.page.getByTestId('preview-sheet').locator('.doc-tp').waitFor();
  const shipTo = await a.page.getByTestId('preview-sheet').locator('[data-testid=doc-ship-to]').first().textContent();
  check(shipTo.includes('ABC Site Office') && shipTo.includes('Survey 21, Hosur Road'), 'different shipping address printed as Consignee (Ship to)');
  check((await a.page.getByTestId('preview-sheet').textContent()).includes('INV-00001'), 'live preview in the template before saving');
  await a.page.getByTestId('sheet-close').click();
  await shot(a.page, '03-editor');
  await a.page.getByTestId('save-doc').click();
  await a.page.getByTestId('view').waitFor();
  const invoiceUrl = a.page.url();
  const page1 = () => a.page.getByTestId('doc-page');
  const docText = await page1().textContent();
  for (const [needle, label] of [
    ['TAX INVOICE', 'title'],
    ['INV-00001', 'number'],
    ['27AAPFU0939F1ZV', 'own GSTIN'],
    ['29ABCDE1234F1Z5', 'customer GSTIN'],
    ['Karnataka', 'place of supply'],
    ['IGST', 'IGST'],
    ['9403', 'HSN code'],
    ['MH12AB1234', 'vehicle number (additional details)'],
    ['Sixty Thousand One Hundred Eighty Rupees Only', 'amount in words'],
    ['HDFC0001234', 'bank details'],
  ]) {
    check(docText.includes(needle), `invoice shows ${label}`);
  }
  check((await page1().locator('img[src^="data:image/svg"]').count()) >= 1, 'invoice shows the UPI QR code');
  check((await page1().locator('[data-testid=doc-ship-to]').textContent()).includes('98450 11111'), 'saved invoice keeps the consignee');
  check((await page1().locator('.doc-tp').count()) === 1, 'Professional template (desktop renderer)');
  await a.page.waitForTimeout(300);
  await a.page.screenshot({ path: path.join(siteShots, 'mobile-invoice.png') });
  // Download and Share as PDF, made on the phone.
  await a.page.evaluate(() => window.scrollTo(0, 0));
  await shot(a.page, '04a-view-actions');
  const order = await a.page.locator('.view-actions .btn').allTextContents();
  check(/Print/.test(order[0]) && /Download/.test(order[1]) && /Receipt/.test(order[2]) && /Share/.test(order[3]) && (await a.page.getByTestId('edit-doc').boundingBox()).y > (await a.page.getByTestId('share-doc').boundingBox()).y,
    `document actions: Print · Download · Receipt · Share, Edit in the row below (${order.join(' | ')})`);
  {
    // Receipt for a thermal printer: a 58 mm preview (Settings → Documents → Thermal receipt paper), then Print.
    await a.page.getByTestId('print-receipt').click();
    await a.page.getByTestId('receipt-sheet').waitFor();
    const r = await a.page.getByTestId('thermal-receipt').textContent();
    const lines = await a.page.locator('[data-testid=thermal-receipt] .tr-line:not(.tr-big)').allTextContents();
    check(r.includes('INV-00001') && r.includes('TOTAL') && r.includes('Teak Dining Table') && lines.every((l) => l.length <= 32), `thermal receipt preview: 58 mm, every line within 32 characters (${lines.length} lines)`);
    await a.page.evaluate(() => {
      window.__printed = 0;
      window.print = () => {
        window.__printed = document.documentElement.classList.contains('thermal-printing') && !!document.querySelector('#thermal-print .thermal-receipt') && /size: 58mm/.test(document.getElementById('thermal-page')?.textContent || '') ? 1 : -1;
      };
    });
    await a.page.getByTestId('receipt-print').click();
    await a.page.waitForFunction(() => window.__printed !== 0);
    check((await a.page.evaluate(() => window.__printed)) === 1, 'Print receipt: the print dialog with only the receipt on a 58 mm roll page');
    await a.page.keyboard.press('Escape');
    await a.page.getByTestId('receipt-sheet').waitFor({ state: 'detached' });
  }
  const [pdfDownload] = await Promise.all([a.page.waitForEvent('download', { timeout: 30000 }), a.page.getByTestId('download-pdf').click()]);
  const pdfBytes = fs.readFileSync(await pdfDownload.path());
  if (process.env.PDF_OUT) fs.writeFileSync(path.join(process.env.PDF_OUT, 'invoice.pdf'), pdfBytes);
  const pdfText = pdfBytes.toString('latin1');
  const mediaBox = (pdfText.match(/\/MediaBox \[0 0 ([\d.]+) ([\d.]+)\]/) || []).slice(1).map(Number);
  check(pdfText.startsWith('%PDF-1.4') && pdfText.trimEnd().endsWith('%%EOF') && (pdfText.match(/\/Type \/Page /g) || []).length === 1 && Math.round(mediaBox[0]) === 595 && Math.round(mediaBox[1]) === 842,
    `Download: an A4 PDF of the invoice is saved (${pdfDownload.suggestedFilename()}, ${Math.round(pdfBytes.length / 1024)} KB)`);
  check(pdfDownload.suggestedFilename() === 'INV-00001 - ABC Construction Pvt Ltd.pdf' && pdfBytes.length > 40000, 'the PDF is named after the document and holds the page picture');
  await a.page.evaluate(() => {
    window.__shared = null;
    navigator.canShare = (data) => !!data?.files?.length;
    navigator.share = async (data) => {
      const f = data.files[0];
      const head = new TextDecoder().decode((await f.arrayBuffer()).slice(0, 8));
      window.__shared = { name: f.name, type: f.type, size: f.size, head, text: data.text };
    };
  });
  await a.page.getByTestId('share-doc').click();
  await a.page.waitForFunction(() => window.__shared, null, { timeout: 30000 });
  const shared = await a.page.evaluate(() => window.__shared);
  check(shared.type === 'application/pdf' && shared.head.startsWith('%PDF') && shared.name.endsWith('.pdf') && shared.text.includes('INV-00001'),
    `Share sends the PDF itself (WhatsApp, email …) with a short message (${shared.name}, ${Math.round(shared.size / 1024)} KB)`);
  for (const [id, cls] of [
    ['modern', '.doc-modern'],
    ['simple', '.doc-simple'],
    ['tally-std', '.doc-tally-std'],
    ['tally-pro', '.doc-tp'],
  ]) {
    await pick(a.page, 'template-switch', TEMPLATE_LABELS[id]);
    await page1().locator(cls).waitFor();
    if (id === 'modern') await shot(a.page, '04-template-modern');
  }
  check(true, 'all 4 templates: Modern, Simple, Standard, Professional');
  // The six newer templates on this invoice, for the website (frontend/public/img/offer/invoice-<id>.webp).
  {
    const wide = await a.context.newPage();
    await wide.setViewportSize({ width: 900, height: 1300 });
    await wide.goto(`${base}/app/#/doc/1`);
    await wide.addStyleTag({ content: '[data-testid=toast]{display:none!important}' });
    for (const [id, label] of [['gst-classic', 'GST Classic · GST'], ['b2b', 'Corporate B2B · B2B'], ['retail', 'Retail · Retail'], ['bold', 'Bold · Standard'], ['elegant', 'Elegant · Standard'], ['compact', 'Compact · B2B']]) {
      await pick(wide, 'template-switch', label);
      await wide.getByTestId('doc-page').locator(`.doc-${id}`).waitFor();
      await wide.waitForTimeout(300);
      const png = path.join(shots, `template-${id}.png`);
      await wide.getByTestId('doc-page').locator('.doc').first().screenshot({ path: png });
      try {
        execFileSync('convert', [png, '-resize', '900x', '-quality', '80', path.join(offerImg, `invoice-${id}.webp`)]);
      } catch {
        /* ImageMagick missing: the PNG in e2e/screenshots is still saved */
      }
    }
    await pick(wide, 'template-switch', 'Professional');
    await wide.getByTestId('doc-page').locator('.doc-tp').waitFor();
    await wide.close();
    check(true, 'the six newer templates pictured for the website (GST Classic, Corporate B2B, Retail, Bold, Elegant, Compact)');
  }
  await a.page.getByTestId('view-status').click();
  await a.page.getByTestId('status-option-PAID').click();
  await a.page.getByText('INV-00001: Paid').waitFor();
  check(true, 'status changed to Paid');
  await a.page.getByTestId('party-pill').click();
  check((await a.page.getByTestId('contact-whatsapp').getAttribute('href')) === 'https://wa.me/919876543210', 'contact the customer: call, WhatsApp, email');
  await a.page.keyboard.press('Escape');
  await a.page.getByTestId('view-more').click();
  await a.page.getByTestId('action-history').click();
  check(/Created[\s\S]*Status changed|Status changed[\s\S]*Created/.test(await a.page.getByTestId('history').textContent()), 'history: created, template, status changes');
  await a.page.keyboard.press('Escape');

  console.log('Convert, duplicate, cancel');
  await a.page.getByTestId('view-more').click();
  await a.page.getByTestId('action-convert-PAYMENT_RECEIPT').click();
  await a.page.getByTestId('editor').waitFor();
  check((await a.page.getByTestId('amount-received').inputValue()) === '60180.00', 'convert invoice → payment receipt with the amount');
  // A choice opens a list sheet (not the WebView's old dropdown).
  await a.page.getByTestId('payment-mode-button').click();
  await a.page.getByTestId('payment-mode-sheet').waitFor();
  await a.page.getByTestId('payment-mode-option-UPI').click();
  await a.page.getByTestId('payment-mode-sheet').waitFor({ state: 'detached' });
  check((await a.page.getByTestId('payment-mode').inputValue()) === 'UPI' && (await a.page.getByTestId('payment-mode-button').textContent()).includes('UPI'), 'Payment mode chosen from a list sheet: UPI');
  await a.page.getByTestId('receipt-balance').waitFor();
  await a.page.getByTestId('amount-received').fill('20000');
  check(/Balance after this receipt\s*₹\s?40,180/.test(await a.page.getByTestId('receipt-balance').textContent()), 'receipt against INV-00001: invoice amount and balance after this receipt (₹40,180)');
  await a.page.getByTestId('paper-size-A5').click();
  await a.page.getByTestId('save-doc').click();
  await a.page.getByTestId('view').waitFor();
  check((await page1().textContent()).includes('RCT-00001') && (await a.page.locator('.lineage').textContent()).includes('INV-00001'), 'receipt RCT-00001 created from INV-00001');
  // The A5 sheet is the A4 layout drawn at 80 %: compare its drawn width with the 148 mm paper around it.
  const a5 = await page1().locator('.doc').first().evaluate((d) => {
    const p = d.closest('.page-preview-paper');
    return [d.classList.contains('doc-a5w') && p.classList.contains('paper-a5'), Math.round((148 * d.getBoundingClientRect().width) / p.getBoundingClientRect().width)];
  });
  check(a5[0] && Math.abs(a5[1] - 148) <= 1 && (await a.page.locator('style[data-paper="A5"]').count()) === 1, `receipt on A5 paper (148 mm), printed on an A5 page (${a5[1]} mm)`);
  check((await page1().getByTestId('receipt-settlement').textContent()).includes('60,180'), 'printed receipt: invoice amount, received earlier, this receipt, balance due');
  await shot(a.page, '05b-receipt-a5');
  await a.page.goto(invoiceUrl.replace(/#.*$/, '#/doc/new/PAYMENT_RECEIPT'));
  await a.page.getByTestId('editor').waitFor();
  await pick(a.page, 'receipt-invoice', 'INV-00001');
  await a.page.getByTestId('receipt-balance').waitFor();
  check((await a.page.getByTestId('amount-received').inputValue()) === '40180.00' && (await a.page.getByTestId('receipt-balance').textContent()).includes('20,000'),
    'new receipt: choose the invoice → customer filled, ₹20,000 received earlier, ₹40,180 suggested');
  await a.page.getByTestId('save-doc').click();
  await a.page.getByTestId('view').waitFor();
  check((await page1().textContent()).includes('RCT-00002'), 'second receipt RCT-00002 saved');
  await a.page.goto(invoiceUrl);
  await a.page.getByTestId('view').waitFor();
  await a.page.getByTestId('view-more').click();
  await a.page.getByTestId('action-duplicate').click();
  await a.page.getByTestId('editor').waitFor();
  await a.page.getByTestId('save-doc').click();
  await a.page.getByTestId('view').waitFor();
  check((await page1().textContent()).includes('INV-00002'), 'duplicate saved as INV-00002');
  await a.page.getByTestId('view-more').click();
  await a.page.getByTestId('action-cancel').click();
  await a.page.getByTestId('confirm-input').fill('Duplicate by mistake');
  await a.page.getByTestId('confirm-ok').click();
  await a.page.getByTestId('cancelled-note').waitFor();
  check((await a.page.getByTestId('cancelled-note').textContent()).includes('Duplicate by mistake') && (await page1().textContent()).includes('CANCELLED'), 'invoice cancelled with a reason, kept and marked CANCELLED');

  console.log('Quotation with a saved customer and product');
  await a.page.getByTestId('back').click();
  await a.page.getByTestId('documents').waitFor();
  await a.page.getByTestId('new-document-btn').click();
  await a.page.getByTestId('new-QUOTATION').click();
  await a.page.getByTestId('party-name').fill('ABC');
  await a.page.locator('.suggest-list').getByText('ABC Construction Pvt Ltd').click();
  check((await a.page.getByTestId('party-gstin').inputValue()) === '29ABCDE1234F1Z5', 'saved customer picked from suggestions');
  await a.page.getByTestId('item-name-0').fill('Teak');
  await a.page.locator('.suggest-list').getByText('Teak Dining Table').click();
  check((await a.page.getByTestId('item-rate-0').inputValue()) === '25000' && (await a.page.getByTestId('item-hsn-0').inputValue()) === '9403', 'saved product picked: rate and HSN filled');
  await a.page.getByTestId('item-disc-0').fill('10');
  const quoteTotal = await a.page.getByTestId('grand-total').textContent();
  check(quoteTotal.includes('26,550.00'), `discount 10% → 22,500 + GST 18% = 26,550.00 (${quoteTotal})`);
  check(!(await a.page.getByTestId('show-bank').isChecked()), 'quotation: "Show bank details" off by default');
  await a.page.getByTestId('ship-toggle').check();
  check(!(await a.page.getByTestId('ship-panel').count()), 'shipping on without a different address: billing address used as Ship To');
  // Additional charges: as many as needed, each with its own GST rate, added before tax.
  await a.page.getByTestId('add-charge').click();
  await a.page.getByTestId('charge-label-0').fill('Freight');
  await a.page.getByTestId('charge-amount-0').fill('500');
  await pick(a.page, 'charge-tax-0', '18%');
  await a.page.getByTestId('charges').getByText('+ Packing').click();
  await a.page.getByTestId('charge-amount-1').fill('100');
  const withCharges = await a.page.getByTestId('grand-total').textContent();
  check(withCharges.includes('27,240.00'), `two charges: Freight 500 @ 18 % + Packing 100 @ 0 % → 26,550 + 590 + 100 = 27,240.00 (${withCharges})`);
  check((await a.page.getByTestId('doc-terms').inputValue()).startsWith('1. Prices are valid'), 'quotation starts with its own default terms');
  check((await a.page.locator('[data-testid=party-address]').getAttribute('placeholder')).length > 5, 'fields show example placeholders');
  await a.page.getByTestId('paper-size-A5').click();
  await a.page.getByTestId('save-doc').click();
  await a.page.getByTestId('view').waitFor();
  check(!(await page1().textContent()).includes('HDFC0001234'), 'quotation printed without bank details');
  check((await page1().textContent()).includes('Freight') && (await page1().textContent()).includes('Packing'), 'printed quotation lists the charges');
  check((await page1().locator('[data-testid=doc-ship-to]').textContent()).includes('ABC Construction Pvt Ltd'), 'quotation: billing address repeated as Ship To');
  check((await page1().locator('.doc-a5w').count()) >= 1 && (await a.page.locator('style[data-paper="A5"]').count()) === 1, 'quotation on A5 paper (chosen per document)');
  const [a5Download] = await Promise.all([a.page.waitForEvent('download', { timeout: 30000 }), a.page.getByTestId('download-pdf').click()]);
  const a5Pdf = fs.readFileSync(await a5Download.path());
  if (process.env.PDF_OUT) fs.writeFileSync(path.join(process.env.PDF_OUT, 'quotation-a5.pdf'), a5Pdf);
  const a5Box = (a5Pdf.toString('latin1').match(/\/MediaBox \[0 0 ([\d.]+) ([\d.]+)\]/) || []).slice(1).map(Number);
  check(Math.round(a5Box[0]) === 420 && Math.round(a5Box[1]) === 595, 'Download: the A5 quotation is an A5 PDF');

  console.log('Documents');
  await a.page.getByTestId('back').click();
  await a.page.getByTestId('documents-list').waitFor();
  const rows = () => a.page.getByTestId('documents-list').getByTestId('doc-row');
  await rows().nth(4).waitFor();
  check((await rows().count()) === 5, 'Documents lists 2 invoices, 2 receipts and the quotation');
  await shot(a.page, '05a-documents');
  check((await a.page.getByTestId('summary-line').textContent()).includes('Cancelled'), 'summary line with status counts');
  await a.page.getByTestId('manager-search').fill('QTN');
  await a.page.waitForTimeout(400);
  check((await rows().count()) === 1, 'search by number');
  await a.page.getByTestId('manager-search').fill('teak');
  await a.page.waitForTimeout(400);
  check((await rows().count()) === 3, 'search by product name');
  await a.page.getByTestId('manager-search').fill('');
  await pick(a.page, 'type-filter', 'Quotation');
  await a.page.waitForTimeout(300);
  check((await rows().count()) === 1, 'filter by document type');
  const qtnId = (await rows().first().getByRole('button').last().getAttribute('data-testid')).replace('more-', '');
  await a.page.getByTestId(`status-${qtnId}`).click();
  await a.page.getByTestId('status-option-ACCEPTED').click();
  await a.page.getByText('QTN-00001: Accepted').waitFor();
  check(true, 'status quick change from the list');
  await a.page.getByTestId(`more-${qtnId}`).click();
  await a.page.getByTestId('action-delete').click();
  await a.page.getByTestId('confirm-ok').click();
  await a.page.getByText('QTN-00001 deleted').waitFor();
  await a.page.getByTestId('show-deleted').click();
  await rows().first().waitFor();
  await a.page.getByTestId(`more-${qtnId}`).click();
  await a.page.getByTestId('action-restore').click();
  await a.page.getByText('QTN-00001 restored').waitFor();
  check(true, 'delete → Deleted → restore');
  await a.page.getByTestId('show-deleted').click();

  check(!(await a.page.getByText('Files', { exact: true }).count()) && !(await a.page.getByTestId('add-external').count()), 'no uploaded-files section on the phone');

  console.log('Privacy: hide amounts');
  await pick(a.page, 'type-filter', 'All document types');
  await rows().nth(4).waitFor();
  const listText = () => a.page.getByTestId('documents').textContent();
  check(/[\d,]+\.\d\d/.test(await listText()), 'amounts shown in the list');
  await a.page.getByTestId('privacy-toggle').click();
  check(!/[\d,]+\.\d\d/.test(await listText()) && (await listText()).includes('••••'), 'eye at the top: amounts hidden');
  await a.page.getByTestId('privacy-toggle').click();
  check(/[\d,]+\.\d\d/.test(await listText()), 'eye again: amounts shown');

  console.log('Download documents');
  const downloadAs = async (format, typeId = '') => {
    await a.page.getByTestId('sales-download').click();
    await a.page.getByTestId('download-format').selectOption(format);
    if (format !== 'sales') await a.page.getByTestId('download-type').selectOption(typeId);
    const [file] = await Promise.all([a.page.waitForEvent('download', { timeout: 60000 }), a.page.getByTestId('sales-download-go').click()]);
    await a.page.getByTestId('sales-download-sheet').waitFor({ state: 'detached' });
    return file;
  };
  const month = new Date().toISOString().slice(0, 7);
  const listFile = await downloadAs('csv');
  const list = fs.readFileSync(await listFile.path(), 'utf8');
  check(listFile.suggestedFilename() === `DocGen-Documents-${month}.csv` && list.includes('INV-00001') && list.includes('29ABCDE1234F1Z5'), `CSV list of this month's documents (${listFile.suggestedFilename()})`);
  const itemsFile = await downloadAs('items', 'TAX_INVOICE');
  const items = fs.readFileSync(await itemsFile.path(), 'utf8');
  check(items.includes('Teak Dining Table') && !items.includes('QTN-'), 'CSV items: invoices only, one row per item');
  const pdfFile = await downloadAs('pdf');
  const pdf = fs.readFileSync(await pdfFile.path());
  const pdfPages = (pdf.toString('latin1').match(/\/Type \/Page /g) || []).length;
  check(pdf.subarray(0, 5).toString() === '%PDF-' && pdfPages >= 2, `PDF: this month's documents one after another (${pdfPages} pages)`);
  const csvDownload = await downloadAs('sales');
  const csv = fs.readFileSync(await csvDownload.path(), 'utf8');
  check(/^DocGen-Sales-\d{4}-\d{2}-\d{2}-to-\d{4}-\d{2}-\d{2}\.csv$/.test(csvDownload.suggestedFilename()) && csv.includes('INV-00001,Tax Invoice,PAID,ABC Construction Pvt Ltd') && csv.includes('29ABCDE1234F1Z5'), 'sales CSV with the party GSTIN');

  console.log('Products & Services');
  await a.page.getByTestId('tab-products').click();
  await a.page.getByTestId('product-list').waitFor();
  check((await a.page.getByTestId('product-list').textContent()).includes('Teak Dining Table'), 'product saved from the invoice is listed');
  await a.page.getByTestId('open-categories').click();
  await a.page.getByTestId('category-name').fill('Furniture');
  await a.page.getByTestId('category-add').click();
  await a.page.getByTestId('categories').getByText('Furniture').waitFor();
  await a.page.keyboard.press('Escape');
  await a.page.getByTestId('add-product').click();
  await a.page.getByTestId('product-name').fill('Office Chair');
  await a.page.getByTestId('product-hsn').fill('9401');
  await a.page.getByTestId('product-price').fill('5310');
  await a.page.getByTestId('product-tax-type').selectOption('INCLUSIVE');
  await pick(a.page, 'product-category', 'Furniture');
  await a.page.getByTestId('product-more').click();
  await a.page.getByTestId('product-purchase-price').fill('3200');
  await a.page.getByTestId('product-save').click();
  await a.page.getByTestId('product-list').getByText('Office Chair').waitFor();
  check((await a.page.getByTestId('product-list').textContent()).includes('18% incl.'), 'product with category, HSN, price including GST, purchase price');
  await pick(a.page, 'category-filter', 'Furniture');
  await a.page.waitForTimeout(300);
  check((await a.page.getByTestId('product-row').count()) === 1, 'filter by category');
  await shot(a.page, '05-products');

  console.log('Customers & Vendors (optional modules)');
  check(!(await a.page.getByTestId('party-links').count()) && !(await a.page.getByTestId('link-parties').count()), 'no Customers / Vendors buttons at the top of Products & Services');
  await a.page.getByTestId('tab-settings').click();
  await a.page.getByTestId('settings-parties').click();
  await a.page.getByTestId('module-parties-toggle').check();
  await a.page.getByTestId('open-parties').click();
  await a.page.getByTestId('parties-all').waitFor();
  check(
    (await a.page.locator('.tabbar button').count()) === 5 && (await a.page.getByTestId('tab-parties').getAttribute('aria-current')) === 'page',
    'Customers & Vendors switched on: its own "Parties" tab in the bottom bar (5 tabs)',
  );
  check((await a.page.getByTestId('party-tabs-customer').count()) === 1 && (await a.page.getByTestId('party-tabs-vendor').count()) === 1, 'one Customers & Vendors screen: All / Customers / Vendors');
  await a.page.getByTestId('party-row').first().waitFor();
  check((await a.page.getByTestId('party-list').textContent()).includes('ABC Construction Pvt Ltd'), 'Customers: customers saved from documents are listed, with their document count');
  {
    // Switching Customers ↔ Vendors keeps the screen: no spinner, no empty flash, the screen is not rebuilt.
    await a.page.evaluate(() => {
      window.__flicker = 0;
      document.querySelector('.page').dataset.keep = '1';
      window.__flickerObs = new MutationObserver(() => {
        if (document.querySelector('.spinner') || !document.querySelector('[data-testid=party-tabs]')) window.__flicker += 1;
      });
      window.__flickerObs.observe(document.body, { childList: true, subtree: true });
    });
    for (const k of ['vendor', 'customer', 'all', 'vendor', 'all']) {
      await a.page.getByTestId(`party-tabs-${k}`).click();
      await a.page.getByTestId(`parties-${k}`).waitFor();
      await a.page.waitForFunction(() => !document.querySelector('[data-testid=party-list][aria-busy=true]'));
    }
    const kept = await a.page.evaluate(() => (window.__flickerObs.disconnect(), { flicker: window.__flicker, same: document.querySelector('.page').dataset.keep === '1' }));
    check(kept.flicker === 0 && kept.same, 'switching Customers ↔ Vendors does not flicker (same screen, no spinner)');
  }
  await a.page.getByTestId('party-search').fill('zzz');
  await a.page.getByText('Nothing found').waitFor();
  await a.page.getByTestId('party-search').fill('');
  await a.page.getByTestId('add-party').click();
  await a.page.getByTestId('party-form-name').fill('Walk-in Retail');
  await a.page.getByTestId('party-form-phone').fill('9876543210');
  await a.page.getByTestId('party-form-save').click();
  await a.page.getByTestId('party-list').getByText('Walk-in Retail').waitFor();
  check(true, 'Customers: add a customer');
  await a.page.getByTestId('party-row').filter({ hasText: 'ABC Construction Pvt Ltd' }).getByTestId('party-edit').click();
  await a.page.getByTestId('party-delete').click();
  check((await a.page.getByTestId('confirm-ok').textContent()) === 'Archive', 'a customer on documents is archived, not deleted');
  await a.page.getByTestId('confirm-ok').click();
  await a.page.waitForTimeout(400);
  check(!(await a.page.getByTestId('party-list').textContent()).includes('ABC Construction'), 'archived customer hidden from the list');
  await a.page.getByTestId('party-archived').getByText('Archived').click();
  await a.page.getByTestId('party-restore').click();
  await a.page.getByTestId('party-archived').getByText('Active').click();
  await a.page.getByTestId('party-list').getByText('ABC Construction Pvt Ltd').waitFor();
  check(true, 'archived customer restored; documents never changed');

  console.log('Payment & Ledger');
  const amountOf = (t) => Number(String(t).replace(/[^\d.]/g, ''));
  await a.page.getByTestId('tab-parties').click();
  await a.page.getByTestId('party-row').first().waitFor();
  check(!(await a.page.getByTestId('ledger-totals').count()) && !(await a.page.getByTestId('party-balance-cell').count()), 'Payment & Ledger off: no balances or totals');
  await a.page.getByTestId('tab-settings').click();
  await a.page.getByTestId('settings-parties').click();
  await a.page.getByTestId('module-ledger-toggle').check();
  await a.page.getByText('Payment & Ledger switched on').waitFor();
  check(true, 'Settings → Features: Payment & Ledger switched on');
  await a.page.getByTestId('open-parties').click();
  await a.page.getByTestId('ledger-totals').waitFor();
  const totalsText = await a.page.getByTestId('ledger-totals').textContent();
  check(totalsText.includes("I'll get") && totalsText.includes("I'll give") && !/advance/i.test(totalsText), `Customers & Vendors: I'll get / I'll give totals, no separate advance (${totalsText})`);
  const abcRow = a.page.getByTestId('party-row').filter({ hasText: 'ABC Construction Pvt Ltd' });
  await abcRow.getByTestId('party-edit').click();
  await a.page.getByTestId('party-sheet').waitFor();
  check((await a.page.getByTestId('party-form-name').inputValue()) === 'ABC Construction Pvt Ltd', 'Edit button on a customer record opens it for editing');
  await a.page.getByTestId('sheet-close').click();
  await a.page.getByTestId('party-sheet').waitFor({ state: 'detached' });
  await abcRow.getByTestId('party-open').click();
  await a.page.getByTestId('party-ledger').waitFor();
  await a.page.getByTestId('ledger-row').first().waitFor();
  const abcId = Number((await a.page.evaluate(() => location.hash)).match(/party\/(\d+)/)[1]);
  const ledgerRows = await a.page.getByTestId('ledger-row').count();
  const ledgerText = await a.page.getByTestId('ledger-table').textContent();
  check(ledgerRows >= 3 && ledgerText.includes('INV-00001') && ledgerText.includes('RCT-00001') && ledgerText.includes('against INV-00001'),
    `customer profile: ledger from the invoices and receipts (${ledgerRows} entries, running balance)`);
  const balance = async () => {
    const v = amountOf(await a.page.getByTestId('party-balance-amount').textContent());
    return (await a.page.getByTestId('party-balance').textContent()).includes('You will pay') ? -v : v;
  };
  const before = await balance();
  check(!(await a.page.getByTestId('party-advance-customer').count()) && !(await a.page.getByTestId('party-pay-customer').count()) && !(await a.page.getByTestId('party-whatsapp').count()),
    'no separate Advance received, Payment received or WhatsApp buttons at the top: Given / Received at the bottom');
  check((await a.page.getByTestId('ledger-given').textContent()).includes('Given') && (await a.page.getByTestId('ledger-received').textContent()).includes('Received'), 'Given (left) and Received (right) at the bottom of the ledger');
  {
    const [g, r] = await Promise.all(['ledger-given', 'ledger-received'].map((id) => a.page.getByTestId(id).boundingBox()));
    check(g.x < r.x && Math.abs(g.y - r.y) < 2 && g.y + g.height > 844 - 90, 'Given on the left, Received on the right, fixed at the bottom of the screen');
  }
  await shot(a.page, '05d-party-ledger');
  {
    // Like a chat: oldest at the top, the latest at the bottom, and the page opens at the bottom.
    const dates = await a.page.getByTestId('ledger-row').evaluateAll((rows) =>
      rows.map((r) => (r.textContent.match(/(\d{2})-(\d{2})-(\d{4})/) || []).slice(1).reverse().join('-')),
    );
    check(dates.every((d, i) => i === 0 || d >= dates[i - 1]), `mobile ledger: oldest first, latest at the bottom (${dates.join(', ')})`);
    // Plain labels: Given / Received columns, no + or − signs; the time (HH:MM) next to the date of today's entries.
    const texts = await a.page.getByTestId('ledger-row').allTextContents();
    check(texts.every((t) => !/[+−]\s*₹/.test(t)) && (await a.page.getByTestId('ledger-top').textContent()).includes('Received'), 'ledger: Given / Received columns, no + or − signs');
    check((await a.page.getByTestId('ledger-when').allTextContents()).some((t) => /\d{2}-\d{2}-\d{4} · \d{2}:\d{2}$/.test(t)), 'ledger: the time (HH:MM) next to the date');
    // Opens at the latest entry; the balance stays pinned while the entries scroll.
    await a.page.waitForTimeout(150);
    const atEnd = await a.page.evaluate(() => Math.abs(window.scrollY + innerHeight - document.documentElement.scrollHeight) < 4 || document.documentElement.scrollHeight <= innerHeight);
    check(atEnd, 'ledger: opens scrolled to the latest entry (the bottom)');
    await a.page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    const pinned = await a.page.getByTestId('party-balance').boundingBox();
    check(pinned && pinned.y >= 0 && pinned.y < 140, `ledger: the balance stays on screen while the entries scroll (y ${pinned?.y})`);
    // Filter (top bar): a period of the ledger.
    await a.page.getByTestId('ledger-filter').click();
    await a.page.getByTestId('ledger-filter-sheet').waitFor();
    await a.page.getByTestId('ledger-period-custom').click();
    await a.page.getByTestId('ledger-from').fill('2001-01-01');
    await a.page.getByTestId('ledger-to').fill('2001-12-31');
    await a.page.getByTestId('ledger-filter-apply').click();
    await a.page.getByTestId('ledger-filter-bar').waitFor();
    check((await a.page.getByTestId('ledger-row').count()) === 0 && (await a.page.getByText('Nothing in this period').count()) === 1, 'Filter → custom dates with no entries: "Nothing in this period"');
    await a.page.getByTestId('ledger-filter').click();
    await a.page.getByTestId('ledger-period-month').click();
    await a.page.getByTestId('ledger-filter-bar').waitFor();
    const inMonth = await a.page.getByTestId('ledger-row').count();
    check(inMonth >= 1 && inMonth <= ledgerRows && (await a.page.getByTestId('ledger-filter-bar').textContent()).includes('This month'), `Filter → This month: ${inMonth} of ${ledgerRows} entries, with what was given and got`);
    await a.page.waitForTimeout(300);
    await shot(a.page, '05d-ledger-filter');
    await a.page.getByTestId('ledger-filter-clear').click();
    await a.page.getByTestId('ledger-filter-bar').waitFor({ state: 'detached' });
    check((await a.page.getByTestId('ledger-row').count()) === ledgerRows, 'Clear: the whole ledger again');
  }

  // Received → Payment received: reason, date, amount and mode; clears the oldest bills first.
  await a.page.getByTestId('ledger-received').click();
  await a.page.getByTestId('entry-sheet').waitFor();
  check((await a.page.getByTestId('entry-reason-payment').getAttribute('aria-checked')) === 'true' && (await a.page.getByTestId('entry-reason').textContent()).includes('Goods returned'),
    'Received asks for a reason (Payment received first, goods returned, …), the date, the amount and the mode');
  await a.page.getByTestId('entry-amount').fill('5000');
  await a.page.getByTestId('entry-mode-UPI').click();
  {
    const t = new Date();
    const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    check((await a.page.getByTestId('entry-date').inputValue()) === iso(t), 'the date is today by default');
    const earlier = new Date(t.getFullYear(), t.getMonth(), t.getDate() - 2);
    await a.page.getByTestId('entry-date').fill(iso(earlier));
    var payShown = `${String(earlier.getDate()).padStart(2, '0')}-${String(earlier.getMonth() + 1).padStart(2, '0')}-${earlier.getFullYear()}`;
  }
  await a.page.getByTestId('entry-settles').waitFor();
  check((await a.page.getByTestId('entry-settles').textContent()).includes('Balance after'), `it shows what it settles and the balance after (${await a.page.getByTestId('entry-settles').textContent()})`);
  await shot(a.page, '05e-payment-received');
  await a.page.getByTestId('entry-save').click();
  await a.page.waitForFunction((n) => document.querySelectorAll('[data-testid=ledger-row]').length === n, ledgerRows + 1);
  const after = await balance();
  check(Math.abs(after - (before - 5000)) < 0.01 && (await a.page.getByTestId('ledger-table').textContent()).includes('UPI'),
    `Payment received ₹5,000 by UPI: in the ledger and the balance updated (${before} → ${after})`);
  {
    const rows = await a.page.getByTestId('ledger-row').allTextContents();
    check(rows.some((r) => r.includes('Receipt') && r.includes(payShown) && r.includes('UPI')), `the payment is saved on the chosen date (${payShown})`);
  }

  // A bill with the payment card at the bottom: Full by default, then two partial payments.
  await a.page.goto(`${base}/app/#/doc/new/TAX_INVOICE?party=${abcId}`);
  await a.page.getByTestId('bill-payment').waitFor();
  check((await a.page.getByTestId('bill-payment-kind-full').getAttribute('aria-selected')) === 'true', 'new bill: payment card above Save, Full by default');
  await a.page.getByTestId('item-name-0').fill('Site survey');
  await a.page.getByTestId('item-qty-0').fill('1');
  await a.page.getByTestId('item-rate-0').fill('1000');
  const billTotal = amountOf(await a.page.getByTestId('grand-total').textContent());
  await a.page.getByTestId('bill-payment-kind-partial').click();
  await a.page.getByTestId('bill-payment-amount-0').fill('300');
  await a.page.getByTestId('bill-payment-add').click();
  await a.page.getByTestId('bill-payment-amount-1').fill('200');
  await a.page.getByTestId('bill-payment-row-mode-1').selectOption('UPI');
  check((await a.page.getByTestId('bill-payment-date-0').inputValue()) === (await a.page.getByTestId('doc-date').inputValue()), 'each payment has a date, the bill date by default');
  const laterDate = new Date(Date.now() + 3 * 864e5).toISOString().slice(0, 10);
  await a.page.getByTestId('bill-payment-date-1').fill(laterDate);
  check(amountOf(await a.page.getByTestId('bill-paid').textContent()) === 500 && Math.abs(amountOf(await a.page.getByTestId('bill-due').textContent()) - (billTotal - 500)) < 1,
    `Partial: ₹300 cash + ₹200 UPI → paid 500, due ${billTotal - 500}`);
  await a.page.getByTestId('bill-payment').scrollIntoViewIfNeeded();
  await shot(a.page, '05f-bill-payment');
  await a.page.getByTestId('save-doc').click();
  await a.page.getByTestId('view').waitFor();
  await a.page.goto(`${base}/app/#/party/${abcId}`);
  await a.page.getByTestId('ledger-row').first().waitFor();
  await a.page.waitForFunction((n) => document.querySelectorAll('[data-testid=ledger-row]').length === n, ledgerRows + 4); // the receipt, the bill and its two payments
  const withBill = await balance();
  check(Math.abs(withBill - (after + billTotal - 500)) < 0.01 && /Payment received[\s\S]*Cash[\s\S]*Payment received[\s\S]*UPI/.test(await a.page.getByTestId('ledger-table').textContent()) &&
      (await a.page.getByTestId('ledger-table').textContent()).includes(laterDate.split('-').reverse().join('-')),
    `the bill and the payment taken on it are in the ledger (${after} → ${withBill})`);

  // Given without a bill: goods sold on credit, straight into the ledger.
  await a.page.getByTestId('ledger-given').click();
  await a.page.getByTestId('entry-sheet').waitFor();
  check((await a.page.getByTestId('entry-reason-goods').getAttribute('aria-checked')) === 'true', 'Given: Goods sold (no bill) first');
  await a.page.getByTestId('entry-reason-credit').click();
  await a.page.getByTestId('entry-amount').fill('750');
  await shot(a.page, '05f-given');
  await a.page.getByTestId('entry-save').click();
  await a.page.getByTestId('entry-sheet').waitFor({ state: 'detached' });
  await a.page.waitForFunction((n) => document.querySelectorAll('[data-testid=ledger-row]').length === n, ledgerRows + 5);
  const withGiven = await balance();
  check(Math.abs(withGiven - (withBill + 750)) < 0.01 && (await a.page.getByTestId('ledger-row').allTextContents()).some((t) => t.includes('Credit given') && t.includes('Cash')), `Given ₹750 "Credit given": in the ledger at once (${withBill} → ${withGiven})`);
  await a.page.goto(`${base}/app/#/documents`);
  await a.page.getByTestId('doc-row').first().waitFor();
  check(!(await a.page.locator('[data-testid=doc-row]').allTextContents()).some((t) => t.includes('LE-') || t.includes('Credit given')), 'a ledger entry is not a document: not in Documents');
  await a.page.goto(`${base}/app/#/party/${abcId}`);
  await a.page.getByTestId('ledger-row').filter({ hasText: 'Credit given' }).click();
  await a.page.getByTestId('ledger-entry-sheet').waitFor();
  await a.page.getByTestId('ledger-entry-delete').click();
  await a.page.getByTestId('confirm-ok').click();
  await a.page.waitForFunction((n) => document.querySelectorAll('[data-testid=ledger-row]').length === n, ledgerRows + 4);
  check(Math.abs((await balance()) - withBill) < 0.01, 'an entry made here can be opened and deleted');

  // Unpaid bills, all in one place.
  await a.page.getByTestId('view-unpaid').click();
  await a.page.getByTestId('unpaid-sheet').waitFor();
  check((await a.page.getByTestId('view-unpaid').textContent()).includes('(0)') && (await a.page.getByTestId('open-bills-empty').count()) === 1,
    'View unpaid bills: none left for ABC (the advance cleared them) — "Nothing outstanding"');
  await shot(a.page, '05g-unpaid');
  await a.page.keyboard.press('Escape');
  await a.page.getByTestId('unpaid-sheet').waitFor({ state: 'detached' });

  // Send reminder (only while the customer owes you): goods sold without a bill, then WhatsApp and SMS with a pay-by date.
  check((await a.page.getByTestId('reminder-section').count()) === 0, 'no reminder while the balance is in the customer\'s favour');
  await a.page.getByTestId('ledger-given').click();
  await a.page.getByTestId('entry-amount').fill('10000');
  await a.page.getByTestId('entry-save').click();
  await a.page.getByTestId('entry-sheet').waitFor({ state: 'detached' });
  await a.page.getByTestId('reminder-section').scrollIntoViewIfNeeded();
  {
    const t = new Date(Date.now() + 5 * 864e5);
    const payBy = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
    // The due date through the calendar sheet (the modern picker, not the WebView's date dialog).
    await a.page.getByTestId('reminder-paydate-button').click();
    await a.page.getByTestId('reminder-paydate-sheet').waitFor();
    await a.page.waitForTimeout(400);
    await shot(a.page, '05h-calendar');
    if (!(await a.page.getByTestId(`cal-day-${payBy}`).count())) await a.page.getByTestId('cal-next').click();
    await a.page.getByTestId(`cal-day-${payBy}`).click();
    await a.page.getByTestId('reminder-paydate-sheet').waitFor({ state: 'detached' });
    check((await a.page.getByTestId('reminder-paydate').inputValue()) === payBy, `due date picked in the calendar: ${payBy}`);
    {
      const [row, given] = await Promise.all([a.page.getByTestId('reminder-section').boundingBox(), a.page.getByTestId('ledger-given').boundingBox()]);
      check(row.y < given.y && row.height < 60 && (await a.page.getByTestId('reminder-send').count()) === 1, 'one compact row (due date + Send reminder) just above Given / Received');
    }
    await a.page.evaluate(() => {
      window.__opened = [];
      window.open = (url) => (window.__opened.push(url), {});
    });
    await a.page.getByTestId('reminder-send').click();
    await a.page.getByTestId('reminder-sheet').waitFor();
    check((await a.page.getByTestId('reminder-whatsapp').count()) === 1 && (await a.page.getByTestId('reminder-sms').count()) === 1, 'Send reminder → choose WhatsApp or SMS');
    await a.page.waitForTimeout(400);
    await shot(a.page, '05h-reminder-choice');
    await a.page.getByTestId('reminder-whatsapp').click();
    const wa = decodeURIComponent((await a.page.evaluate(() => window.__opened.at(-1))) || '');
    const longDate = t.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
    check(wa.startsWith('https://wa.me/919876543210?text=') && wa.includes('outstanding') && wa.includes(`Kindly pay by ${longDate}`), `Send reminder → WhatsApp with the amount and "pay by ${longDate}"`);
    await shot(a.page, '05h-reminder');
    await a.page.getByTestId('reminder-send').click();
    await a.page.getByTestId('reminder-sms').click();
    const sms = decodeURIComponent((await a.page.evaluate(() => window.__opened.at(-1))) || '');
    check(sms.startsWith('sms:+919876543210?body=Dear ABC Construction') && sms.includes(`Kindly pay by ${longDate}`), 'Send reminder → SMS opens the SMS app with the message ready to send');
  }

  await a.page.goto(`${base}/app/#/parties/all`);
  await a.page.getByTestId('tab-dashboard').click();
  // Customize → Summary cards: figures and charts on Home.
  check((await a.page.getByTestId('summary-cards').count()) === 0, 'Home: no summary cards until chosen');
  await a.page.getByTestId('customize-dashboard').click();
  await a.page.getByTestId('customize').waitFor();
  for (const id of ['sales', 'received', 'owed', 'trend']) await a.page.getByTestId(`customize-card-${id}`).check();
  await a.page.getByTestId('customize-save').click();
  await a.page.getByTestId('summary-trend').waitFor();
  {
    const tiles = await a.page.locator('[data-testid^=summary-]').evaluateAll((els) => els.map((e) => e.dataset.testid));
    const bars = await a.page.locator('.summary-bar').count();
    check(['summary-sales', 'summary-received', 'summary-owed', 'summary-trend'].every((t) => tiles.includes(t)) && bars === 6 && /₹/.test(await a.page.getByTestId('summary-sales').textContent()),
      'Customize → Summary cards: sales, money received, customers owe you and a 6-month sales chart on Home');
    await shot(a.page, '05i-summary-cards');
  }
  await a.page.getByTestId('referral-share').click();
  const shareText = await a.page.getByTestId('share-message').inputValue();
  check(shareText.includes(`${base}/`) && shareText.includes(`${base}/mobile`) && !(await a.page.getByTestId('referral-code').count()) && (await a.page.getByTestId('referral-whatsapp').count()) === 1,
    'Dashboard Share: a promotional message with the download links (codes are for partners only)');
  await a.page.keyboard.press('Escape');

  console.log('Proof of Delivery');
  await a.page.goto(`${base}/app/#/doc/new/PROOF_OF_DELIVERY`);
  await a.page.getByTestId('editor').waitFor();
  await a.page.getByTestId('party-name').fill('ABC Construction Pvt Ltd');
  await a.page.getByTestId('item-name-0').fill('Teak Dining Table');
  await a.page.getByTestId('item-qty-0').fill('2');
  await a.page.getByTestId('more-details').click();
  await a.page.getByTestId('meta-receivedBy').fill('Suresh Patil');
  await a.page.getByTestId('meta-deliveredAt').fill('4:30 pm');
  await a.page.getByTestId('meta-deliveryCondition').selectOption('Received in good condition');
  await a.page.getByTestId('save-doc').click();
  await a.page.getByTestId('view').waitFor();
  const podText = await page1().textContent();
  check(podText.includes('PROOF OF DELIVERY') && podText.includes('POD-00001') && podText.includes('Suresh Patil') && podText.includes("Receiver's Signature & Stamp"),
    'Proof of Delivery: numbered POD-00001, receiver and acknowledgement printed');
  check((await page1().locator('.doc-pod-box', { hasText: '✓' }).count()) === 1, 'Proof of Delivery: condition ticked');
  await a.page.goto(`${base}/app/#/products`);
  await a.page.getByTestId('tab-settings').waitFor();

  console.log('Settings: documents, numbering, units, document types');
  await a.page.getByTestId('tab-settings').click();
  await shot(a.page, '07a-settings');
  for (const removed of ['units', 'general', 'currency']) check(!(await a.page.getByTestId(`settings-${removed}`).count()), `no ${removed} settings on the phone`);
  await a.page.getByTestId('settings-documents').click();
  await a.page.getByTestId('more-templates').locator('button').nth(5).waitFor();
  check((await a.page.getByTestId('more-templates').locator('button').count()) === 6, 'Settings → Documents: 4 featured templates and 6 more (GST, B2B, retail, standard)');
  await a.page.getByTestId('settings-template-retail').click();
  await a.page.getByTestId('sample-preview').locator('.doc-retail .doc-thanks').waitFor();
  await a.page.getByTestId('settings-template-gst-classic').click();
  await a.page.getByTestId('sample-preview').locator('.doc-tally-std.doc-gst-classic').waitFor();
  check(true, 'a template is previewed before it is saved (Retail, GST Classic)');
  await a.page.getByTestId('settings-template-modern').click();
  await a.page.getByTestId('sample-preview').locator('.doc-modern').waitFor();
  await a.page.getByTestId('copies-2').click();
  await shot(a.page, '07b-settings-documents');
  await a.page.getByTestId('settings-save').click();
  await a.page.getByText('Settings saved').waitFor();
  check(true, 'default template Modern and 2 copies saved (live sample)');
  await a.page.getByTestId('back').click();
  await a.page.getByTestId('settings-numbering').click();
  await a.page.getByTestId('seq-format-TAX_INVOICE').selectOption('{PREFIX}/{FY}/{NUM}');
  await a.page.getByTestId('seq-save-TAX_INVOICE').click();
  await a.page.getByText('Invoice numbering saved').waitFor();
  await a.page.waitForFunction(() => /^INV\/\d{4}-\d{2}\/0004$/.test(document.querySelector('[data-testid=seq-preview-TAX_INVOICE]')?.textContent || ''), null, { timeout: 5000 }).catch(() => {});
  check(/^INV\/\d{4}-\d{2}\/0004$/.test(await a.page.getByTestId('seq-preview-TAX_INVOICE').textContent()), 'numbering format INV/2026-27/0004');
  await a.page.getByTestId('back').click();
  await a.page.getByTestId('settings-types').click();
  await pick(a.page, 'type-choose', 'Delivery Challan');
  await a.page.getByTestId('type-title').fill('DELIVERY NOTE');
  await a.page.getByTestId('settings-save').click();
  await a.page.getByText('Delivery Challan settings saved').waitFor();
  check(true, 'per-type settings (title of the delivery challan)');
  await a.page.getByTestId('back').click();
  await a.page.getByTestId('tab-dashboard').click();
  // Home shows four cards; the challan is in + New.
  await a.page.getByTestId('fab-new').click();
  await a.page.getByTestId('new-DELIVERY_CHALLAN').click();
  await a.page.getByTestId('party-name').fill('Site office');
  await a.page.getByTestId('item-name-0').fill('Teak Dining Table');
  await pick(a.page, 'item-unit-0', 'Box');
  check(!(await a.page.getByTestId('item-rate-0').count()), 'delivery challan: no prices');
  await a.page.getByTestId('save-doc').click();
  await a.page.getByTestId('view').waitFor();
  check((await page1().textContent()).includes('DELIVERY NOTE') && (await page1().locator('.doc-modern').count()) >= 1, 'challan printed with its own title in the default template');
  check((await page1().locator('.doc-extra-copy').count()) === 1, 'second copy prepared for printing');

  console.log('Backup');
  await a.page.goto(`${base}/app/#/settings/backup`);
  await a.page.getByTestId('settings-backup').waitFor();
  const [backupDownload] = await Promise.all([a.page.waitForEvent('download'), a.page.getByTestId('backup').click()]);
  const backupFile = path.join(dataDir, 'backup.json');
  fs.copyFileSync(await backupDownload.path(), backupFile);
  const backup = JSON.parse(fs.readFileSync(backupFile, 'utf8'));
  {
    const docs = backup.stores.documents.filter((d) => d.document_type !== 'LEDGER_ENTRY');
    const entries = backup.stores.documents.length - docs.length;
    check(backup.format === 'docgen-mobile-data' && docs.length === 9 && entries === 2 && backup.stores.company.logo.startsWith('data:image'), `backup file with documents, ledger entries and logo (${docs.length} documents, ${entries} ledger entries)`);
  }
  await a.page.goto(`${base}/app/#/products`);
  await a.page.getByTestId('add-product').click();
  await a.page.getByTestId('product-name').fill('Added after the backup');
  await a.page.getByTestId('product-save').click();
  await a.page.getByTestId('product-list').getByText('Added after the backup').waitFor();
  await a.page.goto(`${base}/app/#/settings/backup`);
  await a.page.getByTestId('restore').click();
  await a.page.getByTestId('confirm-ok').click();
  const [restoreChooser] = await Promise.all([a.page.waitForEvent('filechooser'), a.page.getByTestId('restore-choose').click()]);
  await restoreChooser.setFiles(backupFile);
  await a.page.getByText('Backup restored').waitFor();
  await a.page.goto(`${base}/app/#/products`);
  await a.page.getByTestId('product-list').getByText('Office Chair').waitFor();
  check(!(await a.page.getByTestId('product-list').textContent()).includes('Added after the backup'), 'backup restored (product added later is gone)');
  await a.page.goto(`${base}/app/#/documents`);
  await rows().nth(8).waitFor();
  check((await rows().count()) === 9, 'all 9 documents back after the restore');

  console.log('Works offline, no repeated login');
  await a.page.goto(`${base}/app/`);
  await a.page.getByTestId('dashboard').waitFor();
  await a.page.reload();
  await a.page.getByTestId('dashboard').waitFor();
  await a.page.getByTestId('recent-documents').getByTestId('doc-row').nth(8).waitFor({ timeout: 10000 }).catch(() => {});
  check((await a.page.getByTestId('recent-documents').getByTestId('doc-row').count()) === 9, 'reopened without logging in; recent documents');
  await a.page.waitForTimeout(400);
  await a.page.screenshot({ path: path.join(siteShots, 'mobile-dashboard.png') });
  await a.context.setOffline(true);
  await a.page.reload();
  await a.page.getByTestId('dashboard').waitFor();
  await a.page.getByTestId('tab-documents').click();
  await rows().nth(4).waitFor();
  check(true, 'offline: the app opens and the documents are there');
  await a.context.setOffline(false);

  console.log('Installed app: opens from the phone; update from Settings → About');
  let shellHits = 0;
  const shellRoute = /\/app\/(\?[^#]*)?$/;
  await a.context.route(shellRoute, (route) => {
    shellHits += 1;
    route.continue();
  });
  await a.page.goto(`${base}/app/?source=pwa`);
  await a.page.getByTestId('dashboard').waitFor();
  shellHits = 0;
  await a.page.reload();
  await a.page.getByTestId('dashboard').waitFor();
  await a.page.goto(`${base}/app/?source=pwa#/documents`);
  await rows().first().waitFor();
  check(shellHits === 0, `installed app opened twice with no request to the server for the app (${shellHits})`);
  await a.page.goto(`${base}/app/?source=pwa#/settings/about`);
  await a.page.getByTestId('app-update').waitFor();
  await Promise.all([a.page.waitForEvent('load'), a.page.getByTestId('app-update').click()]);
  await a.page.getByTestId('settings-about').waitFor();
  check(shellHits >= 1, `Settings → About → Update app fetches the newest version from the server (${shellHits})`);
  await a.context.unroute(shellRoute);

  console.log('Phone limit enforced by the server; data from the first mobile version');
  const b = await phone();
  await b.page.goto(`${base}/app/`);
  await b.page.getByTestId('activation').waitFor();
  // Data saved by the first DocGen Mobile version on this phone.
  await b.page.evaluate(
    () =>
      new Promise((resolve) => {
        const req = indexedDB.open('docgen-mobile', 1);
        req.onsuccess = () => {
          const tx = req.result.transaction(['kv', 'documents', 'parties', 'products'], 'readwrite');
          tx.objectStore('kv').put({ name: 'Old Shop', gstin: '27AAPFU0939F1ZV', state: 'Maharashtra', upi: 'old@upi', bankName: 'SBI' }, 'company');
          tx.objectStore('kv').put({ TAX_INVOICE: 7 }, 'counters');
          tx.objectStore('documents').put({ type: 'TAX_INVOICE', number: 'INV-00007', status: 'SENT', date: '2026-09-01', party: { name: 'Old Customer', state: 'Maharashtra' }, placeOfSupply: 'Maharashtra', taxMode: 'INTRA', items: [{ name: 'Old item', qty: '1', rate: '1000', taxRate: '18', unit: 'Nos' }], roundOff: true, notes: '', terms: '', createdAt: '2026-09-01T10:00:00Z', updatedAt: '2026-09-01T10:00:00Z' });
          tx.oncomplete = () => resolve();
        };
      }),
  );
  // The updated app starts with the old data present (as after an update).
  await b.page.evaluate(() => new Promise((resolve) => { const r = indexedDB.deleteDatabase('docgen-data'); r.onsuccess = r.onerror = r.onblocked = () => resolve(); }));
  await b.page.reload();
  await b.page.getByTestId('activation').waitFor();
  await b.page.getByTestId('mode-login').click();
  await b.page.getByTestId('login-email').fill('priya@example.com');
  await b.page.getByTestId('login-password').fill('priya-pass-123');
  await b.page.getByTestId('activate').click();
  await b.page.getByTestId('dashboard').waitFor();
  check(true, 'second phone signs in with email and password');
  await b.page.getByTestId('tab-documents').click();
  await b.page.getByTestId('documents-list').getByText('INV-00007').waitFor();
  check((await b.page.getByTestId('documents-list').textContent()).includes('1,180.00'), 'data from the first mobile version carried over (invoice INV-00007, ₹1,180.00)');
  await b.page.getByTestId('new-document-btn').click();
  await b.page.getByTestId('new-TAX_INVOICE').click();
  await b.page.waitForFunction(() => document.querySelector('[data-testid=doc-number]')?.placeholder === 'INV-00008');
  check(true, 'numbering continues after the old invoices (INV-00008)');
  await b.page.goto(`${base}/app/#/settings`);
  const c = await phone();
  await c.page.goto(`${base}/app/`);
  await c.page.getByTestId('mode-key').click();
  await c.page.getByTestId('license-key').fill(license.code);
  await c.page.getByTestId('activate').click();
  await c.page.getByTestId('activation-error').waitFor();
  check((await c.page.getByTestId('activation-error').textContent()).includes('2 phone'), 'third phone refused: the license allows 2 phones');
  await c.page.evaluate(() => localStorage.setItem('docgen.mobile.license', JSON.stringify({ key: 'FAKE-FAKE-FAKE', expiresAt: '2099-01-01' })));
  await c.page.reload();
  await c.page.getByTestId('activation').waitFor();
  check(await c.page.getByTestId('activation').isVisible(), 'writing a license into local storage does not unlock the app');
  // The first phone signs out → its place is free.
  await a.page.goto(`${base}/app/#/settings/license`);
  await a.page.getByTestId('license-signout').click();
  await a.page.getByTestId('confirm-ok').click();
  await a.page.getByTestId('activation').waitFor();
  check(true, 'phone signed out (place freed on the server)');
  await c.page.getByTestId('mode-key').click();
  await c.page.getByTestId('license-key').fill(license.code);
  await c.page.getByTestId('activate').click();
  await c.page.getByTestId('setup').waitFor();
  check(true, 'another phone can now be activated');

  console.log('License checks');
  await admin('PUT', `/licenses/${license.id}`, { expiresAt: new Date(Date.now() - 86400000).toISOString() });
  await b.page.goto(`${base}/app/#/settings/license`);
  await b.page.getByTestId('license-check').click();
  await b.page.getByTestId('locked').waitFor();
  check((await b.page.getByTestId('locked').textContent()).includes('expired'), 'expired license (checked with the server) locks the app');
  await shot(b.page, '06-expired');
  await admin('POST', `/licenses/${license.id}/extend`, { days: 365 });
  await b.page.getByTestId('check-again').click();
  await b.page.getByTestId('license-card').waitFor();
  check((await b.page.getByTestId('license-expiry').textContent()).length > 4, 'the new expiry date is shown');
  check(true, 'extended license → "Check again" unlocks');
  const released = (await admin('GET', `/licenses/${license.id}`)).devices.filter((d) => d.kind === 'mobile');
  const bId = await b.page.evaluate(() => localStorage.getItem('docgen.mobile.device'));
  const phoneB = released.find((d) => !d.released_at && d.device_id === bId);
  await admin('POST', `/licenses/${license.id}/devices/${phoneB.id}/release`);
  await b.page.getByTestId('license-check').click();
  await b.page.getByTestId('activation').waitFor();
  check(true, 'a phone removed in the client/admin panel must activate again');

  // A phone on the same Wi-Fi opening http://<computer's address>:8787/app/ — not a secure context, so the browser
  // has no crypto.randomUUID / crypto.subtle and no service worker. Activation must still work.
  const lan = Object.values(os.networkInterfaces()).flat().find((n) => n && n.family === 'IPv4' && !n.internal)?.address;
  if (lan) {
    console.log(`Plain http:// address (${lan})`);
    const [lanLicense] = (await admin('POST', '/licenses', { clientId: client.id, activateNow: true, maxMobileDevices: 1 })).licenses;
    const c = await phone();
    await c.page.goto(`http://${lan}:${port}/app/`);
    await c.page.getByTestId('activation').waitFor();
    check(await c.page.evaluate(() => !window.isSecureContext && typeof crypto.randomUUID !== 'function' && !crypto.subtle), 'plain http:// network address: not a secure context');
    check((await c.page.getByTestId('install-banner').textContent()).includes('https://'), 'explains that installing needs an https:// address');
    await c.page.getByTestId('mode-key').click();
    await c.page.getByTestId('license-key').fill(lanLicense.code);
    await c.page.getByTestId('activate').click();
    await c.page.getByTestId('setup').waitFor();
    check(true, 'license activates over plain http:// (no crypto.randomUUID error)');
    await c.page.getByTestId('setup-next').click();
    await c.page.getByTestId('setup-next').click();
    await c.page.getByTestId('setup-save').click();
    await c.page.getByTestId('dashboard').waitFor();
    await c.page.getByTestId('create-TAX_INVOICE').click();
    await c.page.getByTestId('party-name').fill('Walk-in customer');
    await c.page.getByTestId('item-name-0').fill('Repair');
    await c.page.getByTestId('item-rate-0').fill('500');
    await c.page.getByTestId('save-doc').click();
    await c.page.getByTestId('view').waitFor();
    check((await c.page.getByTestId('doc-page').textContent()).includes('INV-00001'), 'documents work over plain http:// too');
    await c.page.goto(`http://${lan}:${port}/app/`);
    await c.page.getByTestId('dashboard').waitFor();
    await c.page.reload();
    await c.page.getByTestId('dashboard').waitFor();
    check(true, 'reopened without activating again (signature checked without crypto.subtle)');
  }

  console.log('Free trial of the web app (15 days, then 3 documents for good)');
  {
    const reg = await fetch(`${base}/api/portal/auth/register`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: 'Tara Shah', email: 'tara@example.com', password: 'tara-pass-123' }) });
    check(reg.ok, 'a customer account without a license');
    const t = await phone();
    await t.page.goto(`${base}/app/`);
    await t.page.getByTestId('activation').waitFor();
    await t.page.getByTestId('login-email').fill('tara@example.com');
    await t.page.getByTestId('login-password').fill('tara-pass-123');
    await t.page.getByTestId('activate').click();
    await t.page.getByTestId('setup').waitFor();
    check(true, 'free trial starts with the account (no license key)');
    await t.page.getByTestId('setup-next').click();
    await t.page.getByTestId('company-name').fill('Shah Studio');
    await t.page.getByTestId('setup-next').click();
    await t.page.getByTestId('setup-save').click();
    await t.page.getByTestId('dashboard').waitFor();
    check((await t.page.getByTestId('trial-chip').textContent()).includes('15'), 'dashboard shows the trial: 15 days left');
    // Day 16 with 2 of the 3 free documents already used (as the server keeps it for the account).
    const { createKnex } = await import(path.join(here, '../../backend/src/db.js'));
    const db = createKnex({ databaseUrl: '', sqliteFile: path.join(dataDir, 'docgen.sqlite') });
    await db('clients').where({ email: 'tara@example.com' }).update({ web_trial_started_at: new Date(Date.now() - 16 * 86400000).toISOString(), web_free_docs_used: 2 });
    await db.destroy();
    await t.page.goto(`${base}/app/#/settings/license`);
    await t.page.getByTestId('trial-check').click();
    await t.page.getByTestId('trial-free-left').filter({ hasText: '1 of 3' }).waitFor();
    check(true, 'after the trial: 1 of 3 free documents left');
    await t.page.goto(`${base}/app/#/`);
    await t.page.getByTestId('create-TAX_INVOICE').click();
    await t.page.getByTestId('party-name').fill('Last free customer');
    await t.page.getByTestId('item-name-0').fill('Consulting');
    await t.page.getByTestId('item-rate-0').fill('900');
    await t.page.getByTestId('save-doc').click();
    await t.page.getByTestId('view').waitFor();
    check(true, 'the last free document is saved and shown');
    await t.page.goto(`${base}/app/#/`);
    await t.page.getByTestId('create-TAX_INVOICE').click();
    await t.page.getByTestId('party-name').fill('One more customer');
    await t.page.getByTestId('item-name-0').fill('Consulting');
    await t.page.getByTestId('item-rate-0').fill('900');
    await t.page.getByTestId('save-doc').click();
    await t.page.getByTestId('trial-ended').waitFor();
    check(true, 'a 4th document is refused: the app asks for a license');
    check((await t.page.getByTestId('activation').textContent()).split('free documents are used').length === 2, 'the message is shown once');
    await t.page.reload();
    await t.page.getByTestId('trial-ended').waitFor();
    check(true, 'still locked after reopening (documents are kept)');
    const used = await fetch(`${base}/api/app/trial/document`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token: 'x' }) });
    check(used.status >= 400, 'the server does not count documents without a valid trial token');
    await t.context.close();
  }

  console.log(`\nAll ${passed} mobile checks passed.`);
} catch (e) {
  console.error('MOBILE E2E FAILED:', e.message.split('\n').slice(0, 3).join(' | '));
  for (const [i, ctx] of browser.contexts().entries()) for (const pg of ctx.pages()) await pg.screenshot({ path: path.join(shots, `failure-${i}.png`) }).catch(() => {});
  process.exitCode = 1;
} finally {
  await browser.close();
  server.kill();
  fs.rmSync(dataDir, { recursive: true, force: true });
}
