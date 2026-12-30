const menu = document.querySelector('.menu-toggle');
const nav = document.querySelector('header nav');
const drop = document.querySelector('.dropdown');
const dt = document.querySelector('.drop-toggle');

function setMenu(open) {
  nav.classList.toggle('open', open);
  menu.setAttribute('aria-expanded', String(open));
}
function setDrop(open) {
  drop.classList.toggle('open', open);
  dt.setAttribute('aria-expanded', String(open));
}
function closeMenus() { setMenu(false); setDrop(false); }

menu.addEventListener('click', () => {
  const open = !nav.classList.contains('open');
  setMenu(open);
  setDrop(open); // on phones the list of services shows straight away
});
dt.addEventListener('click', () => setDrop(!drop.classList.contains('open')));

// Close when clicking outside, or after choosing a link
document.addEventListener('click', ev => {
  if (!drop.contains(ev.target) && !menu.contains(ev.target)) setDrop(false);
  if (!nav.contains(ev.target) && !menu.contains(ev.target)) setMenu(false);
});
nav.addEventListener('click', ev => { if (ev.target.closest('a')) closeMenus(); });
document.addEventListener('keydown', ev => { if (ev.key === 'Escape') closeMenus(); });

// Reset when the screen changes between mobile and desktop
window.matchMedia('(min-width: 901px)').addEventListener('change', closeMenus);

// Justified paragraphs with even word spacing: works out the best line endings for the whole paragraph,
// for the present screen width. Without this script the text is still justified, by the browser alone.
(() => {
  const PICK = '.ffirm p:not(.eyebrow),.ffeature p:not(.eyebrow),.about-copy>p,.profile p:not(.eyebrow),.article>p,.article>ul>li,.lead-in,.footnote p';
  const widths = new WeakMap();
  const kept = new WeakMap(); // the paragraph as written
  function undo(p) { if (kept.has(p)) { p.innerHTML = kept.get(p); kept.delete(p); } p.classList.remove('jt'); }
  function lay(p) {
    undo(p);
    const cs = getComputedStyle(p);
    if (cs.textAlign !== 'justify') return;
    const W = p.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight), em = parseFloat(cs.fontSize);
    if (W < 120) return;
    const asWritten = p.innerHTML;
    // All characters, with their place in the document
    const ch = [], walk = document.createTreeWalker(p, NodeFilter.SHOW_TEXT);
    for (let n; (n = walk.nextNode());) for (let i = 0; i < n.data.length; i++) ch.push([n, i, n.data[i], n.parentElement.closest('.nb')]);
    const blank = c => /[ \t\r\n]/.test(c);
    let a = 0, z = ch.length;
    while (a < z && blank(ch[a][2])) a++;
    while (z > a && blank(ch[z - 1][2])) z--;
    if (z - a < 30) return;
    // Measure on one long line
    const probe = document.createElement('span'); probe.className = 'jl'; probe.style.cssText = 'position:absolute;visibility:hidden;white-space:pre';
    p.append(probe);
    probe.textContent = '-'; const hy = probe.getBoundingClientRect().width;
    probe.textContent = 'a a'; let sp = probe.getBoundingClientRect().width;
    probe.textContent = 'aa'; sp -= probe.getBoundingClientRect().width; probe.remove();
    p.style.whiteSpace = 'nowrap';
    const r = document.createRange();
    const box = i => { r.setStart(ch[i][0], ch[i][1]); r.setEnd(ch[i][0], ch[i][1] + 1); return r.getBoundingClientRect(); };
    // Places where a line may end: x = right edge of the line, nx = left edge of the next, g = spaces so far
    const B = [{ i: a, x: 0, nx: box(a).left, g: 0, ng: 0, l: 0, h: 0 }]; let g = 0, l = 1;
    for (let i = a + 1; i < z; i++) {
      const c = ch[i][2];
      if (blank(c)) {
        let j = i; while (blank(ch[j][2])) j++;
        if (!(ch[i][3] && ch[i][3] === ch[j][3])) B.push({ i, x: box(i - 1).right, nx: box(j).left, g, ng: g + 1, l, h: 0 });
        g++; i = j - 1;
      } else if (c === '\u00ad' && !ch[i][3]) { const x = box(i + 1).left; B.push({ i: i + 1, x: x + hy, nx: x, g, ng: g, l, h: 1 }); }
      else if (c !== '\u00ad') { l++; if (c === '-' && !ch[i][3] && i + 1 < z && /[a-z]/i.test(ch[i + 1][2])) { const q = box(i); B.push({ i: i + 1, x: q.right, nx: q.right, g, ng: g, l, h: 2 }); } }
    }
    B.push({ i: z, x: box(z - 1).right, nx: 0, g, ng: g, l, h: 0, end: 1 });
    p.style.whiteSpace = '';
    // How far a line is stretched (above 0) or tightened (below 0; -1 is the most allowed)
    const tension = (s, e) => {
      const k = B[e].g - B[s].ng, L = B[e].l - B[s].l, free = W - (B[e].x - B[s].nx);
      return free >= 0 ? free / (k * .6 * sp + L * .018 * em + .01) : free / (k * .14 * sp + L * .008 * em + .01);
    };
    // Best set of line endings
    const N = B.length, cost = Array(N).fill(Infinity), from = Array(N).fill(0); cost[0] = 0;
    for (let e = 1; e < N; e++) for (let s = e - 1; s >= 0; s--) {
      const u = tension(s, e); if (u < -1.6) break; if (u < -1) continue;
      let c = B[e].end ? (u < 0 ? -u : (B[e].x - B[s].nx < W * .2 ? 1.5 : 0)) : Math.abs(u) ** 3 + Math.abs(u) * .1;
      if (B[e].h === 1) c += .35 + (B[s].h === 1 ? .6 : 0);
      if (cost[s] + c < cost[e]) { cost[e] = cost[s] + c; from[e] = s; }
    }
    if (cost[N - 1] === Infinity) return;
    const ends = []; for (let e = N - 1; e > 0; e = from[e]) ends.unshift(e);
    if (ends.length < 2) return;
    kept.set(p, asWritten); p.classList.add('jt');
    // Write the lines: a little of the space goes between letters, the rest between words
    const lines = ends.map((e, q) => {
      const s = q ? ends[q - 1] : 0, k = B[e].g - B[s].ng, L = B[e].l - B[s].l, u = tension(s, e);
      const ls = B[e].end && u > 0 ? 0 : u < 0 ? u * .008 * em : Math.min(u * .018, .03) * em;
      const ws = !k || (B[e].end && u > 0) ? 0 : (W - (B[e].x - B[s].nx) - ls * L) / k;
      return { from: B[s].i, to: B[e].i, ls, ws, k, h: B[e].h === 1, full: !B[e].end || u < 0, parts: [] };
    });
    const groups = new Map(); ch.forEach((c, i) => { if (!groups.has(c[0])) groups.set(c[0], i); });
    for (const [n, base] of groups) {
      const f = document.createDocumentFragment(), len = n.data.length;
      lines.forEach((t, q) => {
        const A = Math.max(t.from, base), Z = Math.min(t.to, base + len);
        if (A >= Z) return;
        let str = n.data.slice(A - base, Z - base).replace(/\u00ad/g, '').replace(/[ \t\r\n]+/g, ' ');
        if (A === t.from) { if (str[0] === ' ') f.append(' '); str = str.trimStart(); }
        const el = document.createElement('span'); el.textContent = str; el.style.letterSpacing = t.ls + 'px'; el.style.wordSpacing = t.ws + 'px';
        f.append(el); t.parts.push(el);
        if (Z === t.to && q < lines.length - 1) {
          if (t.h) { const h = document.createElement('span'); h.setAttribute('aria-hidden', 'true'); h.textContent = '-'; f.append(h); t.parts.push(h); }
          f.append(document.createElement('br'));
        }
      });
      n.replaceWith(f);
    }
    // Small correction, so that every line ends exactly at the edge
    const edge = p.getBoundingClientRect().left + parseFloat(cs.paddingLeft) + W;
    const off = lines.map(t => t.full && t.k && t.parts.length ? (edge - t.parts[t.parts.length - 1].getBoundingClientRect().right) / t.k : 0);
    lines.forEach((t, q) => { if (Math.abs(off[q]) < 3) t.parts.forEach(x => { x.style.wordSpacing = t.ws + off[q] + 'px'; }); });
    if (Math.round(p.clientHeight / parseFloat(cs.lineHeight)) !== lines.length) undo(p); // never leave a broken line
  }
  if (!window.ResizeObserver) return;
  const see = new ResizeObserver(list => { for (const { target: p } of list) { const w = p.clientWidth; if (w && widths.get(p) !== w) { widths.set(p, w); lay(p); } } });
  const start = () => document.querySelectorAll(PICK).forEach(p => { if (!widths.has(p)) { widths.set(p, 0); see.observe(p); } });
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => {
    start();
    new MutationObserver(l => { if (l.some(m => [...m.addedNodes].some(n => n.id === 'main'))) start(); }).observe(document.body, { childList: true });
    document.fonts?.addEventListener('loadingdone', () => document.querySelectorAll(PICK).forEach(p => p.clientWidth && lay(p)));
  });
  addEventListener('beforeprint', () => document.querySelectorAll('.jt').forEach(undo));
})();

// Phones: "On this page" opens with a tap, so the text starts straight away
document.querySelectorAll('.toc-block').forEach(box => {
  const h = box.querySelector('h2'), list = box.querySelector('ul');
  if (!h || !list) return;
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'toc-toggle'; b.textContent = h.textContent;
  b.setAttribute('aria-expanded', 'false');
  h.replaceChildren(b); box.classList.add('can-fold');
  const set = open => { box.classList.toggle('open', open); b.setAttribute('aria-expanded', String(open)); };
  b.addEventListener('click', () => set(!box.classList.contains('open')));
  list.addEventListener('click', ev => { if (ev.target.closest('a')) set(false); });
});
