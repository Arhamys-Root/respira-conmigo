// @ts-check
import { defineConfig } from 'vite';
import { existsSync, readFileSync } from 'node:fs';

const redirectsPath = new URL('./dist/_redirects', import.meta.url);
const missingPage = new URL('./dist/404.html', import.meta.url);
const outputDirectory = new URL('./dist/', import.meta.url);

export default defineConfig({
  appType: 'mpa',
  plugins: [{
    name: 'static-host-preview',
    configurePreviewServer(server) {
      const redirects = new Map(
        readFileSync(redirectsPath, 'utf8').trim().split(/\r?\n/)
          .map(line => line.trim().split(/\s+/))
          .filter(([from, to, status]) => from.startsWith('/') && to?.startsWith('/') && status === '301')
          .map(([from, to]) => [from.replace(/\/$/, ''), to]),
      );
      const notFound = readFileSync(missingPage);
      const directoryPages = new Set(
        [...readFileSync(new URL('sitemap.xml', outputDirectory), 'utf8').matchAll(/<loc>(.*?)<\/loc>/g)]
          .map(([, location]) => new URL(location).pathname),
      );
      server.middlewares.use((request, response, next) => {
        const url = new URL(request.url ?? '/', 'http://localhost');
        const canonicalPath = url.pathname + '/';
        const target = redirects.get(url.pathname.replace(/\/$/, '')) ??
          (directoryPages.has(canonicalPath) ? canonicalPath : undefined);
        if (!target) return next();
        response.writeHead(301, { Location: target + url.search });
        response.end();
      });
      return () => {
        server.middlewares.use((request, response, next) => {
          // Vite has resolved directory routes to index.html by this point.
          const pathname = new URL(request.url ?? '/', 'http://localhost').pathname;
          if (pathname.endsWith('.html') && existsSync(new URL('.' + pathname, outputDirectory))) return next();
          response.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
          response.end(request.method === 'HEAD' ? undefined : notFound);
        });
      };
    },
  }],
});
