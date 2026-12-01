// Automatischer Kontrast-Check: alle Texte in vielen Fenstern, Hell/Dunkel × PC/Handy × Skizzenbuch an/aus.
// Aufruf: npm run build && npx vite preview --port 4173, dann: npm run contrast (optional: Ansichten kommagetrennt, z. B. talents,album).
// Prüft alle sichtbaren Texte gegen WCAG AA (4,5:1, große Schrift und Symbole 3:1) in Hell/Dunkel × PC/Handy × Skizzenbuch an/aus.
// Der Durchgang „Skizzenbuch aus“ prüft zugleich Farbenblind-Modus und große Schrift.
// Beendet sich mit Fehlercode, wenn etwas zu schwach ist.
const { chromium } = require('playwright'); const fs = require('fs');
const VIEWS = [
  ['shop', null], ['kitchen', null], ['greenhouse', null],
  ['talents', { kind: 'talents' }], ['album', { kind: 'album' }], ['album-guests', { kind: 'album', tab: 'guests' }], ['album-cookies', { kind: 'album', tab: 'cookies' }], ['album-plants', { kind: 'album', tab: 'plants' }], ['album-fish', { kind: 'album', tab: 'fish' }], ['planter', { kind: 'planter' }], ['dex-entry', { kind: 'dex', book: 'cookies', id: 'cookies:butter-star' }], ['album-mem', { kind: 'album', tab: 'memories' }], ['album-ach', { kind: 'album', tab: 'ach' }],
  ['book', { kind: 'book' }], ['settings', { kind: 'settings' }], ['stats', { kind: 'stats' }], ['changelog', { kind: 'changelog' }],
  ['activities', { kind: 'activities' }], ['pantry', { kind: 'pantry' }], ['cellar', { kind: 'cellar' }], ['journey', { kind: 'journey' }],
  ['shopstyle', { kind: 'shop' }], ['teapot', { kind: 'teapot' }], ['inventory', { kind: 'inventory' }], ['tasks', { kind: 'tasks' }], ['storybook', { kind: 'storybook' }],
  ['fishdex', { kind: 'fishdex' }], ['fishing', { kind: 'fishing' }], ['bakery', { kind: 'bakery' }], ['garden', { kind: 'garden' }], ['cups', { kind: 'cups' }], ['weeds', { kind: 'weeds' }], ['pirates', { kind: 'pirates' }], ['brewing', { kind: 'brewing' }], ['orders', { kind: 'orders' }], ['cloud', { kind: 'cloud' }],
  ['book-masters', { kind: 'book', page: 'masters' }], ['book-pairs', { kind: 'book', page: 'pairs' }], ['journey-far', { kind: 'journey', tab: 'far' }],
  ['trio', { kind: 'trio' }], ['arrival-far', { kind: 'arrival', species: 'moths' }],
  ['fishdex', { kind: 'fishdex' }], ['fishing', { kind: 'fishing' }], ['bakery', { kind: 'bakery' }], ['garden', { kind: 'garden' }], ['cups', { kind: 'cups' }], ['weeds', { kind: 'weeds' }], ['pirates', { kind: 'pirates' }], ['brewing', { kind: 'brewing' }], ['orders', { kind: 'orders' }], ['cloud', { kind: 'cloud' }], ['postcard', { kind: 'postcard', species: 'crew' }], ['keys', { kind: 'keys' }], ['welcome', { kind: 'welcome', seconds: 3600, coins: 123456 }],
  ['harbor', null], ['expedition', { kind: 'expedition' }], ['expedition-candy', { kind: 'expedition', planet: 'candy' }], ['atlas', { kind: 'atlas' }], ['tripcard', { kind: 'tripcard', planet: 'candy', card: 0 }],
  ['contest', { kind: 'contest' }], ['contest-poster', { kind: 'contest', round: 0, view: 'poster' }], ['contest-prep', { kind: 'contest', round: 0, view: 'prep' }], ['contest-prep2', { kind: 'contest', round: 1, view: 'prep' }], ['contest-poster2', { kind: 'contest', round: 1, view: 'poster' }],
  ['bond', { kind: 'bond', pair: 'blubb_eins', step: 1, replay: true }], ['bond-love', { kind: 'bond', love: true, step: 0, replay: true }], ['birthday', { kind: 'birthday', species: 'crew' }],
  ['festcal', { kind: 'fest' }], ['festvisit', { kind: 'festVisit' }], ['festholiday', { kind: 'festHoliday', id: 'newyear' }],
  ['festprep', { kind: 'festPrep' }], ['festready', { kind: 'finale' }], ['festival', { kind: 'festival', replay: true }], ['steep', { kind: 'steep' }], ['kruemel', { kind: 'kruemel', chapter: 0 }],
];
const only = process.argv[2] ? process.argv[2].split(',') : null;
(async () => {
  const sv = fs.readFileSync(process.env.SAVE ?? 'scripts/fixtures/contrast-save.json', 'utf8').trim();
  const b = await chromium.launch();
  const report = [];
  for (const scheme of ['light', 'dark']) for (const [dev, w, h] of [['pc', 1280, 800], ['mobile', 390, 844]]) for (const plain of [false, true]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, colorScheme: scheme, reducedMotion: 'reduce' });
    const p = await ctx.newPage();
    await p.addInitScript(([s, plain]) => { localStorage.setItem('orbit-oolong-save-v1', s); localStorage.setItem('orbit-oolong-settings-v1', JSON.stringify({ lang: 'de', seenVersion: '9.9.9', welcomed: true, plainArt: plain, colorblind: plain, textSize: plain ? 'l' : 'm', reduceMotion: true, introsSeen: [], collSeen: {} })); }, [sv, plain]);
    await p.goto('' + (process.env.URL ?? 'http://localhost:4173/') + '?debug'); await p.waitForTimeout(1800);
    for (const [name, modal] of VIEWS) {
      if (only && !only.includes(name)) continue;
      await p.evaluate(([name, modal]) => {
        const u = window.__ui; if (!u) return;
        u.queue.length = 0; u.modal = modal ?? { kind: 'none' };
        if (['shop', 'kitchen', 'greenhouse', 'harbor'].includes(name)) u.place = name;
        window.__notify();
      }, [name, modal]);
      await p.waitForTimeout(500);
      const bad = await p.evaluate(() => {
        const parse = (c) => { const k = c.match(/color\(srgb ([^)]+)\)/); if (k) { const v = k[1].split(/[ \/]+/).filter(Boolean).map(Number); return { r: v[0] * 255, g: v[1] * 255, b: v[2] * 255, a: v.length > 3 ? v[3] : 1 }; } const m = c.match(/rgba?\(([^)]+)\)/); if (!m) return null; const v = m[1].split(/[ ,\/]+/).filter(Boolean).map(Number); return { r: v[0], g: v[1], b: v[2], a: v.length > 3 ? v[3] : 1 }; };
        const lum = ({ r, g, b }) => { const f = (x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
        const blend = (top, bot) => ({ r: top.r * top.a + bot.r * (1 - top.a), g: top.g * top.a + bot.g * (1 - top.a), b: top.b * top.a + bot.b * (1 - top.a), a: 1 });
        const bgOf = (el) => {
          const layers = []; let img = false;
          for (let e = el; e; e = e.parentElement) {
            const cs = getComputedStyle(e);
            const bi = cs.backgroundImage;
            if (bi && bi !== 'none' && !bi.startsWith('url(')) img = true; // Verlauf
            const c = parse(cs.backgroundColor); if (c && c.a > 0) { layers.push(c); if (c.a >= 0.99) break; }
          }
          let col = { r: 255, g: 255, b: 255, a: 1 };
          for (let i = layers.length - 1; i >= 0; i--) col = blend(layers[i], col);
          return { col, img };
        };
        const out = [];
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        const seen = new Set();
        while (walker.nextNode()) {
          const t = walker.currentNode; if (!t.textContent.trim()) continue;
          const el = t.parentElement; if (!el || seen.has(el)) continue; seen.add(el);
          if (el.closest('svg')) continue;
          const r = el.getBoundingClientRect(); if (r.width < 1 || r.height < 1) continue;
          const cs = getComputedStyle(el);
          if (cs.visibility === 'hidden' || +cs.opacity === 0) continue;
          // sichtbar? (nicht hinter dem Modal)
          const cx = Math.min(innerWidth - 1, Math.max(0, r.left + Math.min(r.width / 2, 20))), cy = Math.min(innerHeight - 1, Math.max(0, r.top + r.height / 2));
          if (r.bottom < 0 || r.top > innerHeight) continue;
          const hit = document.elementFromPoint(cx, cy); if (!hit || !(el === hit || el.contains(hit) || hit.contains(el))) continue;
          let fg = parse(cs.color); if (!fg) continue;
          let op = 1; for (let e = el; e; e = e.parentElement) op *= +getComputedStyle(e).opacity;
          const { col: bg, img } = bgOf(el);
          fg = blend({ ...fg, a: fg.a * op }, bg);
          const L1 = lum(fg), L2 = lum(bg); const ratio = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
          const size = parseFloat(cs.fontSize), bold = +cs.fontWeight >= 700;
          const txt = t.textContent.trim();
          if (/^[\p{Extended_Pictographic}\uFE0F\u200D\s]+$/u.test(txt)) continue;
          const symbol = !/[\p{L}\p{N}]/u.test(txt);
          const need = symbol || size >= 24 || (bold && size >= 18.66) ? 3 : 4.5;
          if (ratio < need) {
            const path = []; for (let e = el; e && path.length < 4; e = e.parentElement) path.unshift(e.tagName.toLowerCase() + (e.className && typeof e.className === 'string' ? '.' + e.className.trim().split(/\s+/).slice(0, 2).join('.') : ''));
            out.push({ text: t.textContent.trim().slice(0, 40), ratio: +ratio.toFixed(2), need, img, path: path.join(' > '), fg: cs.color });
          }
        }
        return out;
      });
      for (const x of bad) report.push({ scheme, dev, plain, view: name, ...x });
    }
    await ctx.close();
  }
  await b.close();
  fs.writeFileSync('contrast-report.json', JSON.stringify(report, null, 1));
  const byKey = {};
  for (const r of report) { const k = `${r.path} | ${r.text}`; (byKey[k] ??= []).push(`${r.scheme[0]}${r.dev[0]}${r.plain ? 'P' : ''}:${r.view}:${r.ratio}`); }
  process.exitCode = report.length ? 1 : 0;
  console.log('Probleme:', report.length, 'eindeutig:', Object.keys(byKey).length);
  for (const [k, v] of Object.entries(byKey).sort((a, b) => b[1].length - a[1].length)) console.log(v.length, k, '::', [...new Set(v)].slice(0, 4).join(' '));
})();
