// מציירת את האילן של דמות לקובץ SVG עצמאי (צבעי ערכה בהירה), לבדיקה ויזואלית.
'use strict';
const fs = require('fs'), path = require('path');
const { JSDOM } = require(process.env.JSDOM_PATH || 'jsdom');
const ROOT = path.join(__dirname, '..', 'plugin');
const names = process.argv.slice(2);
(async () => {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').replace(/<script src="[^"]+"><\/script>/g, '');
  const dom = new JSDOM(html, { runScripts: 'outside-only', pretendToBeVisual: true });
  const w = dom.window;
  w.Element.prototype.getBoundingClientRect = function () { return { left: 0, top: 0, width: 1100, height: 720, right: 1100, bottom: 720 }; };
  for (const f of ['js/theme.js', 'js/data.js', 'js/graph.js', 'js/eras.js', 'js/app.js']) w.eval(fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/if \(typeof module !== 'undefined' && module.exports\) module\.exports = api; else /, ''));
  await new Promise(r => setTimeout(r, 10));
  const C = { secondary: '#8a4f7d', primary: '#7c5635', onPrimary: '#ffffff', tertiary: '#5f6135', outline: '#85746a', outlineVar: '#d7c3b8', card: '#ffffff', panel: '#fff1ea', on: '#221a15', onVar: '#52443c', sec: '#ffdcc7', onSec: '#2a170a' };
  const css = `
    text{font-family:'DejaVu Sans';direction:rtl}
    .node-box{fill:${C.card};stroke:${C.outlineVar}} .node-name{fill:${C.on};font-size:14px;font-weight:500}
    .node-role{fill:${C.onVar};font-size:11px} .is-focus .node-box{fill:${C.primary};stroke:${C.primary}}
    .is-focus .node-name{fill:${C.onPrimary};font-size:16px} .is-focus .node-role{fill:${C.onPrimary}}
    .k-fam .node-role{fill:${C.primary}} .k-tea .node-role{fill:${C.tertiary}} .k-soul .node-role{fill:${C.secondary}}
    .dots-bg{fill:none} .dots-dot{fill:${C.onVar}} .is-focus .dots-dot{fill:${C.onPrimary}}
    .label{fill:${C.onVar};font-size:12px;font-weight:500}
    .ln{fill:none;stroke-width:1.6;stroke-linecap:round} .ln-fam{stroke:${C.primary}} .ln-tea{stroke:${C.tertiary}} .ln-soul{stroke:${C.secondary};stroke-width:2} .ln-quo{stroke:${C.outline};stroke-dasharray:0.5 5;stroke-width:2.2} .ln-soft{stroke-dasharray:7 5}
    .more-box{fill:${C.sec}} .more-text{fill:${C.onSec};font-size:12px;font-weight:600}
    .badge-doubt{fill:#ffe08a;stroke:#8a6d00} .badge-doubt-text{fill:#3a2e00;font-size:11px;font-weight:700}`;
  for (const arg of names) {
    // "שם@עומק@soul" : עומק 1/2/9, ו-soul מציג רק גלגולים
    const [n, dep, only] = arg.split('@');
    const st = w.__kd.state;
    st.depth = dep ? +dep : 2;
    st.show = only === 'soul' ? { fam: false, tea: false, quo: false, soul: true } : { fam: true, tea: true, quo: true, soul: true };
    const p = w.__kd.G.P.find(x => x.name === n); if (!p) { console.log('no', n); continue; }
    w.__kd.setFocus(p.i, false);
    const L = w.__kd.state.lastLayout, b = L.box, pad = 30;
    const vp = w.document.getElementById('viewport').cloneNode(true); vp.removeAttribute('transform');
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${Math.round(b.w + pad * 2)}" height="${Math.round(b.h + pad * 2)}" viewBox="${b.x - pad} ${b.y - pad} ${b.w + pad * 2} ${b.h + pad * 2}"><style>${css}</style><rect x="${b.x - pad}" y="${b.y - pad}" width="100%" height="100%" fill="${C.panel}"/>${vp.outerHTML}</svg>`;
    fs.writeFileSync(path.join(__dirname, '..', 'shots', arg.replace(/[^\u0590-\u05FFa-z0-9]+/gi, '_') + '.svg'), svg);
  }
})();
