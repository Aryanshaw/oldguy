// The icons shipped with the codewalk template, as inline SVG. They live in one folder per source
// (templates/codewalk/icons/<folder>/<name>.svg, see SOURCES.md there) and are named "<folder>/<name>":
//   icon('aws/s3', 48)  ->  '<svg width="48" height="48" viewBox=…>…</svg>'
// Folders: brand (logos: brand/redis, brand/postgresql …), aws, gcp, azure (each cloud's own architecture icons),
// generic (generic/server, generic/database …, for anything with no logo). brand and generic icons are drawn in
// currentColor, so the scene colours them from the brand palette; the cloud icons keep their vendor's colours.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'icons');
const NAME = /^[a-z0-9]+\/[a-z0-9-]+$/;

function iconNames() {
  return fs.readdirSync(DIR, { withFileTypes: true }).filter((d) => d.isDirectory())
    .flatMap((d) => fs.readdirSync(path.join(DIR, d.name)).filter((f) => f.endsWith('.svg')).map((f) => `${d.name}/${f.slice(0, -4)}`))
    .sort();
}

// How many single-letter edits turn one word into the other (a typo is one or two).
function edits(a, b) {
  let row = [...Array(b.length + 1).keys()];
  for (let i = 1; i <= a.length; i += 1) {
    const next = [i];
    for (let j = 1; j <= b.length; j += 1) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    row = next;
  }
  return row[b.length];
}

// The names that look most like a wrong one: the same service in any folder, a typo of one, or one that starts the same way.
function closest(name) {
  const flat = (x) => String(x).toLowerCase().replace(/^[a-z0-9]+\//, '').replace(/[^a-z0-9]/g, '');
  const n = flat(name);
  const hits = n ? iconNames().filter((x) => flat(x).includes(n) || n.includes(flat(x)) || flat(x).slice(0, 4) === n.slice(0, 4) || edits(flat(x), n) <= 2) : [];
  return hits.length ? hits.slice(0, 6) : ['generic/server', 'generic/database', 'generic/queue', 'generic/cache', 'generic/browser'];
}

function icon(name, size) {
  const file = NAME.test(String(name)) ? path.join(DIR, `${name}.svg`) : null;
  if (!file || !fs.existsSync(file)) {
    throw new Error(`codewalk: no icon "${name}"; try ${closest(name).join(', ')} (names are <folder>/<name>; all icons: templates/codewalk/icons)`);
  }
  return fs.readFileSync(file, 'utf8').trim().replace(/^<svg\b/, `<svg width="${size}" height="${size}" aria-hidden="true"`);
}

export { icon, iconNames };
