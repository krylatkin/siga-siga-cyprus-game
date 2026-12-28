const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { parseArgs } = require('node:util');
const vm = require('node:vm');
const { JSDOM } = require('jsdom');

const { values } = parseArgs({ options: { dir: { type: 'string' } } });
const dir = path.resolve(values.dir ?? path.join(__dirname, '../../src'));
assert.ok(values.dir === undefined || values.dir.trim(), 'Expected a directory after --dir');
const html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8').replace(/<!--[\s\S]*?-->/g, '');

// The module in the head runs before the deferred Classic scripts.
const tags = [...html.matchAll(/<script\b[\s\S]*?<\/script\s*>/gi)].map(([tag]) => tag);
const entry = tags.shift()?.match(/^<script\s+type="module"(?:\s+crossorigin)?\s+src="\.\/([^"]+)"\s*>\s*<\/script\s*>$/i);
assert.ok(entry, 'Expected the engine module before the Classic scripts');
assert.match(entry[1], /^(?:engine-browser\.mjs|assets\/index-[\w-]+\.js)$/);
const files = tags.map(tag => {
  const src = tag.match(/^<script\s+defer\s+src="(?:\.\/)?([\w-]+\.js)(?:[?#][^"]*)?"\s*>\s*<\/script\s*>$/i);
  assert.ok(src, 'Expected a deferred Classic script in index.html: ' + tag);
  return src[1];
});
assert.deepEqual(files, ['themes.js', 'game.js', 'bootstrap.js', 'mobile.js', 'developer.js'],
  'Unexpected script order in index.html');
const scripts = files.map(file => {
  const filename = path.join(dir, file);
  return new vm.Script(fs.readFileSync(filename, 'utf8'), { filename });
});
const startupIndex = files.indexOf('bootstrap.js');
const adapter = scripts.slice(0, startupIndex);
const startup = scripts.slice(startupIndex);

let entrySource;

async function compileEntry() {
  const filename = path.join(dir, entry[1]);
  if (!filename.endsWith('.mjs')) return fs.readFileSync(filename, 'utf8');

  // Bundle the source entry in memory so the VM can run the browser versions of React and React DOM.
  const { build } = await import('vite');
  const { output } = await build({
    configFile: false,
    root: dir,
    logLevel: 'error',
    build: { write: false, minify: false, rolldownOptions: { input: filename } }
  });
  const chunks = output.filter(file => file.type === 'chunk' && file.isEntry);
  assert.equal(chunks.length, 1, 'Expected one browser module');
  return chunks[0].code;
}

async function evaluateModule(context) {
  const source = await (entrySource ??= compileEntry());
  const module = new vm.SourceTextModule(source, { context, identifier: path.join(dir, entry[1]) });
  await module.link(specifier => assert.fail('Unexpected browser import: ' + specifier));
  await module.evaluate();
}

// A reload shares only the supplied storage. Simulations skip startup and rendering.
async function loadAdapter({ storage = new Map(), math = Math, start = true, menu = false, reducedMotion = false, languages = ['ru-RU'], storageBlocked = false } = {}) {
  const dom = new JSDOM(html, { runScripts: 'outside-only' });
  const { window } = dom;
  const { document } = window;
  const context = dom.getInternalVMContext();
  const dialog = window.HTMLDialogElement.prototype;
  dialog.showModal = function () { this.open = true; };
  dialog.close = function () {
    this.open = false;
    this.dispatchEvent(new window.Event('close'));
  };
  const timers = new Set();
  const timerStarts = [];
  Object.assign(window, {
    Math: math,
    // React's scheduler uses Node's queue, separate from the game's tracked timers.
    setImmediate,
    matchMedia: query => ({ matches: reducedMotion && query === '(prefers-reduced-motion: reduce)', addEventListener() {} }),
    setTimeout(callback, delay) {
      const timer = { callback, delay };
      timers.add(timer);
      timerStarts.push(timer);
      return timer;
    },
    clearTimeout(timer) { timers.delete(timer); },
    confirm() { throw new Error('Native confirm unavailable'); },
    alert() { throw new Error('Native alert unavailable'); }
  });
  if (languages) Object.defineProperty(window.navigator, 'languages', { value: languages });
  Object.defineProperty(window, 'localStorage', {
    get() {
      if (storageBlocked) throw new window.DOMException('Storage blocked', 'SecurityError');
      return {
        getItem: key => storage.get(key) ?? null,
        setItem: (key, value) => storage.set(key, value),
        removeItem: key => storage.delete(key)
      };
    }
  });
  await evaluateModule(context);
  for (const script of adapter) script.runInContext(context);
  if (start) {
    for (const script of startup) script.runInContext(context);
    // Existing game scenarios start after the player selects Continue or New game.
    if (!menu) document.querySelector('#resumeGame, #menuNew').click();
  } else {
    context.render = () => {};
  }
  const get = document.querySelector.bind(document);
  async function changeControl(selector, value) {
    const control = get(selector);
    // Use the browser setter so React observes the edit when it receives the DOM event.
    Object.getOwnPropertyDescriptor(Object.getPrototypeOf(control), 'value').set.call(control, String(value));
    control.dispatchEvent(new window.Event(control.matches('input') ? 'input' : 'change', { bubbles: true }));
    await new Promise(setImmediate);
  }
  return {
    ...vm.runInContext('({ engine, fresh, render, dispatch: session.dispatch, perform: (fn, roll) => perform(() => { if (fn() !== false) session.save(); }, roll), switchTheme })', context),
    dev: context.window.SigaDeveloper, get, changeControl, storage, timers, timerStarts
  };
}

module.exports = { loadAdapter };
