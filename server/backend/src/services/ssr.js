/**
 * The website's public pages as full HTML (frontend/src/entry-server.jsx, built to frontend/dist-ssr by
 * scripts/build-portal.js). Every page then carries its whole text — features, prices, FAQ, policies, contact
 * details — so visitors see it at once and search engines, link previews and AI assistants that do not run
 * JavaScript can read it. Without that build (or if a page fails to render) the older first-screen shells are used.
 */

import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

let loaded = null;

/** The renderer module, or null when frontend/dist-ssr is missing. Loaded once. */
export function loadRenderer(portalDist) {
  if (loaded) return loaded;
  const file = path.join(path.dirname(portalDist), 'dist-ssr', 'entry-server.js');
  loaded = fs.existsSync(file) ? import(pathToFileURL(file).href).catch(() => null) : Promise.resolve(null);
  return loaded;
}

const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/** Size of the default link-preview picture (frontend/public/og-image.png). */
export const OG_IMAGE = { path: '/og-image.png', width: 1200, height: 630, alt: 'DocGen — GST invoices, quotations and business documents software' };

/**
 * Put the page's own head into index.html: <title>, description, canonical address, robots, Open Graph and Twitter
 * card tags (with the default share picture) and the page's structured data (JSON-LD).
 * @param {object} head  { title, description, canonical, noindex, origin, og: { type, publishedTime, modifiedTime, section, tags }, jsonLd }
 */
export function withHead(html, { title, description, canonical, noindex, origin, og = {}, jsonLd }) {
  let out = html;
  if (title) out = out.replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(title)}</title>`);
  if (description) out = out.replace(/<meta name="description" content="[^"]*"\s*\/?>/, `<meta name="description" content="${esc(description)}" />`);
  const image = origin ? `${origin}${OG_IMAGE.path}` : '';
  const meta = (attr, key, value) => value && `<meta ${attr}="${key}" content="${esc(value)}" />`;
  const extra = [
    canonical && !noindex && `<link rel="canonical" href="${esc(canonical)}" />`,
    noindex ? '<meta name="robots" content="noindex, nofollow" />' : '<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1" />',
    meta('property', 'og:site_name', 'DocGen'),
    meta('property', 'og:locale', 'en_IN'),
    meta('property', 'og:type', og.type || 'website'),
    meta('property', 'og:title', title),
    meta('property', 'og:description', description),
    canonical && meta('property', 'og:url', canonical),
    meta('property', 'og:image', image),
    image && meta('property', 'og:image:width', String(OG_IMAGE.width)),
    image && meta('property', 'og:image:height', String(OG_IMAGE.height)),
    image && meta('property', 'og:image:alt', OG_IMAGE.alt),
    meta('property', 'article:published_time', og.publishedTime),
    meta('property', 'article:modified_time', og.modifiedTime),
    meta('property', 'article:section', og.section),
    ...(og.tags || []).slice(0, 6).map((t) => meta('property', 'article:tag', t)),
    meta('name', 'twitter:card', 'summary_large_image'),
    meta('name', 'twitter:title', title),
    meta('name', 'twitter:description', description),
    meta('name', 'twitter:image', image),
    // A data block, not a script: allowed by the Content-Security-Policy. "<" is escaped so it cannot end the element.
    jsonLd && `<script type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, '\\u003c')}</script>`,
  ].filter(Boolean);
  return out.replace('</head>', `    ${extra.join('\n    ')}\n  </head>`);
}

/** robots.txt: everything public may be read; panels, the API and the mobile app shell are not for search engines. */
export const robotsTxt = (baseUrl) =>
  [
    'User-agent: *',
    'Allow: /',
    'Disallow: /admin',
    'Disallow: /account',
    'Disallow: /partner$',
    'Disallow: /api/',
    'Disallow: /app/',
    'Disallow: /r/',
    'Disallow: /reset-password',
    '',
    `Sitemap: ${baseUrl}/sitemap.xml`,
    '',
  ].join('\n');

/**
 * sitemap.xml of the public pages.
 * @param {(string|{path: string, lastmod?: string})[]} entries  addresses, with the date they last changed where known
 * @param {string} [lastmod]  date for entries without their own
 */
export function sitemapXml(baseUrl, entries, lastmod) {
  const urls = entries
    .map((e) => (typeof e === 'string' ? { path: e } : e))
    .map(({ path: p, lastmod: own }) => {
      const date = own || lastmod;
      return `  <url><loc>${esc(baseUrl + (p === '/' ? '/' : p))}</loc>${date ? `<lastmod>${esc(date)}</lastmod>` : ''}</url>`;
    })
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}

/** The public pages when the renderer is not built (sitemap only). */
export const DEFAULT_PATHS = ['/', '/buy', '/mobile', '/free-download', '/articles', '/partners', '/support', '/contact', '/terms', '/privacy', '/shipping', '/refunds', '/delete-account', '/partner-terms'];
