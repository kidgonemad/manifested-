// Grows hair off the page's main thread. First message: {mesh}; then jobs {id, shape?, layers, pose}. A newer job calls off the one that is still growing.
// {taken: true} says that the page has put the last result on screen.
import { Groomer, transfers } from './groom.js';
import { loadHis, loadPick, loadBaked } from './his.js';
let sources = null; const his = m => { const l = m.layers.scalp?.level || m.layers.brows?.level; return l ? loadBaked(l) : m.layers.scalp?.style === 'his' || m.layers.brows ? sources ||= Promise.all([loadHis('/__s/hair'), loadPick('/__t/data/pick')]) : null; }; // level: the finished strands; without it the mix is made from its sources (bench of lane/hair)
let G = null, next = null, growing = false; const { port1, port2 } = new MessageChannel(), breathe = () => new Promise(r => { port1.onmessage = r; port2.postMessage(0); setTimeout(r); }); // lets messages in. In Safari a message to oneself waits for the page, which may be busy drawing; elsewhere it is quicker than a timer
self.onmessage = ({ data: m }) => {
  if (m.taken) return G.taken(); if (!m.mesh) { next = m; if (!growing) grow(); return; }
  try { G = new Groomer(m.mesh); self.postMessage({ hello: true }); } catch (e) { self.postMessage({ error: String(e.stack || e) }); }
};
async function grow() {
  growing = true; while (next) {
    const m = next; next = null; try {
      await his(m); if (next) continue; const it = G.build(m); let t = performance.now(), s; while (!(s = it.next()).done && !next) if (performance.now() - t > 30) { await breathe(); t = performance.now(); }
      if (s.done) self.postMessage({ id: m.id, result: s.value }, transfers(s.value));
    } catch (e) { self.postMessage({ id: m.id, error: String(e.stack || e) }); }
  } growing = false;
}
