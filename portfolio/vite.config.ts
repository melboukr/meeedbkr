import { readFileSync } from 'node:fs';
import { relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig, normalizePath, type Plugin } from 'vite';
import { renderExperience, renderHome } from './site/render.mjs';
import { validateContent } from './site/validate.mjs';

const base = '/';
const root = fileURLToPath(new URL('.', import.meta.url));
const contentFile = resolve(root, 'content.json');

function readContent() {
  let content: unknown;
  try {
    content = JSON.parse(readFileSync(contentFile, 'utf8'));
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    throw new Error(`Unable to read content.json. ${reason}`);
  }
  return validateContent(content);
}

function renderLegacyRedirect(content: ReturnType<typeof readContent>, target = '../') {
  const escapeHtml = (text: string) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;').replaceAll('"', '&quot;');
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <link rel="canonical" href="${escapeHtml(new URL(target, content.profile.siteUrl).href)}">
  <meta http-equiv="refresh" content="0; url=${escapeHtml(target)}">
  <title>${escapeHtml(content.profile.name)} · ${escapeHtml(content.journey.title)}</title>
  <script>location.replace(${JSON.stringify(target).replaceAll('<', '\\u003c')} + location.search + location.hash)</script>
</head>
<body><p><a href="${escapeHtml(target)}">${escapeHtml(content.labels.return)}</a></p></body>
</html>
`;
}

function portfolioPages(): Plugin {
  const buildContent = new Map<string, string>();
  return {
    name: 'portfolio-pages',
    enforce: 'pre',
    config(_config, { command }) {
      if (command !== 'build') return;
      const content = readContent();
      buildContent.set('index.html', renderHome(content));
      buildContent.set('portfolio/index.html', renderLegacyRedirect(content));
      buildContent.set('experience/index.html', renderExperience(content));
      for (const role of content.experience.roles) {
        buildContent.set(`experience/${role.id}/index.html`, renderExperience(content, role.id));
      }
      if (process.env.PAGES_REDIRECT_ONLY === 'true') {
        for (const file of buildContent.keys()) {
          const path = file === 'portfolio/index.html' ? '' : file.replace(/index\.html$/, '');
          buildContent.set(file, renderLegacyRedirect(content, new URL(path, content.profile.siteUrl).href));
        }
      }
      return {
        build: {
          rolldownOptions: {
            input: [...buildContent.keys()].map(file => normalizePath(resolve(root, file))),
          },
        },
      };
    },
    resolveId(source) {
      if (!source.endsWith('.html')) return;
      const file = normalizePath(source);
      if (buildContent.has(normalizePath(relative(root, file)))) return file;
    },
    load(id) {
      return buildContent.get(normalizePath(relative(root, id)));
    },
    configureServer(server) {
      server.watcher.add(contentFile);
      server.middlewares.use(async (request, response, next) => {
        if (!request.url || !['GET', 'HEAD'].includes(request.method ?? '')) return next();
        const url = new URL(request.url, 'http://localhost');
        if (!url.pathname.startsWith(base)) return next();

        const path = url.pathname.slice(base.length);
        const experience = /^experience(?:\/([a-z0-9]+(?:-[a-z0-9]+)*))?(?:\/(?:index\.html)?)?$/.exec(path);
        const isHome = path === '' || path === 'index.html';
        const isLegacy = ['portfolio', 'portfolio/', 'portfolio/index.html'].includes(path);
        if (!isHome && !isLegacy && !experience) return next();

        try {
          const content = readContent();
          const roleId = experience?.[1];
          if (roleId && !content.experience.roles.some(role => role.id === roleId)) {
            response.statusCode = 404;
            response.end('Experience role not found');
            return;
          }

          let pagePath = '/';
          if (isLegacy) pagePath = '/portfolio/';
          if (experience) pagePath = roleId ? `/experience/${roleId}/` : '/experience/';
          if (!url.pathname.endsWith('/') && !url.pathname.endsWith('/index.html')) {
            response.statusCode = 302;
            response.setHeader('Location', base + pagePath.slice(1) + url.search);
            response.end();
            return;
          }

          const html = isLegacy ? renderLegacyRedirect(content) :
            isHome ? renderHome(content) : renderExperience(content, roleId);
          const transformed = await server.transformIndexHtml(pagePath + 'index.html', html, request.url);
          response.setHeader('Content-Type', 'text/html; charset=utf-8');
          response.end(request.method === 'HEAD' ? undefined : transformed);
        } catch (error) {
          next(error);
        }
      });
    },
    handleHotUpdate({ file, server }) {
      if (normalizePath(file) !== normalizePath(contentFile)) return;
      server.ws.send({ type: 'full-reload' });
      return [];
    },
  };
}

export default defineConfig({
  base,
  appType: 'mpa',
  plugins: [portfolioPages()],
  build: {
    chunkSizeWarningLimit: 600,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            // Cache the lazy-loaded engine independently from the changing scene.
            { name: 'three', test: /node_modules[\\/]three[\\/]/ },
          ],
        },
      },
    },
  },
});
