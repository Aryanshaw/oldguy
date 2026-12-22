// Cuts the generated sheets into game sprites: removes the magenta, trims each cell, adds the white rim,
// writes site/game/*.webp and updates the ART line in site/game/game.js.
// Run: node tools/site-art/slice.cjs <folder holding hero.png items.png tiles.png bg.png>
const fs = require('fs');
const path = require('path');
const { chromium } = require('../../player/node_modules/playwright');
if (!process.argv[2]) throw new Error('give the folder that holds hero.png, items.png, tiles.png and bg.png');
const dir = path.resolve(process.argv[2]) + '/';
const GAME = path.join(__dirname, '../../site/game');
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROMIUM });   // unset: Playwright picks its own
  const p = await b.newPage();
  await p.setContent('<body></body>');
  const src = Object.fromEntries(['hero', 'items', 'tiles', 'bg'].map(n => [n, 'data:image/png;base64,' + fs.readFileSync(dir + n + '.png').toString('base64')]));
  const out = await p.evaluate(async src => {
    const load = async u => { const i = new Image(); i.src = u; await i.decode(); return i; };
    const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
    const keyed = async u => {
      const im = await load(u), c = canvas(im.width, im.height), x = c.getContext('2d'); x.drawImage(im, 0, 0);
      const d = x.getImageData(0, 0, c.width, c.height), q = d.data;
      for (let i = 0; i < q.length; i += 4) {
        const m = Math.min(q[i], q[i + 2]) - q[i + 1];
        if (m > 90) q[i + 3] = 0;
        else if (m > 30) { q[i + 3] = 255 * (90 - m) / 60; q[i] = Math.min(q[i], q[i + 1] + 30); q[i + 2] = Math.min(q[i + 2], q[i + 1] + 30); }
      }
      x.putImageData(d, 0, 0); return c;
    };
    // bounding box and horizontal centre of mass of what is left inside a cell
    const trim = (c, x0, y0, w, h) => {
      const q = c.getContext('2d').getImageData(x0, y0, w, h).data; let l = w, r = 0, t = h, bt = 0, sx = 0, n = 0;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (q[(y * w + x) * 4 + 3] > 60) { l = Math.min(l, x); r = Math.max(r, x); t = Math.min(t, y); bt = Math.max(bt, y); sx += x; n++; }
      return { x: x0 + l, y: y0 + t, w: r - l + 1, h: bt - t + 1, cx: sx / n - l };
    };
    const cut = (c, box, scale) => { const o = canvas(box.w * scale, box.h * scale), x = o.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(c, box.x, box.y, box.w, box.h, 0, 0, o.width, o.height); return { src: o.toDataURL('image/webp', 0.92), w: o.width, h: o.height, ax: (box.cx || box.w / 2) * scale }; };
    const out = {};
    const rim = async (a, worldH) => {
      const im = await load(a.src), px = a.h / worldH, white = Math.ceil(1.7 * px), edge = Math.ceil(1.1 * px), pad = white + edge;
      const o = canvas(a.w + pad * 2, a.h + pad * 2), x = o.getContext('2d');
      const flat = colour => { const c = canvas(a.w, a.h), y = c.getContext('2d'); y.drawImage(im, 0, 0); y.globalCompositeOperation = 'source-in'; y.fillStyle = colour; y.fillRect(0, 0, a.w, a.h); return c; };
      for (const [colour, r] of [['#14110A', pad], ['#FFFFFF', white]]) { const s = flat(colour); for (let k = 0; k < 32; k++) x.drawImage(s, pad + Math.cos(k / 32 * 7) * r, pad + Math.sin(k / 32 * 7) * r); }
      x.drawImage(im, pad, pad);
      return { src: o.toDataURL('image/webp', 0.92), w: o.width, h: o.height, ax: a.ax + pad };
    };

    // hero: also wipe the ground line the model drew under each row (keeping it where it is part of a shoe)
    const hero = await keyed(src.hero), hx = hero.getContext('2d');
    const all = hx.getImageData(0, 0, hero.width, hero.height), q = all.data, W = hero.width;
    const dark = i => q[i + 3] > 100 && q[i] + q[i + 1] + q[i + 2] < 200;
    const lines = [];
    for (let y = 0; y < hero.height; y++) { let n = 0; for (let x = 0; x < W; x++) if (dark((y * W + x) * 4)) n++; if (n > W * 0.5) lines.push(y); }
    const groups = lines.reduce((g, y) => { const last = g[g.length - 1]; if (last && y - last[1] < 4) last[1] = y; else g.push([y, y]); return g; }, []);
    for (const [a, z] of groups) for (let x = 0; x < W; x++) if (q[((a - 5) * W + x) * 4 + 3] < 60) for (let y = a - 3; y <= z + 3; y++) q[(y * W + x) * 4 + 3] = 0;
    groups.forEach(([a, z], r) => { for (let y = z + 1; y < (r + 1) * hero.height / 2; y++) for (let x = 0; x < W; x++) q[(y * W + x) * 4 + 3] = 0; });
    hx.putImageData(all, 0, 0);
    const cw = hero.width / 4, ch = hero.height / 2;
    const boxes = [...Array(8)].map((_, i) => trim(hero, Math.round(i % 4 * cw), Math.round((i / 4 | 0) * ch), Math.floor(cw), Math.floor(ch)));
    const hs = 240 / boxes[0].h;                       // every pose shares the idle pose's scale
    out.hero = boxes.map(bx => cut(hero, bx, hs));

    const items = await keyed(src.items);
    const iw = items.width / 4, ih = items.height / 3;
    const names = ['todo1', 'todo2', 'call1', 'call2', 'mug', 'receipt', 'duck', 'button', 'spikes', 'coffeeOff', 'coffeeOn', 'sun'];
    names.forEach((name, i) => {
      if (name === 'receipt') { const x = items.getContext('2d'), rx = Math.round(i % 4 * iw), ry = Math.round((i / 4 | 0) * ih), d = x.getImageData(rx, ry, Math.floor(iw), Math.floor(ih)), v = d.data;
        for (let k = 0; k < v.length; k += 4) if (v[k + 2] > v[k + 1] + 12 && v[k] > 150) v[k + 3] = 0;     // pink glow left over from the key
        x.putImageData(d, rx, ry); }
      const bx = trim(items, Math.round(i % 4 * iw), Math.round((i / 4 | 0) * ih), Math.floor(iw), Math.floor(ih));
      delete bx.cx; out[name] = cut(items, bx, 160 / Math.max(bx.w, bx.h));
    });

    const tiles = await keyed(src.tiles), H = tiles.height;
    // the four strips are the runs of rows that hold any paint
    const tq = tiles.getContext('2d').getImageData(0, 0, tiles.width, H).data, runs = [];
    for (let y = 0; y < H; y++) { let n = 0; for (let x = 0; x < tiles.width; x += 4) if (tq[(y * tiles.width + x) * 4 + 3] > 60) n++; if (n > 40) { const last = runs[runs.length - 1]; if (last && y - last[1] < 6) last[1] = y; else runs.push([y, y]); } }
    const [ground, code, bar, paper] = runs.filter(r => r[1] - r[0] > 60);
    // the ground art repeats: find the period so it tiles without a seam
    const gy = ground[0], gh = ground[1] - ground[0];
    const gq = tiles.getContext('2d').getImageData(0, gy, tiles.width, gh).data;
    let period = 0, score = 1e18;
    for (let pr = Math.round(tiles.width * 0.35); pr < tiles.width * 0.6; pr++) {
      let s = 0, n = 0;
      for (let y = 4; y < gh - 4; y += 9) for (let x = 0; x < tiles.width - pr; x += 7) { const a = (y * tiles.width + x) * 4, z = a + pr * 4; s += Math.abs(gq[a] - gq[z]) + Math.abs(gq[a + 1] - gq[z + 1]) + Math.abs(gq[a + 2] - gq[z + 2]); n++; }
      if (s / n < score) { score = s / n; period = pr; }
    }
    out.ground = cut(tiles, { x: 0, y: gy, w: period, h: gh }, 256 / gh);
    [['codeBar', code], ['loadBar', bar], ['paper', paper]].forEach(([name, r]) => { const bx = trim(tiles, 0, r[0], tiles.width, r[1] - r[0] + 1); delete bx.cx; out[name] = cut(tiles, bx, 80 / bx.h); });

    const bg = await load(src.bg), o = canvas(1376, 768), ox = o.getContext('2d'); ox.drawImage(bg, 0, 0, 1376, 768);
    const sky = ox.getImageData(10, 3, 1, 1).data;
    out.bg = { src: o.toDataURL('image/webp', 0.86), w: 1376, h: 768 };
    out.sky = '#' + [0, 1, 2].map(i => sky[i].toString(16).padStart(2, '0')).join('');

    out.hero = await Promise.all(out.hero.map(a => rim(a, 62)));
    for (const [name, h] of [['todo1', 42], ['todo2', 42], ['call1', 44], ['call2', 44], ['mug', 28], ['receipt', 42], ['duck', 44], ['button', 80], ['coffeeOff', 52], ['coffeeOn', 52]]) out[name] = await rim(out[name], h);

    return out;
  }, src);
  const save = (a, name) => {
    fs.writeFileSync(`${GAME}/${name}.webp`, Buffer.from(a.src.split(',')[1], 'base64'));
    return { src: `game/${name}.webp`, ax: Math.round((a.ax ?? a.w / 2) * 10) / 10, w: a.w, h: a.h };
  };
  const art = {};
  for (const [k, v] of Object.entries(out)) art[k] = k === 'sky' ? v : Array.isArray(v) ? v.map((a, i) => save(a, k + i)) : save(v, k);
  const game = fs.readFileSync(`${GAME}/game.js`, 'utf8');
  fs.writeFileSync(`${GAME}/game.js`, game.replace(/^const ART = .*;$/m, () => `const ART = ${JSON.stringify(art)};`));
  await b.close();
})();
