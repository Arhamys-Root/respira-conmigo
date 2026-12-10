import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";

const output = new URL("../dist/", import.meta.url);
assert.ok(existsSync(output), "Ejecuta npm run build antes de comprobar el sitio.");
const read = (file) => readFileSync(new URL(file, output), "utf8");
const files = readdirSync(output, { recursive: true }).map((file) =>
  file.replaceAll("\\", "/"),
);
const paths = new Set(files.map((file) => "/" + file));
const pages = new Map(
  files.filter((file) => file.endsWith(".html")).map((file) => [
    "/" + file.replace(/index\.html$/, ""),
    read(file),
  ]),
);

const sitemap = [...read("sitemap.xml").matchAll(/<loc>(.*?)<\/loc>/g)].map(
  ([, url]) => new URL(url),
);
assert.ok(sitemap.length > 0, "Sitemap vacío.");
const origin = sitemap[0].origin;
const base = (process.env.PAGES_BASE_PATH ?? "").replace(/\/$/, "");
const demo = process.env.GITHUB_PAGES_DEMO === "1";
const canonicalPaths = new Set(sitemap.map((url) => url.pathname));
assert.equal(canonicalPaths.size, sitemap.length, "Sitemap con URLs repetidas.");
assert.equal(canonicalPaths.size, pages.size - 1, "Cobertura incorrecta del sitemap.");

for (const url of sitemap) {
  assert.equal(url.origin, origin);
  assert.ok(pages.get(url.pathname)?.includes(`rel="canonical" href="${url.href}"`), url.href);
}
assert.ok(pages.get("/404.html")?.includes('name="robots" content="noindex"'));

let references = 0;
for (const [pathname, html] of pages) {
  if (pathname !== "/404.html") assert.ok(canonicalPaths.has(pathname), pathname);
  if (demo) assert.ok(html.includes('name="robots" content="noindex"'), pathname);
  for (const [, href] of html.matchAll(/\b(?:href|src|action)="(\/[^"]*|#[^"]+)"/g)) {
    const url = new URL(href.replaceAll("&amp;", "&"), origin + base + pathname);
    if (url.origin !== origin) continue;
    assert.ok(url.pathname.startsWith(base + "/"), pathname + " → " + href);
    const target = decodeURIComponent(url.pathname.slice(base.length));
    assert.ok(pages.has(target) || paths.has(target), pathname + " → " + href);
    if (url.hash) {
      const id = decodeURIComponent(url.hash.slice(1));
      assert.ok(pages.get(target)?.includes(`id="${id}"`), pathname + " → " + href);
    }
    references++;
  }
}

const redirects = read("_redirects").split(/\r?\n/).filter((line) => line.trim());
const sources = new Set();
for (const line of redirects) {
  const [from, to, status] = line.trim().split(/\s+/);
  assert.equal(status, "301", line);
  assert.ok(pages.has(to) && !pages.has(from) && !sources.has(from), line);
  sources.add(from);
}

const contact = pages.get("/contacto/");
assert.ok(contact?.includes('name="mensaje"'), "Falta el formulario de contacto.");
if (demo) {
  assert.ok(contact.includes('data-clinic-email=') && contact.includes('data-medicaer-email='));
  assert.ok(contact.includes("Abrir borrador de correo"));
  assert.ok(!contact.includes('data-netlify="true"'));
} else {
  for (const formName of ["contacto-clinica", "contacto-medicaer"]) {
    assert.ok(contact?.includes(`<form name="${formName}" method="POST" data-netlify="true"`), formName);
  }
}
console.log(`${pages.size} páginas, ${references} referencias locales y ${redirects.length} redirecciones comprobadas.`);
