// מציירת קטע מעץ התקופות ל-SVG (צבעי ערכה בהירה), לבדיקה ויזואלית. node snap_eras.js y0 h scale
'use strict';
const fs = require('fs'), path = require('path');
const { JSDOM } = require(process.env.JSDOM_PATH || 'jsdom');
const ROOT = path.join(__dirname, '..', 'plugin');
const [y0 = 0, hh = 1400, out = 'eras'] = process.argv.slice(2);
(async () => {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').replace(/<script src="[^"]+"><\/script>/g, '');
  const dom = new JSDOM(html, { runScripts: 'outside-only', pretendToBeVisual: true });
  const w = dom.window;
  w.Element.prototype.getBoundingClientRect = function () { return { left: 0, top: 0, width: 1100, height: 720, right: 1100, bottom: 720 }; };
  for (const f of ['js/theme.js', 'js/data.js', 'js/graph.js', 'js/eras.js', 'js/app.js']) w.eval(fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/if \(typeof module !== 'undefined' && module.exports\) module\.exports = api;\s*else /, ''));
  await new Promise(r => setTimeout(r, 10));
  w.document.querySelector('[data-mode=eras]').click();
  const C = { primary: '#7c5635', onPrimary: '#ffffff', outline: '#85746a', outlineVar: '#d7c3b8', card: '#ffffff', panel: '#fff1ea', cont: '#fceae0', on: '#221a15', onVar: '#52443c' };
  const css = `text{font-family:'DejaVu Sans'}
  .band-box{fill:${C.card};stroke:${C.outlineVar}} .band-box.is-alt{fill:#fef3ec}
  .band-title{fill:${C.on};font-size:22px;font-weight:700} .band-sub{fill:${C.onVar};font-size:13.5px}
  .band-group{fill:${C.primary};font-size:14px;font-weight:600} .band-group-rule{stroke:${C.outlineVar}}
  .src-pill-box{fill:#f4ebe4;stroke:#d4bba7} .src-pill-text{fill:${C.primary};font-size:12.5px;font-weight:600}
  .spine-link{fill:none;stroke:${C.primary};stroke-width:2.4;opacity:.55}
  .node-box{fill:${C.card};stroke:${C.outlineVar}} .node-name{fill:${C.on};font-size:13.5px;font-weight:500} .node-role{fill:${C.onVar};font-size:11px}
  .k-fam .node-accent,.k-fam .node-role{fill:#7c5635} .k-tea .node-accent,.k-tea .node-role{fill:#4f6b3b} .node-accent{fill:${C.outline}}
  .is-spine .node-box{fill:${C.primary};stroke:${C.primary}} .is-spine .node-name{fill:#fff;font-weight:600} .is-spine .node-role{fill:#f3e6dc}
  .dots-bg{fill:#f4ebe4} .dots-dot{fill:${C.onVar}} .is-spine .dots-bg{fill:#ffffff33} .is-spine .dots-dot{fill:#fff}
  .ln{fill:none;stroke-width:1.6} .ln-fam{stroke:#7c5635} .ln-tea{stroke:#4f6b3b} .ln-quo{stroke:${C.outline};stroke-dasharray:.5 5;stroke-width:2.2} .ln-soft{stroke-dasharray:7 5}
  .is-hover-only{display:none} .era-toggle-box{fill:#7c5635;stroke:#fff;stroke-width:2} .era-toggle-text{fill:#fff;font-size:11px;font-weight:700} .is-open .era-toggle-box{fill:#fff;stroke:#7c5635} .is-open .era-toggle-text{fill:#7c5635} .more-box{fill:#fff;stroke:#d7c3b8} .more-text{fill:#7c5635;font-size:12px} .ln-neutral{stroke:#85746a} .badge-doubt{fill:#b3261e} .badge-doubt-text{fill:#fff;font-size:11px} .badge-hit{fill:transparent}
  .gen-badge-c{fill:#fff;stroke:#b89c86} .gen-badge-t{fill:#7c5635;font-size:12px;font-weight:700}
  .band-group.is-tribe{fill:${C.on};font-size:15px}
  .is-guess .node-box{stroke:${C.outline};stroke-dasharray:4 3} title{display:none}`;
  const vp = w.document.getElementById('viewport').cloneNode(true); vp.removeAttribute('transform');
  const W = 1840;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${hh}" viewBox="${-W/2} ${y0} ${W} ${hh}"><style>${css}</style><rect x="${-W/2}" y="${y0}" width="100%" height="100%" fill="${C.panel}"/>${vp.outerHTML}</svg>`;
  fs.writeFileSync(path.join(__dirname, '..', 'shots', out + '.svg'), svg);
  const L = w.__kd.erasLayout();
  console.log('total height', L.box.h, 'boxes', L.boxes.map(b => b.band + ':' + Math.round(b.top)).join(' '));
})();
