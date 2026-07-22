// Tests the actual production build in jsdom, with a real (in-memory) IndexedDB
// via fake-indexeddb — so this exercises the genuine Dexie persistence path,
// not a mock of it.
import fs from 'fs';
import path from 'path';
import { JSDOM, VirtualConsole } from 'jsdom';
import 'fake-indexeddb/auto';

const DIST = path.resolve('dist');
const html = fs.readFileSync(path.join(DIST, 'index.html'), 'utf8');
const assetsDir = path.join(DIST, 'assets');
const jsFile = fs.readdirSync(assetsDir).find((f) => f.endsWith('.js'));
const bundle = fs.readFileSync(path.join(assetsDir, jsFile), 'utf8');

function wait(ms) { return new Promise((r) => setTimeout(r, ms)); }

// React installs its own value setter on input/textarea instances, so assigning
// `el.value` directly updates the DOM without React ever seeing a change. To
// simulate real typing we invoke the *native* prototype setter, then dispatch
// the input event React listens for.
function setReactValue(win, el, value) {
  const proto = el.tagName === 'TEXTAREA'
    ? win.HTMLTextAreaElement.prototype
    : win.HTMLInputElement.prototype;
  const setter = Object.getOwnPropertyDescriptor(proto, 'value').set;
  setter.call(el, value);
  el.dispatchEvent(new win.Event('input', { bubbles: true }));
}

let failures = 0;
function check(label, cond) {
  console.log((cond ? 'PASS' : 'FAIL') + ' - ' + label);
  if (!cond) failures++;
}

export async function makeApp() {
  const virtualConsole = new VirtualConsole();
  virtualConsole.on('jsdomError', (e) => {
    if (!/Could not load|not implemented/i.test(e.message)) {
      console.error('  [jsdom error]', e.message);
    }
  });

  const dom = new JSDOM('<!doctype html><html><head></head><body><div id="root"></div></body></html>', {
    runScripts: 'dangerously',
    url: 'https://example.com/',
    pretendToBeVisual: true,
    virtualConsole
  });
  const { window } = dom;

  // Wire the shared fake-indexeddb into the jsdom window so Dexie inside the
  // bundle uses the same in-memory database across "reloads".
  window.indexedDB = globalThis.indexedDB;
  window.IDBKeyRange = globalThis.IDBKeyRange;
  window.IDBDatabase = globalThis.IDBDatabase;
  window.IDBTransaction = globalThis.IDBTransaction;
  window.IDBRequest = globalThis.IDBRequest;
  window.IDBObjectStore = globalThis.IDBObjectStore;
  window.IDBIndex = globalThis.IDBIndex;
  window.IDBCursor = globalThis.IDBCursor;

  // Service worker + speech + audio aren't in jsdom; the app must degrade safely.
  window.navigator.serviceWorker = undefined;

  const script = window.document.createElement('script');
  script.textContent = bundle;
  window.document.body.appendChild(script);

  await wait(900);
  return dom;
}

async function run() {
  console.log('--- Boot & render ---');
  const dom = await makeApp();
  const doc = dom.window.document;
  const win = dom.window;

  function click(el) {
    if (!el) throw new Error('click: null element');
    el.dispatchEvent(new win.MouseEvent('click', { bubbles: true }));
  }

  check('app mounted into #root', doc.querySelector('#root').children.length > 0);
  check('wordmark renders', !!doc.querySelector('.wordmark') && doc.querySelector('.wordmark').textContent === 'Abundance Desk');
  check('LIVE indicator present', !!doc.querySelector('.live-text'));
  check('six tabs render', doc.querySelectorAll('.tab-btn').length === 6);
  check('ticker renders items', doc.querySelectorAll('.ticker-item').length > 0);
  check('portfolio is the default tab', !!doc.querySelector('#identity-input'));
  check('four position cards render', doc.querySelectorAll('.position-card').length === 4);
  check('position tags render (HELD/COMPOUNDING/...)', doc.querySelector('.position-tag').textContent.includes('HELD'));

  console.log('\n--- Tab navigation ---');
  const tabs = [...doc.querySelectorAll('.tab-btn')];
  const byLabel = (t) => tabs.find((b) => b.textContent === t);

  click(byLabel('The Desk'));
  await wait(120);
  check('Desk tab: bias card renders', !!doc.querySelector('.bias-card'));
  check('Desk tab: session log renders', !!doc.querySelector('.session-section'));
  check('Desk tab: 30 strip slots', doc.querySelectorAll('.session-slot').length === 30);
  check('Desk tab: reframe tool renders', !!doc.querySelector('.reframe-tool'));
  check('Desk tab: gratitude ledger renders', !!doc.querySelector('.gratitude-section'));

  click(byLabel('The Curve'));
  await wait(120);
  check('Curve tab: svg renders', !!doc.querySelector('.curve-svg'));
  check('Curve tab: 8 milestone rows', doc.querySelectorAll('.milestone-row').length === 8);
  check('Curve tab: 3 gridlines', doc.querySelectorAll('.curve-grid').length === 3);
  check('Curve tab: node tooltips present', !!doc.querySelector('.curve-node title'));

  click(byLabel('The Circuit'));
  await wait(120);
  check('Circuit tab: hub renders with I AM', doc.querySelector('.circuit-hub-text').textContent === 'I AM');
  check('Circuit tab: 8 node groups', doc.querySelectorAll('.circuit-node-group').length === 8);
  check('Circuit tab: stats show 0 / 8', doc.querySelector('.circuit-stats').textContent.includes('0 / 8'));

  click(byLabel('The Vault'));
  await wait(120);
  check('Vault tab: 5 meditation cards', doc.querySelectorAll('.med-card').length === 5);
  check('Vault tab: toggles render', doc.querySelectorAll('.med-toggle').length === 2);

  click(byLabel('Wiring Protocol'));
  await wait(120);
  check('Protocol tab: 8 rep rows', doc.querySelectorAll('.rep-row').length === 8);
  check('Protocol tab: weekly review renders', !!doc.querySelector('.wr-stats'));
  check('Protocol tab: 5 accordion sections', doc.querySelectorAll('.proto-section').length === 5);

  console.log('\n--- Interaction + real IndexedDB persistence ---');
  // Toggle a milestone
  click(byLabel('The Curve'));
  await wait(120);
  click(doc.querySelector('.milestone-check'));
  await wait(120);
  check('milestone marked completed', doc.querySelector('.milestone-row').classList.contains('completed'));
  check('curve stats update to 1 / 8', doc.querySelector('.curve-stats').textContent.includes('1 / 8'));

  // Close a session with a tomorrow-note
  click(byLabel('The Desk'));
  await wait(120);
  const sInput = doc.querySelector('.session-input-row input');
  const tInput = doc.querySelector('.session-tomorrow-input');
  setReactValue(win, sInput, 'Waited for the A+ setup');
  setReactValue(win, tInput, 'Watch stop-widening tomorrow');
  await wait(60);
  click(doc.querySelector('.session-input-row .primary-btn'));
  await wait(150);
  check('session closed green', !!doc.querySelector('.session-check'));
  check('tomorrow-note recap shows', !!doc.querySelector('.session-tomorrow-recap'));

  // Auto-sync: closing the session should have checked p7 and p8
  click(byLabel('Wiring Protocol'));
  await wait(120);
  const repRows = [...doc.querySelectorAll('.rep-row')];
  const doneCount = repRows.filter((r) => r.classList.contains('done')).length;
  check('two reps auto-checked by closing session (p7 + p8)', doneCount === 2);
  check('auto-logged tag rendered', !!doc.querySelector('.rep-auto-tag'));

  // Add gratitude
  click(byLabel('The Desk'));
  await wait(120);
  const gInput = doc.querySelector('.gratitude-input-row input');
  setReactValue(win, gInput, 'Funded account still growing');
  await wait(40);
  click(doc.querySelector('.gratitude-input-row .primary-btn'));
  await wait(120);
  check('gratitude item added', doc.querySelectorAll('.gratitude-item').length === 1);

  // Wait for debounced Dexie writes to flush
  await wait(1200);

  console.log('\n--- Simulated reload (fresh window, same IndexedDB) ---');
  const dom2 = await makeApp();
  const doc2 = dom2.window.document;
  const win2 = dom2.window;
  function click2(el) { el.dispatchEvent(new win2.MouseEvent('click', { bubbles: true })); }
  const tabs2 = [...doc2.querySelectorAll('.tab-btn')];
  const byLabel2 = (t) => tabs2.find((b) => b.textContent === t);

  click2(byLabel2('The Curve'));
  await wait(150);
  check('reload: milestone still completed', doc2.querySelector('.milestone-row').classList.contains('completed'));

  click2(byLabel2('The Desk'));
  await wait(150);
  check('reload: session still closed green', !!doc2.querySelector('.session-check'));
  check('reload: gratitude entry persisted', doc2.querySelectorAll('.gratitude-item').length === 1);

  click2(byLabel2('Wiring Protocol'));
  await wait(150);
  const doneAfterReload = [...doc2.querySelectorAll('.rep-row')].filter((r) => r.classList.contains('done')).length;
  check('reload: auto-checked reps persisted', doneAfterReload === 2);

  console.log('\n=== TOTAL FAILURES:', failures, '===');
  process.exit(failures === 0 ? 0 : 1);
}

run().catch((e) => { console.error('TEST ERROR:', e); process.exit(1); });
