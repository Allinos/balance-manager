import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { articleMeta, fileSlug, parseFrontMatter, sortArticles } from './src/content/frontmatter.js';

const root = path.dirname(fileURLToPath(import.meta.url));
const articlesDir = path.join(root, 'src', 'content', 'articles');

/**
 * `import ARTICLE_INDEX from 'virtual:article-index'`: the list of articles (title, description, date, category …)
 * without their text, for the footer and the home page — so the website's main file stays small. The article pages
 * themselves (src/articles.js) load the full Markdown and are a separate file that loads only when one is opened.
 */
function articleIndex() {
  const id = 'virtual:article-index';
  const resolved = `\0${id}`;
  return {
    name: 'docgen-article-index',
    resolveId: (source) => (source === id ? resolved : null),
    load(source) {
      if (source !== resolved) return null;
      const articles = [];
      if (fs.existsSync(articlesDir)) {
        this.addWatchFile(articlesDir);
        for (const file of fs.readdirSync(articlesDir).sort()) {
          const slug = fileSlug(file);
          if (!slug) continue;
          const full = path.join(articlesDir, file);
          this.addWatchFile(full);
          const { data, body } = parseFrontMatter(fs.readFileSync(full, 'utf8'));
          const meta = articleMeta(slug, data, body);
          if (!meta.draft) articles.push(meta);
        }
      }
      return `export default ${JSON.stringify(sortArticles(articles))};`;
    },
    configureServer(server) {
      // npm run dev: a new or changed article shows in the footer without restarting.
      server.watcher.add(articlesDir);
      const refresh = (file) => {
        if (!file.startsWith(articlesDir)) return;
        const mod = server.moduleGraph.getModuleById(resolved);
        if (mod) server.moduleGraph.invalidateModule(mod);
      };
      server.watcher.on('add', refresh).on('change', refresh).on('unlink', refresh);
    },
  };
}

// The frontend is served by the backend on the backend's port (run from server/):
//   npm start    → builds frontend/dist when needed, then serves it
//   npm run dev  → Vite runs inside the server (live reload), same port
export default defineConfig({
  root,
  plugins: [react(), articleIndex()],
  build: { chunkSizeWarningLimit: 800 },
  // The server renderer (dist-ssr) needs no copy of public/.
  ...(process.argv.includes('--ssr') ? { publicDir: false } : {}),
});
