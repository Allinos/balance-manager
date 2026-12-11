/**
 * Articles (src/content/articles/<slug>.md): a tiny front-matter parser and the article's metadata.
 * Plain JavaScript without imports, so the Vite plugin (vite.config.js, the light article list for the footer and
 * the home page) and the article pages (src/articles.js) read the files in exactly the same way.
 *
 *   ---
 *   title: How to Create a Quotation: Step-by-Step Guide
 *   description: 150–160 characters for search results.
 *   date: 2026-11-20
 *   updated: 2026-12-10        (optional, defaults to date)
 *   category: Quotations
 *   tags: quotation, estimate   (or [quotation, estimate])
 *   readingTime: 7              (optional, minutes; worked out from the text when missing)
 *   featured: true              (optional: listed first in the footer)
 *   draft: true                 (optional: not published)
 *   ---
 *   Markdown body …
 */

/** { data: { key: 'value' }, body } — one `key: value` per line; the value may itself contain colons. */
export function parseFrontMatter(raw) {
  const text = String(raw ?? '')
    .replace(/^﻿/, '')
    .replace(/\r\n?/g, '\n');
  const m = text.match(/^---[ \t]*\n([\s\S]*?)\n---[ \t]*(?:\n|$)/);
  if (!m) return { data: {}, body: text };
  const data = {};
  for (const line of m[1].split('\n')) {
    if (!line.trim() || /^\s|^#/.test(line)) continue;
    const i = line.indexOf(':');
    if (i < 1) continue;
    const key = line.slice(0, i).trim();
    let value = line.slice(i + 1).trim();
    if (value.length > 1 && ((value[0] === '"' && value.endsWith('"')) || (value[0] === "'" && value.endsWith("'")))) value = value.slice(1, -1);
    data[key] = value;
  }
  return { data, body: text.slice(m[0].length) };
}

/** "GST & Tax" → "gst-tax", "What is an E-Way Bill?" → "what-is-an-e-way-bill". */
export const slugify = (s) =>
  String(s ?? '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/<[^>]*>/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

const isoDay = (v) => (/^\d{4}-\d{2}-\d{2}$/.test(String(v || '').trim()) && !Number.isNaN(Date.parse(v)) ? String(v).trim() : '');
const list = (v) =>
  String(v || '')
    .replace(/^\[|\]$/g, '')
    .split(',')
    .map((t) => t.trim().replace(/^["']|["']$/g, ''))
    .filter(Boolean);

/** The categories articles use, in the order the filter shows them. */
export const CATEGORIES = ['Guides', 'Invoicing', 'Quotations', 'GST & Tax', 'Business Letters', 'HR Documents', 'Tools & Comparisons', 'Small Business'];

/** Metadata of one article (everything except the body). */
export function articleMeta(slug, data, body = '') {
  const words = body.split(/\s+/).filter(Boolean).length;
  const date = isoDay(data.date);
  return {
    slug,
    title: String(data.title || slug).trim(),
    description: String(data.description || '').trim(),
    date,
    updated: isoDay(data.updated) || date,
    category: String(data.category || 'Guides').trim(),
    tags: list(data.tags),
    readingTime: Math.max(1, Math.round(Number(data.readingTime) || words / 200)),
    featured: /^(true|yes|1)$/i.test(String(data.featured || '')),
    draft: /^(true|yes|1)$/i.test(String(data.draft || '')),
  };
}

/** Newest first (by the last update, then the publication date), then by title — the order of the dates the cards show. */
export const sortArticles = (articles) =>
  [...articles].sort((a, b) => b.updated.localeCompare(a.updated) || b.date.localeCompare(a.date) || a.title.localeCompare(b.title));

/** File name → slug: "how-to-create-a-quotation.md" → "how-to-create-a-quotation" (null for files that are not articles). */
export const fileSlug = (file) => {
  const m = String(file).match(/([^/\\]+)\.md$/);
  return m && /^[a-z0-9_][a-z0-9_-]*$/i.test(m[1]) ? m[1].toLowerCase() : null;
};
