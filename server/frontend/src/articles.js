/**
 * Articles: every Markdown file in src/content/articles/ (front matter: src/content/frontmatter.js), rendered with
 * `marked`. Used by the article pages (pages/portal/Articles.jsx) — on the server (entry-server.jsx) and in the
 * browser, where this module is a separate file that loads only when an article page is opened. The footer and the
 * home page use the light list from `virtual:article-index` (vite.config.js) instead.
 *
 * The Markdown comes from our own files in the repository (never from visitors), so its HTML is used as is.
 */

import { Marked, Renderer } from 'marked';
import { articleMeta, CATEGORIES, fileSlug, parseFrontMatter, slugify, sortArticles } from './content/frontmatter.js';

const files = import.meta.glob('./content/articles/*.md', { query: '?raw', import: 'default', eager: true });

/** All published articles, newest first: [{ slug, title, description, date, updated, category, tags, readingTime, featured, body }]. */
export const ARTICLES = sortArticles(
  Object.entries(files)
    .map(([file, raw]) => {
      const slug = fileSlug(file);
      if (!slug) return null;
      const { data, body } = parseFrontMatter(raw);
      return { ...articleMeta(slug, data, body), body };
    })
    .filter((a) => a && !a.draft),
);

export const getArticle = (slug) => ARTICLES.find((a) => a.slug === String(slug || '').toLowerCase()) || null;

/** Categories that have articles, in the usual order (any other category the files use comes last). */
export function articleCategories(articles = ARTICLES) {
  const used = [...new Set(articles.map((a) => a.category))];
  return [...CATEGORIES.filter((c) => used.includes(c)), ...used.filter((c) => !CATEGORIES.includes(c)).sort()].map((name) => ({
    name,
    slug: slugify(name),
    count: articles.filter((a) => a.category === name).length,
  }));
}
export const categoryBySlug = (slug) => articleCategories().find((c) => c.slug === slug) || null;
export const categoryPath = (name) => `/articles/category/${slugify(name)}`;

/** Up to `n` other articles: same category first, then shared tags, then the newest. */
export function relatedArticles(article, n = 4) {
  const tags = new Set(article.tags.map((t) => t.toLowerCase()));
  return ARTICLES.filter((a) => a.slug !== article.slug)
    .map((a, i) => ({ a, i, score: (a.category === article.category ? 3 : 0) + a.tags.filter((t) => tags.has(t.toLowerCase())).length }))
    .sort((x, y) => y.score - x.score || x.i - y.i)
    .slice(0, n)
    .map((x) => x.a);
}

/** The articles before and after this one in date order: { newer, older }. */
export function neighbours(article) {
  const i = ARTICLES.findIndex((a) => a.slug === article.slug);
  return { newer: i > 0 ? ARTICLES[i - 1] : null, older: i >= 0 && i < ARTICLES.length - 1 ? ARTICLES[i + 1] : null };
}

/** Search by words in the title, description, category and tags. */
export function searchArticles(query, articles = ARTICLES) {
  const words = String(query || '')
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean);
  if (!words.length) return articles;
  return articles.filter((a) => {
    const text = `${a.title} ${a.description} ${a.category} ${a.tags.join(' ')}`.toLowerCase();
    return words.every((w) => text.includes(w));
  });
}

const decode = (s) => s.replace(/&(amp|lt|gt|quot|#39|nbsp);/g, (_, e) => ({ amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'", nbsp: ' ' })[e]);
/** HTML → plain text (for the FAQ structured data). */
export const plainText = (html) => decode(String(html).replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
/** Markdown inline text → plain text ("**GST** [rates](/x)" → "GST rates"). */
const inlineText = (md) => plainText(String(md).replace(/!\[[^\]]*\]\([^)]*\)/g, '').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[*_`~]/g, ''));

const escAttr = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

const FAQ_HEADING = /^(frequently asked questions|faqs?)\b/i;
const rendered = new Map();

/**
 * The article as HTML plus its table of contents (## headings) and the questions of its
 * "## Frequently asked questions" section ([{ question, answer }], for the FAQPage structured data).
 */
export function renderArticle(article) {
  if (rendered.has(article.slug)) return rendered.get(article.slug);
  const used = new Map();
  const idFor = (text) => {
    const base = slugify(text) || 'section';
    const n = used.get(base) || 0;
    used.set(base, n + 1);
    return n ? `${base}-${n + 1}` : base;
  };
  const toc = [];
  const renderer = new Renderer();
  renderer.heading = function heading({ tokens, depth, text }) {
    const label = inlineText(text);
    const id = idFor(label);
    if (depth === 2) toc.push({ id, text: label });
    // The page title is the only <h1>: a "# " heading in the file becomes an <h2>.
    const level = Math.max(2, depth);
    return `<h${level} id="${id}">${this.parser.parseInline(tokens)}</h${level}>\n`;
  };
  renderer.table = function table(token) {
    return `<div class="table-scroll">${Renderer.prototype.table.call(this, token)}</div>\n`;
  };
  renderer.link = function link({ href, title, tokens }) {
    const text = this.parser.parseInline(tokens);
    const external = /^https?:\/\//i.test(href || '');
    return `<a href="${escAttr(href || '')}"${title ? ` title="${escAttr(title)}"` : ''}${external ? ' target="_blank" rel="noopener noreferrer"' : ''}>${text}</a>`;
  };
  renderer.image = function image({ href, title, text }) {
    return `<img src="${escAttr(href || '')}" alt="${escAttr(text || '')}"${title ? ` title="${escAttr(title)}"` : ''} loading="lazy" decoding="async" />`;
  };
  const marked = new Marked({ gfm: true, renderer });

  const tokens = marked.lexer(article.body);
  const html = marked.parser(tokens);

  // FAQ: the ### questions under "## Frequently asked questions" and the text below each one.
  const faq = [];
  const start = tokens.findIndex((t) => t.type === 'heading' && t.depth === 2 && FAQ_HEADING.test(inlineText(t.text)));
  if (start >= 0) {
    let current = null;
    const flush = () => {
      if (!current) return;
      const part = Object.assign(current.tokens, { links: tokens.links });
      const answer = plainText(new Marked({ gfm: true }).parser(part));
      if (answer) faq.push({ question: current.question, answer });
      current = null;
    };
    for (const t of tokens.slice(start + 1)) {
      if (t.type === 'heading' && t.depth <= 2) break;
      if (t.type === 'heading' && t.depth === 3) {
        flush();
        current = { question: inlineText(t.text), tokens: [] };
      } else if (current && t.type !== 'space') current.tokens.push(t);
    }
    flush();
  }
  const out = { html, toc, faq };
  rendered.set(article.slug, out);
  return out;
}
