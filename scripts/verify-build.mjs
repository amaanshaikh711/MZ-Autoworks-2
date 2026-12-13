import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const publicDir = path.join(rootDir, 'public');

const requiredFiles = [
  'index.html',
  'services.html',
  'our-work.html',
  'about.html',
  'get-a-quote.html',
  'contact.html',
  'service-denting-painting.html',
  'service-full-body-painting.html',
  'service-accident-repair.html',
  'service-scratch-removal.html',
  'service-mechanical-repairs.html',
  'service-maintenance.html',
  '404.html',
  'robots.txt',
  'sitemap.xml',
  'llms.txt',
  'css/styles.css',
  'js/script.js',
];

const errors = [];

for (const rel of requiredFiles) {
  const full = path.join(publicDir, rel);
  if (!fs.existsSync(full) || fs.statSync(full).size === 0) {
    errors.push(`Missing or empty required build file: public/${rel}`);
  }
}

const verificationHtmlRegex = /^google[a-f0-9]+\.html$/i;
const htmlFiles = fs
  .readdirSync(publicDir)
  .filter((f) => f.endsWith('.html') && !verificationHtmlRegex.test(f));
const attrRegex = /(?:src|href|srcset|data-lightbox-src)="([^"]+)"/g;

for (const file of htmlFiles) {
  const html = fs.readFileSync(path.join(publicDir, file), 'utf8');
  if (!html.includes('href="/css/styles.css"')) {
    errors.push(`${file} must reference root-absolute /css/styles.css`);
  }
  if (!html.includes('src="/js/script.js"')) {
    errors.push(`${file} must reference root-absolute /js/script.js`);
  }
  let match;
  while ((match = attrRegex.exec(html)) !== null) {
    const raw = match[1];
    if (/^(https?:|mailto:|tel:|#|data:)/i.test(raw)) continue;
    const clean = raw.split('?')[0].split('#')[0];
    if (!clean) continue;
    const decoded = decodeURIComponent(clean.replace(/^\//, ''));
    const target = path.join(publicDir, decoded);
    if (!fs.existsSync(target)) {
      errors.push(`${file}: broken local asset/route reference "${raw}"`);
    }
  }
}

const css = fs.readFileSync(path.join(publicDir, 'css/styles.css'), 'utf8');
const cssUrlRegex = /url\(['"]?([^'")]+)['"]?\)/g;
let cssMatch;
while ((cssMatch = cssUrlRegex.exec(css)) !== null) {
  const raw = cssMatch[1];
  if (/^(https?:|data:)/i.test(raw)) continue;
  const decoded = decodeURIComponent(raw.replace(/^\//, ''));
  if (!fs.existsSync(path.join(publicDir, decoded))) {
    errors.push(`css/styles.css: missing background asset "${raw}"`);
  }
}

if (errors.length > 0) {
  console.error('Build verification failed:');
  for (const err of errors) console.error(` - ${err}`);
  process.exit(1);
}

console.log(`Static build verified: ${htmlFiles.length} HTML pages, CSS, JS, and all local assets valid in public/.`);
