import { createHash } from 'node:crypto';
import { execFile } from 'node:child_process';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { promisify } from 'node:util';
import Papa from 'papaparse';
import sharp from 'sharp';
const run = promisify(execFile);
const filename = process.argv[2] ?? 'src/data/woocommerce-products.csv';
const { data } = Papa.parse(await readFile(filename, 'utf8'), { header: true, skipEmptyLines: 'greedy' });
const urls = [...new Set(data.filter(row => row.Publicado === '1' && row['Visibilidad en el catálogo'] === 'visible')
  .flatMap(row => (row['Imágenes'] ?? '').split(/,\s*/))
  .filter(url => /^https:\/\/(?:www\.)?(?:medicaercanarias|respiraconmigo)\.com\/wp-content\/uploads\//i.test(url)))];
const directory = 'public/catalogo-imagenes';
await mkdir(directory, { recursive: true });
const manifestPath = 'src/data/catalog-images.json';
const previous = JSON.parse(await readFile(manifestPath, 'utf8'));
const downloaded = {};
const failed = [];
async function worker() {
  for (let url = urls.pop(); url; url = urls.pop()) {
    const extension = extname(new URL(url).pathname).toLowerCase();
    if (!['.jpg', '.jpeg', '.webp', '.png', '.avif', '.gif'].includes(extension)) continue;
    const key = createHash('sha256').update(url).digest('hex').slice(0, 20);
    const filename = key + '.webp';
    const target = join(directory, filename);
    const raw = join(directory, key + '.download');
    const cached = previous[url];
    try {
      if (cached === '/catalogo-imagenes/' + filename) {
        await sharp(target).metadata();
      } else {
        const input = cached === '/catalogo-imagenes/' + key + extension ? join(directory, key + extension) : raw;
        if (input === raw) await run('curl', ['-fsS', '--max-time', '15', '--max-filesize', '5000000', url, '-o', raw]);
        await sharp(input).autoOrient().resize({ width: 900, height: 900, fit: 'inside', withoutEnlargement: true }).webp({ quality: 81 }).toFile(target);
        await rm(input, { force: true });
      }
      downloaded[url] = '/catalogo-imagenes/' + filename;
    } catch {
      failed.push(url);
    } finally {
      await rm(raw, { force: true });
    }
  }
}
await Promise.all(Array.from({ length: 8 }, worker));
const manifest = Object.fromEntries(Object.entries(downloaded).sort(([first], [second]) => first.localeCompare(second)));
await writeFile(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
console.log(`${Object.keys(manifest).length} imágenes descargadas · ${failed.length} pendientes`);
