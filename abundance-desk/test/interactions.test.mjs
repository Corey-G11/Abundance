import fs from 'fs';
import path from 'path';
import { JSDOM, VirtualConsole } from 'jsdom';
import 'fake-indexeddb/auto';

const DIST = path.resolve('dist');
const assetsDir = path.join(DIST, 'assets');
const jsFile = fs.readdirSync(assetsDir).find((f) => f.endsWith('.js'));
const bundle = fs.readFileSync(path.join(assetsDir, jsFile), 'utf8');

function wait(ms) { return new Promise((r) => setTimeout(r, ms)); }
let failures = 0;
function check(label, cond) {
  console.log((cond ? 'PASS' : 'FAIL') + ' - ' + label);
  if (!cond) failures++;
}
function setReactValue(win, el, value) {
  const proto = el.tagName === 'TEXTAREA' ? win.HTMLTextAreaElement.prototype : win.HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, value);
  el.dispatchEvent(new win.Event('input', { bubbles: true }));
}

async function makeApp(accelerate) {
  const vc = new VirtualConsole();
  const dom = new JSDOM('<!doctype html><html><head></head><body><div id="root"></div></body></html>', {
    runScripts: 'dangerously', url: 'https://example.com/', pretendToBeVisual: true, virtualConsole: vc
  });
  const { window } = dom;
  window.indexedDB = globalThis.indexedDB;
  window.IDBKeyRange = globalThis.IDBKeyRange;
  if (accelerate) {
    const realST = window.setTimeout.bind(window);
    window.setTimeout = (fn, d) => realST(fn, Math.min(d || 0, 4));
  }
  const s = window.document.createElement('script');
  s.textContent = bundle;
  window.document.body.appendChild(s);
  await wait(900);
  return dom;
}

function firePointer(el, win, type) {
  const evt = new win.Event(type, { bubbles: true });
  evt.button = 0; evt.pointerId = 1;
  el.dispatchEvent(evt);
}

const dom = await makeApp(false);
const doc = dom.window.document;
const win = dom.window;
const click = (el) => el.dispatchEvent(new win.MouseEvent('click', { bubbles: true }));
const tabs = () => [...doc.querySelectorAll('.tab-btn')];
const byLabel = (t) => tabs().find((b) => b.textContent === t);

console.log('--- Circuit: press-and-hold mechanic ---');
click(byLabel('The Circuit'));
await wait(200);

const node1 = doc.querySelector('.circuit-node-group[data-id="c1"]');
// Quick tap should NOT activate (needs ~950ms hold)
firePointer(node1, win, 'pointerdown');
await wait(120);
firePointer(node1, win, 'pointerup');
await wait(100);
check('quick tap does not wire a node', !doc.querySelector('.circuit-node-group[data-id="c1"]').classList.contains('activated'));

// Full hold SHOULD activate
firePointer(doc.querySelector('.circuit-node-group[data-id="c1"]'), win, 'pointerdown');
await wait(1150);
check('full hold wires the node in', doc.querySelector('.circuit-node-group[data-id="c1"]').classList.contains('activated'));
check('circuit stats update to 1 / 8', doc.querySelector('.circuit-stats').textContent.includes('1 / 8'));

// Keyboard path activates instantly
const node2 = doc.querySelector('.circuit-node-group[data-id="c2"]');
node2.dispatchEvent(new win.KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
await wait(150);
check('Enter key wires a node (accessibility path)', doc.querySelector('.circuit-node-group[data-id="c2"]').classList.contains('activated'));

// Hold an activated node to release it (1500ms)
firePointer(doc.querySelector('.circuit-node-group[data-id="c1"]'), win, 'pointerdown');
await wait(1700);
check('long hold releases an activated node', !doc.querySelector('.circuit-node-group[data-id="c1"]').classList.contains('activated'));

// Add + remove a custom node
const cInput = doc.querySelector('.circuit-add-row input');
setReactValue(win, cInput, 'relentless');
await wait(50);
click(doc.querySelector('.circuit-add-row .primary-btn'));
await wait(150);
check('custom node added (9 total)', doc.querySelectorAll('.circuit-node-group').length === 9);
check('custom node uppercased in chip', doc.querySelector('.circuit-chip').textContent.includes('RELENTLESS'));
click(doc.querySelector('.circuit-chip button'));
await wait(150);
check('custom node removed (back to 8)', doc.querySelectorAll('.circuit-node-group').length === 8);

console.log('\n--- Reframe It: offline engine ---');
click(byLabel('The Desk'));
await wait(200);
const rInput = doc.querySelector('.reframe-input');
setReactValue(win, rInput, 'I missed that whole move, everyone else caught it');
await wait(50);
click(doc.querySelector('.reframe-tool .primary-btn'));
await wait(50); // let React commit the loading state
check('shows loading state while working', !!doc.querySelector('.reframe-loading'));
await wait(1400);
const out = doc.querySelector('.reframe-output');
check('offline reframe returns text', !!out && out.textContent.length > 40);
check('FOMO input matched the right category', out && /gone|another one|no shortage|printed thousands/i.test(out.textContent));
check('reframe saved to history', doc.querySelectorAll('.history-item').length === 1);
check('input cleared after submit', doc.querySelector('.reframe-input').value === '');

// A different category should give different content
setReactValue(win, doc.querySelector('.reframe-input'), 'I need to make this back right now');
await wait(50);
click(doc.querySelector('.reframe-tool .primary-btn'));
await wait(1400);
const out2 = doc.querySelector('.reframe-output');
check('revenge-trade input matched its own category', out2 && /doesn't know it's down|owes you anything|rules matter most/i.test(out2.textContent));
check('second reframe added to history', doc.querySelectorAll('.history-item').length === 2);

console.log('\n--- Vault: meditation player (accelerated) ---');
const dom2 = await makeApp(true);
const doc2 = dom2.window.document;
const win2 = dom2.window;
const click2 = (el) => el.dispatchEvent(new win2.MouseEvent('click', { bubbles: true }));
const byLabel2 = (t) => [...doc2.querySelectorAll('.tab-btn')].find((b) => b.textContent === t);

click2(byLabel2('The Vault'));
await wait(200);
const premarketCard = [...doc2.querySelectorAll('.med-card')].find(c => c.textContent.includes('Pre-Market'));
click2(premarketCard);
await wait(30); // check immediately: accelerated timers finish the whole session in ~250ms
check('player view opens', !!doc2.querySelector('.player'));
check('player shows the meditation title', doc2.querySelector('.player-title').textContent.includes('Pre-Market'));
check('breath ring present', !!doc2.querySelector('.breath-ring'));
console.log('  ...fast-forwarding the 19-step sequence...');
await wait(3000);
check('session reaches completion screen', !!doc2.querySelector('.med-done-title'));
click2(doc2.querySelector('.player-controls .primary-btn'));
await wait(200);
check('returns to list after Done', doc2.querySelectorAll('.med-card').length === 5);
check('completed count incremented', doc2.querySelector('.vault-stats').textContent.includes('1 session'));

click2(byLabel2('Wiring Protocol'));
await wait(200);
const doneReps = [...doc2.querySelectorAll('.rep-row')].filter(r => r.classList.contains('done')).length;
check('meditation auto-checked its mapped reps (p1 + p3)', doneReps >= 2);

console.log('\n=== TOTAL FAILURES:', failures, '===');
process.exit(failures === 0 ? 0 : 1);
