/** Client portal API: account, business details, plans, checkout, licenses. */
import { chargeFor, countryPriceMap, detectCountry, minorUnits, siteForCountry } from '../services/pricing.js';

import { Router } from 'express';
import { z } from 'zod';
import { insertOne, isMysql, nowIso, parseJson, updateOne } from '../db.js';
import { ApiError, clientIp, notFound, pageQuery, paginate, parse } from '../lib/http.js';
import { config } from '../config.js';
import { limits, optionalClient, requireClient } from '../lib/auth.js';
import { burnPasswordCheck, hashPassword, passwordFingerprint, signPurposeToken, signSession, verifyPassword, verifyPurposeToken } from '../lib/security.js';
import { audit, getAppConfig, getSiteConfig } from '../services/common.js';
import { availableDownloads, freeTrialDownloads, getDownloadSettings, isEntitled } from '../services/downloads.js';
import { mailEnabled, sendPasswordReset, sendPaymentReceipt } from '../services/mail.js';
import { fulfillPayment, publicLicense } from '../services/licenses.js';
import { sendPurchase } from '../services/meta.js';
import { durationLabel, pricesByPlan, publicPrice, resolvePrice } from '../services/products.js';
import { getProvider, listProviders } from '../payments/index.js';
import { createCommission, newClientPartner, paymentPartner, recordPartner } from '../services/partners.js';
import { SUPPORT_TOPICS, addMessage, createRequest, publicRequest, requestMessages, setStatus } from '../services/support.js';

const password = z.string().min(8, 'must be at least 8 characters').max(200);
/** Mobile number: digits with an optional +country code; spaces and dashes are ignored. */
const mobile = z
  .string()
  .trim()
  .transform((v) => v.replace(/[\s()-]/g, ''))
  .refine((v) => /^\+?\d{10,15}$/.test(v), 'must be a valid mobile number');
/** "I agree to the Terms & Conditions" must be ticked before a payment is started. */
const acceptTerms = z.literal(true, { error: 'please accept the Terms & Conditions to continue' });
const supportText = z.string().trim().min(10, 'please describe your question in a few words').max(5000);
const gstin = z
  .string()
  .trim()
  .toUpperCase()
  .max(15)
  .refine((v) => v === '' || /^[0-9]{2}[A-Z0-9]{10}[0-9A-Z]{3}$/.test(v), 'must be a valid 15-character GSTIN')
  .optional();

export const businessSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  phone: z.string().trim().max(30).optional(),
  business_name: z.string().trim().max(160).optional(),
  business_type: z.string().trim().max(40).optional(),
  gstin,
  address: z.string().trim().max(500).optional(),
  city: z.string().trim().max(80).optional(),
  state: z.string().trim().max(80).optional(),
  pin: z.string().trim().max(12).optional(),
  country: z.string().trim().max(60).optional(),
});

/** The offer page's "N businesses bought DocGen in the last 7 days" line counts paid orders over this many days. */
export const RECENT_SALES_DAYS = 7;
// Tracking data must never block a sign-up: over-long values are shortened, malformed ones dropped.
const shortText = (max) => z.string().trim().max(4000).transform((v) => v.slice(0, max)).optional().default('');
const attributionSchema = z
  .object({
    utm_source: shortText(60),
    utm_medium: shortText(60),
    utm_campaign: shortText(120),
    utm_term: shortText(120),
    utm_content: shortText(120),
    gclid: shortText(200),
    fbclid: shortText(300),
    landing: shortText(300),
    referrer: shortText(300),
    /** Partner code from a /r/<code> link (kept by the website for 30 days). */
    ref_code: shortText(12),
  })
  .partial()
  .optional()
  .catch({});

/** Browser details for the Meta Conversions API (Pixel cookies, page). Optional; malformed values are dropped. */
const trackingSchema = z
  .object({
    fbp: shortText(120),
    fbc: shortText(400),
    path: shortText(200),
  })
  .partial()
  .optional()
  .catch({});

/** Where a new client came from: explicit UTM tags win; ad click ids and referrers fill the gaps. */
export function signupSource(a = {}) {
  let source = (a.utm_source || '').toLowerCase();
  let medium = (a.utm_medium || '').toLowerCase();
  if (!source && a.gclid) [source, medium] = ['google', medium || 'cpc'];
  if (!source && a.fbclid) [source, medium] = ['facebook', medium || 'paid-social'];
  if (!source && a.referrer) {
    try {
      source = new URL(a.referrer).hostname.replace(/^www\./, '');
      medium = medium || 'referral';
    } catch {
      /* not a URL */
    }
  }
  if (!source && a.ref_code) [source, medium] = ['partner', 'partner-referral'];
  const details = Object.fromEntries(['utm_term', 'utm_content', 'gclid', 'fbclid', 'landing', 'referrer', 'ref_code'].filter((k) => a[k]).map((k) => [k, a[k]]));
  return {
    ref_source: (source || 'direct').slice(0, 60),
    ref_medium: medium.slice(0, 60),
    ref_campaign: (a.utm_campaign || '').slice(0, 120),
    ref_details: JSON.stringify(details),
  };
}

export const publicClient = (c) => ({
  id: c.id,
  email: c.email,
  name: c.name,
  phone: c.phone,
  businessName: c.business_name,
  businessType: c.business_type,
  gstin: c.gstin,
  address: c.address,
  city: c.city,
  state: c.state,
  pin: c.pin,
  country: c.country,
  status: c.status,
  createdAt: c.created_at,
  lastLoginAt: c.last_login_at,
  hasPassword: !!c.password_hash,
  source: c.source,
  signup: { source: c.ref_source || '', medium: c.ref_medium || '', campaign: c.ref_campaign || '', details: parseJson(c.ref_details, {}) },
  partnerId: c.partner_id ?? null,
  partnerCode: c.partner_code || '',
  partnerAt: c.partner_at || null,
});

export const publicPayment = (p) => ({
  id: p.id,
  planId: p.plan_id,
  planName: p.plan_name,
  durationDays: p.duration_days ?? null,
  durationLabel: p.duration_days == null ? '' : durationLabel(p.duration_days),
  renewal: !!p.renew_license_id,
  licenseId: p.license_id,
  provider: p.provider,
  providerOrderId: p.provider_order_id,
  providerPaymentId: p.provider_payment_id,
  amount: p.amount_paise / minorUnits(p.currency),
  amountPaise: p.amount_paise,
  currency: p.currency,
  status: p.status,
  paidAt: p.paid_at,
  createdAt: p.created_at,
  partnerId: p.partner_id ?? null,
  partnerCode: p.partner_code || '',
});

/** A product with its price options (`prices`: from `pricesByPlan`). */
export const publicPlan = (p, prices = null) => ({
  id: p.id,
  code: p.code,
  name: p.name,
  description: p.description,
  price: p.price_paise / 100,
  pricePaise: p.price_paise,
  currency: p.currency,
  durationDays: p.duration_days,
  maxDevices: p.max_devices,
  maxMobileDevices: p.max_mobile_devices ?? 0,
  prices: (prices || []).map(publicPrice),
  features: parseJson(p.features, []),
  isActive: !!p.is_active,
  isPublic: !!p.is_public,
  sortOrder: p.sort_order,
});

/** Products on sale with their price per license duration. */
async function productsOnSale(knex) {
  const rows = await knex('plans').where({ is_active: true, is_public: true }).orderBy('sort_order');
  const prices = await pricesByPlan(knex, rows);
  return rows.map((p) => publicPlan(p, prices.get(p.id)));
}

/** Paid orders in the last 7 days, for the offer page's "N businesses bought" line; 0 below 5 (too few to show). */
async function recentSales(knex) {
  const since = new Date(Date.now() - RECENT_SALES_DAYS * 86400000).toISOString();
  const row = await knex('payments').where({ status: 'paid' }).where('paid_at', '>=', since).count({ n: '*' }).first();
  const n = Number(row?.n) || 0;
  return n >= 5 ? n : 0;
}

/**
 * The plan length people buy most (paid orders, all time), so the offer page says "Most popular" only when it is
 * true. null below 5 paid orders, or when no length clearly leads.
 */
async function popularDays(knex) {
  const rows = await knex('payments').where({ status: 'paid' }).whereNotNull('duration_days').groupBy('duration_days').select('duration_days').count({ n: '*' });
  const counts = rows.map((r) => ({ days: Number(r.duration_days), n: Number(r.n) })).sort((a, b) => b.n - a.n);
  const total = counts.reduce((sum, r) => sum + r.n, 0);
  if (total < 5 || (counts[1] && counts[1].n === counts[0].n)) return null;
  return counts[0].days;
}

/** How long the website data is kept in memory: most page views then need no database query at all. */
export const SITE_CACHE_MS = 60_000;
const siteCache = new WeakMap(); // knex → { at, promise }

/**
 * sitePayload, kept for a minute (per database). Anything an admin saves clears it at once (adminRoutes), so
 * website changes show immediately; only "bought in the last 7 days" and "Most popular" can lag up to a minute.
 */
export function cachedSitePayload(knex) {
  const hit = siteCache.get(knex);
  if (hit && Date.now() - hit.at < SITE_CACHE_MS) return hit.promise;
  const promise = sitePayload(knex);
  siteCache.set(knex, { at: Date.now(), promise });
  promise.catch(() => siteCache.delete(knex));
  return promise;
}
export const clearSiteCache = (knex) => siteCache.delete(knex);

/**
 * Everything the product page, the offer page and checkout show (GET /api/portal/site). The server also puts it
 * into the HTML of / and /offer, so those pages show at once without waiting for this request.
 */
export async function sitePayload(knex) {
  const downloads = await getDownloadSettings(knex);
  const site = await getSiteConfig(knex);
  return {
    site,
    recentSales: site.offer?.showBuyers ? await recentSales(knex) : 0,
    popularDays: await popularDays(knex),
    products: await productsOnSale(knex),
    /** Prices in other countries' currencies; each visitor gets the products in theirs (services/pricing.js). */
    countryPrices: await countryPriceMap(knex),
    mobileAvailable: downloads.mobile.enabled,
    /** The public 15-day trial installers (/free-download); [] = "coming soon". */
    freeTrial: await freeTrialDownloads(knex),
    providers: listProviders(),
    emailEnabled: mailEnabled(),
    supportEmail: config.supportEmail,
  };
}

export function portalRoutes(knex) {
  const r = Router();
  const auth = requireClient(knex);

  r.get('/plans', async (req, res) => {
    const site = siteForCountry(await cachedSitePayload(knex), detectCountry(req, req.query.country));
    res.json({ plans: site.products, pricing: site.pricing, providers: listProviders(), emailEnabled: mailEnabled() });
  });

  /** Everything the product page and checkout show: website content, the product(s) for sale, payment methods. */
  r.get('/site', async (req, res) => {
    res.set('Cache-Control', 'no-cache');
    res.set('Vary', 'Cookie');
    res.json(siteForCountry(await cachedSitePayload(knex), detectCountry(req, req.query.country)));
  });

  /**
   * Buy without an account: name, mobile and email → payment. The account is created now (without a
   * password) so the payment, the license and the receipt belong to it; after payment the buyer is
   * signed in and can set a password. An email that already has an account must sign in instead.
   */
  r.post('/checkout/start', limits.auth, async (req, res) => {
    const body = parse(
      z.object({
        name: z.string().trim().min(2, 'please enter your name').max(120),
        email: z.string().trim().toLowerCase().email('please enter a valid email').max(190),
        phone: mobile,
        planId: z.coerce.number().int().positive().optional(),
        priceId: z.coerce.number().int().positive().optional(),
        provider: z.string().max(30).optional(),
        /** The country the visitor chose on the website (its prices); the amount is looked up here. */
        country: z.string().trim().max(2).optional().default(''),
        acceptTerms,
        attribution: attributionSchema,
        tracking: trackingSchema,
      }),
      req.body,
    );
    const plan = await saleProduct(knex, body.planId);
    const provider = getProvider(body.provider || defaultProvider());
    let client = await knex('clients').where({ email: body.email }).first();
    if (client) {
      const paid = await knex('payments').where({ client_id: client.id, status: 'paid' }).first('id');
      if (client.password_hash || paid) {
        throw new ApiError(409, 'ACCOUNT_EXISTS', 'You already have an account with this email. Please sign in to buy or renew.');
      }
      if (client.status !== 'active') throw new ApiError(403, 'ACCOUNT_SUSPENDED', 'This account is suspended. Please contact support.');
      client = await updateOne(knex, 'clients', { id: client.id }, { name: body.name, phone: body.phone, updated_at: nowIso() });
      await recordPartner(knex, client, body.attribution?.ref_code);
      client = await knex('clients').where({ id: client.id }).first();
    } else {
      const ts = nowIso();
      client = await insertOne(knex, 'clients', {
        ...signupSource(body.attribution),
        ...(await newClientPartner(knex, body.attribution?.ref_code, body.email)),
        name: body.name,
        email: body.email,
        phone: body.phone,
        password_hash: '',
        source: 'checkout',
        created_at: ts,
        updated_at: ts,
      });
      await audit(knex, { actorType: 'client', actorId: client.id, action: 'client.checkout_signup', entity: 'client', entityId: client.id, ip: clientIp(req) });
    }
    const price = await resolvePrice(knex, plan, body.priceId);
    const started = await startPayment(knex, { client, plan, price, provider, req, tracking: body.tracking, refCode: body.attribution?.ref_code, country: body.country });
    res.status(201).json({ ...started, checkoutToken: signPurposeToken('checkout', { sub: String(client.id), pid: started.payment.id }, '6h') });
  });

  /** Payment confirmation for /checkout/start. When paid: the license, and a session (the buyer is signed in). */
  r.post('/checkout/confirm', limits.auth, async (req, res) => {
    const { checkoutToken, ...rest } = req.body || {};
    const link = verifyPurposeToken(checkoutToken, 'checkout');
    const payment = link && (await knex('payments').where({ id: Number(link.pid), client_id: Number(link.sub) }).first());
    if (!payment) throw new ApiError(400, 'CHECKOUT_EXPIRED', 'This checkout has expired. Please start again.');
    const result = await confirmPayment(knex, payment, rest, req);
    if (!result.license) return res.status(202).json(result);
    const client = await knex('clients').where({ id: payment.client_id }).first();
    if (client.status !== 'active') throw new ApiError(403, 'ACCOUNT_SUSPENDED', 'This account is suspended. Please contact support.');
    await knex('clients').where({ id: client.id }).update({ last_login_at: nowIso() });
    return res.json({ ...result, token: signSession('client', client), client: publicClient(client) });
  });

  r.post('/auth/register', limits.auth, async (req, res) => {
    const body = parse(
      z.object({
        name: z.string().trim().min(2).max(120),
        email: z.string().trim().toLowerCase().email().max(190),
        password,
        phone: z.string().trim().max(30).optional().default(''),
        attribution: attributionSchema,
      }),
      req.body,
    );
    const exists = await knex('clients').where({ email: body.email }).first('id');
    if (exists) throw new ApiError(409, 'EMAIL_TAKEN', 'An account with this email already exists. Please sign in.');
    const ts = nowIso();
    const client = await insertOne(knex, 'clients', {
        ...signupSource(body.attribution),
        ...(await newClientPartner(knex, body.attribution?.ref_code, body.email)),
        name: body.name,
        email: body.email,
        phone: body.phone,
        password_hash: await hashPassword(body.password),
        created_at: ts,
        updated_at: ts,
        last_login_at: ts,
      });
    await audit(knex, { actorType: 'client', actorId: client.id, action: 'client.register', entity: 'client', entityId: client.id, ip: clientIp(req) });
    res.status(201).json({ token: signSession('client', client), client: publicClient(client) });
  });

  r.post('/auth/login', limits.auth, async (req, res) => {
    const body = parse(z.object({ email: z.string().trim().toLowerCase().email(), password: z.string().min(1).max(200) }), req.body);
    const client = await knex('clients').where({ email: body.email }).first();
    const ok = client ? await verifyPassword(body.password, client.password_hash) : await burnPasswordCheck(body.password);
    if (client && !client.password_hash) {
      throw new ApiError(401, 'NO_PASSWORD', 'This account has no password yet. Use “Forgot password?” to create one — we will email you a link.');
    }
    if (!client || !ok) throw new ApiError(401, 'INVALID_LOGIN', 'Incorrect email or password.');
    if (client.status !== 'active') throw new ApiError(403, 'ACCOUNT_SUSPENDED', 'Your account is suspended. Please contact support.');
    await knex('clients').where({ id: client.id }).update({ last_login_at: nowIso() });
    res.json({ token: signSession('client', client), client: publicClient(client) });
  });

  /** Email a password reset link. Same answer whether or not the email exists. */
  r.post('/auth/forgot', limits.auth, async (req, res) => {
    const body = parse(z.object({ email: z.string().trim().toLowerCase().email().max(190) }), req.body);
    if (!mailEnabled()) return res.json({ emailEnabled: false, supportEmail: config.supportEmail });
    const client = await knex('clients').where({ email: body.email }).first();
    if (client && client.status === 'active') {
      const token = signPurposeToken('reset', { sub: String(client.id), tv: client.token_version, ph: passwordFingerprint(client.password_hash) }, '1h');
      try {
        await sendPasswordReset(client, `${config.portalUrl}/reset-password?token=${encodeURIComponent(token)}`);
      } catch (err) {
        console.error('Password reset email failed:', err.message);
        throw new ApiError(503, 'EMAIL_FAILED', `We could not send the email right now. Please try again later or write to ${config.supportEmail}.`);
      }
      await audit(knex, { actorType: 'client', actorId: client.id, action: 'client.password_reset_requested', entity: 'client', entityId: client.id, ip: clientIp(req) });
    }
    return res.json({ emailEnabled: true });
  });

  /** Set a new password with a reset link; signs the client in. */
  r.post('/auth/reset', limits.auth, async (req, res) => {
    const body = parse(z.object({ token: z.string().min(10).max(2000), password }), req.body);
    const payload = verifyPurposeToken(body.token, 'reset');
    const client = payload && (await knex('clients').where({ id: Number(payload.sub) }).first());
    if (!client || client.token_version !== payload.tv || passwordFingerprint(client.password_hash) !== payload.ph) {
      throw new ApiError(400, 'INVALID_RESET_LINK', 'This link has expired or was already used. Please request a new one.');
    }
    if (client.status !== 'active') throw new ApiError(403, 'ACCOUNT_SUSPENDED', 'Your account is suspended. Please contact support.');
    const updated = await updateOne(knex, 'clients', { id: client.id }, {
      password_hash: await hashPassword(body.password),
      token_version: client.token_version + 1,
      last_login_at: nowIso(),
      updated_at: nowIso(),
    });
    await audit(knex, { actorType: 'client', actorId: client.id, action: 'client.password_reset', entity: 'client', entityId: client.id, ip: clientIp(req) });
    res.json({ token: signSession('client', updated), client: publicClient(updated) });
  });

  r.get('/me', auth, async (req, res) => {
    res.json({ client: publicClient(req.client) });
  });

  r.put('/me', auth, async (req, res) => {
    const body = parse(businessSchema, req.body);
    const client = await updateOne(knex, 'clients', { id: req.client.id }, { ...body, updated_at: nowIso() });
    res.json({ client: publicClient(client) });
  });

  r.put('/me/password', auth, limits.auth, async (req, res) => {
    const firstPassword = !req.client.password_hash;
    const body = parse(z.object({ currentPassword: firstPassword ? z.string().max(200).optional() : z.string().min(1), newPassword: password }), req.body);
    if (!firstPassword && !(await verifyPassword(body.currentPassword, req.client.password_hash))) {
      throw new ApiError(400, 'WRONG_PASSWORD', 'Your current password is incorrect.');
    }
    const client = await updateOne(knex, 'clients', { id: req.client.id }, { password_hash: await hashPassword(body.newPassword), token_version: req.client.token_version + 1, updated_at: nowIso() });
    await audit(knex, { actorType: 'client', actorId: client.id, action: 'client.password', entity: 'client', entityId: client.id, ip: clientIp(req) });
    res.json({ token: signSession('client', client), client: publicClient(client) });
  });

  r.get('/licenses', auth, async (req, res) => {
    const rows = await knex('licenses')
      .leftJoin('plans', 'plans.id', 'licenses.plan_id')
      .where('licenses.client_id', req.client.id)
      .select('licenses.*', 'plans.name as plan_name')
      .orderBy('licenses.id', 'desc')
      .limit(100);
    const devices = rows.length
      ? await knex('devices').whereIn('license_id', rows.map((l) => l.id)).whereNull('released_at').orderBy('activated_at')
      : [];
    res.json({
      licenses: rows.map((l) => ({
        ...publicLicense(l),
        devices: devices
          .filter((d) => d.license_id === l.id)
          .map((d) => ({ id: d.id, kind: d.kind, name: d.device_name, platform: d.platform, appVersion: d.app_version, activatedAt: d.activated_at, lastSeenAt: d.last_seen_at })),
      })),
    });
  });

  r.post('/licenses/:id/devices/:deviceRowId/release', auth, async (req, res) => {
    const license = await knex('licenses').where({ id: Number(req.params.id), client_id: req.client.id }).first();
    if (!license) throw notFound('License');
    const n = await knex('devices')
      .where({ id: Number(req.params.deviceRowId), license_id: license.id })
      .whereNull('released_at')
      .update({ released_at: nowIso() });
    if (!n) throw notFound('Computer');
    await audit(knex, { actorType: 'client', actorId: req.client.id, action: 'device.release', entity: 'license', entityId: license.id, ip: clientIp(req) });
    res.status(204).end();
  });

  /**
   * Downloads for paying customers (Admin → Downloads): Windows / macOS / Linux installers
   * (personal links that expire after 30 minutes, or the admin's link) and DocGen Mobile.
   */
  r.get('/downloads', auth, async (req, res) => {
    const { config: appConfig } = await getAppConfig(knex);
    const version = appConfig.app.latestVersion;
    res.set('Cache-Control', 'no-store');
    if (!(await isEntitled(knex, req.client.id))) return res.json({ entitled: false, version, files: [] });
    const files = await availableDownloads(knex, req.client.id, '30m');
    const hasInstaller = files.some((f) => f.type !== 'page');
    res.json({ entitled: true, version, files, externalUrl: hasInstaller ? '' : appConfig.app.downloadUrl });
  });

  r.get('/payments', auth, async (req, res) => {
    const q = parse(pageQuery, req.query);
    const result = await paginate(
      knex,
      'payments',
      q,
      (qb) => qb.where('payments.client_id', req.client.id),
      { orderBy: [['payments.id', 'desc']], select: ['payments.*'] },
    );
    const plans = Object.fromEntries((await knex('plans').select('id', 'name')).map((p) => [p.id, p.name]));
    res.json({ ...result, rows: result.rows.map((p) => publicPayment({ ...p, plan_name: plans[p.plan_id] })) });
  });

  /** Start a purchase (or renewal). Returns what the portal needs to open the provider's checkout. */
  r.post('/checkout', auth, async (req, res) => {
    const body = parse(
      z.object({
        planId: z.coerce.number().int().positive().optional(),
        priceId: z.coerce.number().int().positive().optional(),
        provider: z.string().max(30).optional(),
        renewLicenseId: z.coerce.number().int().positive().optional(),
        country: z.string().trim().max(2).optional().default(''),
        acceptTerms,
        tracking: trackingSchema,
        /** Referral code kept by the website (30 days), if any. */
        refCode: z.string().trim().max(40).optional().default('').catch(''),
      }),
      req.body,
    );
    const plan = await saleProduct(knex, body.planId);
    const price = await resolvePrice(knex, plan, body.priceId);
    const provider = getProvider(body.provider || defaultProvider());
    if (body.renewLicenseId) {
      const owned = await knex('licenses').where({ id: body.renewLicenseId, client_id: req.client.id }).first();
      if (!owned) throw notFound('License');
      if (owned.status === 'suspended' || owned.status === 'revoked') {
        throw new ApiError(409, 'LICENSE_BLOCKED', 'This license is suspended. Please contact support before renewing it.');
      }
      if (!owned.expires_at && owned.duration_days === 0) throw new ApiError(409, 'LICENSE_LIFETIME', 'This license is already valid for life.');
    }
    res.status(201).json(await startPayment(knex, { client: req.client, plan, price, provider, renewLicenseId: body.renewLicenseId, req, tracking: body.tracking, refCode: body.refCode, country: body.country }));
  });

  /** Confirmation posted by the portal after the provider's checkout completes. */
  r.post('/payments/:id/confirm', auth, async (req, res) => {
    const payment = await knex('payments').where({ id: Number(req.params.id), client_id: req.client.id }).first();
    if (!payment) throw notFound('Payment');
    const result = await confirmPayment(knex, payment, req.body || {}, req);
    return res.status(result.license ? 200 : 202).json(result);
  });

  // ------------------------------------------------------------ help & support
  /**
   * A question or problem from the website (Help & Support, Contact Us) or the client panel. Visitors give
   * their name and email; signed-in customers' requests are linked to their account (client panel).
   */
  r.post('/support', limits.support, optionalClient(knex), async (req, res) => {
    const body = parse(
      z.object({
        name: z.string().trim().min(2, 'please enter your name').max(120),
        email: z.string().trim().toLowerCase().email('please enter a valid email').max(190),
        phone: z.string().trim().max(30).optional().default(''),
        topic: z.enum(Object.keys(SUPPORT_TOPICS)).default('other'),
        subject: z.string().trim().min(3, 'please add a short subject').max(160),
        message: supportText,
        source: z.enum(['website', 'contact', 'panel', 'delete']).default('website'),
        // Hidden field that people never fill in; spam robots do.
        website: z.string().max(500).optional().default(''),
      }),
      req.body,
    );
    if (body.website) return res.status(201).json({ request: { id: 0, status: 'open' } });
    const client = req.signedInClient || null;
    const request = await createRequest(knex, {
      client,
      ...body,
      // A signed-in customer writes as themselves.
      email: client ? client.email : body.email,
      source: body.source === 'panel' && !client ? 'website' : body.source,
    });
    await audit(knex, { actorType: client ? 'client' : 'system', actorId: client?.id ?? null, action: 'support.create', entity: 'support', entityId: request.id, ip: clientIp(req) });
    res.status(201).json({ request: publicRequest(request), emailEnabled: mailEnabled(), supportEmail: config.supportEmail });
  });

  r.get('/support', auth, async (req, res) => {
    const rows = await knex('support_requests').where({ client_id: req.client.id }).orderBy('last_message_at', 'desc').limit(200);
    res.json({ requests: rows.map((row) => publicRequest(row)), topics: SUPPORT_TOPICS });
  });

  const ownRequest = async (req) => {
    const request = await knex('support_requests').where({ id: Number(req.params.id), client_id: req.client.id }).first();
    if (!request) throw notFound('Request');
    return request;
  };

  r.get('/support/:id', auth, async (req, res) => {
    const request = await ownRequest(req);
    res.json({ request: publicRequest(request, await requestMessages(knex, request.id)) });
  });

  r.post('/support/:id/messages', auth, limits.support, async (req, res) => {
    const body = parse(z.object({ message: supportText }), req.body);
    const request = await addMessage(knex, await ownRequest(req), { author: 'customer', body: body.message });
    res.status(201).json({ request: publicRequest(request, await requestMessages(knex, request.id)) });
  });

  /** The customer's problem is solved. */
  r.post('/support/:id/close', auth, async (req, res) => {
    const request = await setStatus(knex, await ownRequest(req), 'closed');
    res.json({ request: publicRequest(request, await requestMessages(knex, request.id)) });
  });

  return r;
}

/** First online payment method (Razorpay when configured). */
const defaultProvider = () => listProviders().find((p) => p.name !== 'manual')?.name || 'manual';

/** The product being bought: the one asked for, else the first product on the website. */
async function saleProduct(knex, planId) {
  const q = knex('plans').where({ is_active: true });
  const plan = planId ? await q.where({ id: planId }).first() : await q.where({ is_public: true }).orderBy('sort_order').first();
  if (!plan) throw notFound('Product');
  return plan;
}

/**
 * Create a payment for one price option and the provider's order. The amount and duration come from the
 * server's price list — never from the browser.
 */
async function startPayment(knex, { client, plan, price, provider, renewLicenseId = null, req, tracking = {}, refCode = '', country = '' }) {
  // The amount in the customer's country's currency (or INR), looked up on the server; inr_paise keeps the INR value.
  const allPrices = (await pricesByPlan(knex, [plan])).get(plan.id);
  const charge = await chargeFor(knex, plan, price, allPrices, detectCountry(req, country));
  // Kept with the payment for the Meta Conversions API (sent when it is paid, see services/meta.js).
  const track = Object.fromEntries(
    Object.entries({ ...tracking, ip: clientIp(req), ua: String(req.get('user-agent') || '').slice(0, 400) }).filter(([, v]) => v),
  );
  const ts = nowIso();
  const payment = await insertOne(knex, 'payments', {
    client_id: client.id,
    plan_id: plan.id,
    price_id: price.id,
    duration_days: price.duration_days,
    renew_license_id: renewLicenseId ?? null,
    provider: provider.name,
    amount_paise: charge.amountMinor,
    currency: charge.currency,
    inr_paise: charge.inrPaise,
    status: 'created',
    ...(await paymentPartner(knex, client, refCode)),
    meta: JSON.stringify(Object.keys(track).length ? { track } : {}),
    terms_accepted_at: ts,
    created_at: ts,
    updated_at: ts,
  });
  const order = await provider.createOrder({ payment, plan: { ...plan, durationText: durationLabel(price.duration_days) }, client });
  const updated = await updateOne(knex, 'payments', { id: payment.id }, { provider_order_id: order.providerOrderId, status: 'pending', updated_at: nowIso() });
  await audit(knex, { actorType: 'client', actorId: client.id, action: 'payment.create', entity: 'payment', entityId: payment.id, details: { plan: plan.code, days: price.duration_days, provider: provider.name, currency: charge.currency, country: charge.country }, ip: clientIp(req) });
  return { payment: publicPayment({ ...updated, plan_name: plan.name }), checkout: order.checkout };
}

/** Check a confirmation from the browser with the provider; when paid, issue the license. */
async function confirmPayment(knex, payment, body, req) {
  if (payment.status === 'paid') {
    const license = await knex.transaction((trx) => fulfillPayment(trx, payment));
    return { payment: publicPayment({ ...payment, license_id: license.id }), license: publicLicense(license) };
  }
  const provider = getProvider(payment.provider);
  const result = await provider.verifyConfirmation({ payment, body });
  if (!result.paid) {
    const status = result.meta?.outcome === 'failed' ? 'failed' : payment.status;
    const p = await updateOne(knex, 'payments', { id: payment.id }, { status, updated_at: nowIso() });
    return { payment: publicPayment(p), license: null };
  }
  const { paid, license } = await markPaid(knex, payment, result.providerPaymentId, result.meta);
  await audit(knex, { actorType: 'client', actorId: payment.client_id, action: 'payment.paid', entity: 'payment', entityId: payment.id, ip: clientIp(req) });
  return { payment: publicPayment(paid), license: publicLicense(license) };
}

/**
 * Mark a payment paid and issue/extend its license (idempotent: the webhook, the customer's
 * confirmation and an admin may all report the same payment). The receipt email is sent once.
 */
export async function markPaid(knex, payment, providerPaymentId, meta = {}) {
  const result = await knex.transaction(async (trx) => {
    // Lock the payment row: the provider's webhook and the customer's confirmation often arrive together,
    // and only one of them may issue the license. (SQLite runs one write transaction at a time anyway.)
    const query = trx('payments').where({ id: payment.id });
    const fresh = await (isMysql(trx) ? query.forUpdate() : query).first();
    let paid = fresh;
    const newlyPaid = fresh.status !== 'paid';
    if (newlyPaid) {
      paid = await updateOne(trx, 'payments', { id: payment.id }, {
          status: 'paid',
          provider_payment_id: providerPaymentId || fresh.provider_payment_id,
          paid_at: nowIso(),
          meta: JSON.stringify({ ...parseJson(fresh.meta, {}), ...meta }),
          updated_at: nowIso(),
        });
    }
    const license = await fulfillPayment(trx, paid);
    // A purchase through a partner credits the customer to the partner (first purchase only) and creates the
    // partner's commission — once per payment, whoever reports it first.
    if (paid.partner_id) {
      if (newlyPaid) {
        const buyer = await trx('clients').where({ id: paid.client_id }).first();
        await recordPartner(trx, buyer, paid.partner_code, { exceptPaymentId: paid.id });
      }
      await createCommission(trx, paid);
    }
    return { paid: { ...paid, license_id: license.id }, license, newlyPaid };
  });
  if (result.newlyPaid) sendPaymentReceipt(knex, result.paid, result.license).catch((e) => console.error('Receipt email failed:', e.message));
  if (result.newlyPaid) sendPurchase(knex, result.paid); // Meta Conversions API; never throws
  return result;
}
