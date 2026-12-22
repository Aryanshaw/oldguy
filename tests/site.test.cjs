'use strict';
// The landing page in site/ is served as it is, with no build step: every local file it names must exist,
// and every path must be relative, because GitHub Pages serves it under /oldguy/.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const SITE = path.join(__dirname, '..', 'site');
const TEMPLATES = path.join(__dirname, '..', 'templates');
const read = (file) => fs.readFileSync(path.join(SITE, file), 'utf8');

// Template clips and posters are copied in by tools/site-media.sh when the site is published, so look at the source.
function source(ref) {
  const media = ref.match(/^templates\/(.+)\.(mp4|jpg)$/);
  return media ? path.join(TEMPLATES, media[1], `sample.${media[2]}`) : path.join(SITE, ref);
}

// Every local file the page, its styles, its script and the game ask for.
function referenced() {
  const html = [...read('index.html').matchAll(/(?:src|href)="([^"]+)"/g)].map((m) => m[1]);
  const css = [...`${read('brand.css')}${read('styles.css')}`.matchAll(/url\(([^)"']+)\)/g)].map((m) => m[1]);
  const js = [...`${read('page.js')}${read('game/game.js')}`.matchAll(/['"]((?:game|img|fonts)\/[^'"]+)['"]/g)].map((m) => m[1]);
  return [...new Set([...html, ...css, ...js])].filter((ref) => !/^(https?:|#|data:)/.test(ref));
}

test('every local file the landing page names is in site/', () => {
  const refs = referenced();
  assert.ok(refs.length > 30, `only ${refs.length} references found`);
  assert.deepEqual(refs.filter((ref) => !fs.existsSync(source(ref))), []);
});

test('every template that ships is on the landing page', () => {
  const shipped = fs.readdirSync(TEMPLATES).filter((id) => fs.existsSync(path.join(TEMPLATES, id, 'template.json')));
  const listed = [...read('index.html').matchAll(/data-template="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(listed.sort(), shipped.sort());
});

test('the landing page uses only relative paths', () => {
  assert.deepEqual(referenced().filter((ref) => ref.startsWith('/') || ref.startsWith('file:')), []);
});

test('the page script and the game parse', () => {
  for (const file of ['page.js', 'game/game.js']) assert.doesNotThrow(() => new vm.Script(read(file)), file);
});
