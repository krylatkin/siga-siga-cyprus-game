const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { parseArgs } = require('node:util');
const vm = require('node:vm');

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

async function evaluateModule(context) {
  async function loadModule(filename) {
    let source = fs.readFileSync(filename, 'utf8');
    if (filename.endsWith('.mts')) {
      const { transformWithOxc } = await import('vite');
      source = (await transformWithOxc(source, filename)).code;
    }
    return new vm.SourceTextModule(source, { context, identifier: filename });
  }

  const module = await loadModule(path.join(dir, entry[1]));
  await module.link((specifier, referencingModule) => {
    assert.match(specifier, /^\.\.?\//, 'Expected a relative browser import');
    return loadModule(path.resolve(path.dirname(referencingModule.identifier), specifier));
  });
  await module.evaluate();
}

function createDocument() {
  const elements = new Map();
  function element() {
    let markup = '';
    const ids = new Set();
    const attributes = new Map();
    const events = new EventTarget();
    return {
      style: { setProperty() {} }, dataset: {}, open: false, value: '',
      classList: { add() {}, remove() {}, toggle() {} },
      append() {}, remove() {},
      setAttribute(name, value) { attributes.set(name, String(value)); },
      getAttribute(name) { return attributes.get(name) ?? null; },
      addEventListener: events.addEventListener.bind(events),
      getBoundingClientRect: () => ({ top: 0, width: 0, height: 0 }),
      querySelector(selector) {
        const id = selector.slice(1);
        return ids.has(id) ? elements.get(id) : null;
      },
      querySelectorAll: () => [],
      showModal() { this.open = true; },
      close() {
        this.open = false;
        events.dispatchEvent(new Event('close'));
      },
      get innerHTML() { return markup; },
      set innerHTML(value) {
        // Replacing a panel also discards its old buttons and their handlers.
        for (const id of ids) elements.delete(id);
        ids.clear();
        markup = value;
        for (const [tag, name, id] of value.matchAll(/<(\w+)\b[^>]*\sid\s*=\s*["']([^"']+)["'][^>]*>/gi)) {
          ids.add(id);
          const child = element();
          child.tagName = name.toUpperCase();
          child.disabled = /\sdisabled\b/.test(tag);
          elements.set(id, child);
        }
      }
    };
  }
  const body = element();
  body.innerHTML = html;
  return {
    body, documentElement: element(), createElement: element, addEventListener() {},
    getElementById: id => elements.get(id) ?? null,
    querySelector: selector => elements.get(selector.slice(1)) ?? null,
    querySelectorAll: () => []
  };
}

// A reload shares only the supplied storage. Simulations skip startup and rendering.
async function loadAdapter({ storage = new Map(), math = Math, start = true, reducedMotion = false } = {}) {
  const document = createDocument();
  const timers = new Set();
  const timerStarts = [];
  const context = vm.createContext({
    console, Math: math, document,
    window: { innerHeight: 900, scrollY: 0, addEventListener() {} },
    matchMedia: query => ({ matches: reducedMotion && query === '(prefers-reduced-motion: reduce)', addEventListener() {} }),
    setTimeout(callback, delay) {
      const timer = { callback, delay };
      timers.add(timer);
      timerStarts.push(timer);
      return timer;
    },
    clearTimeout(timer) { timers.delete(timer); },
    localStorage: {
      getItem: k => storage.get(k) ?? null,
      setItem: (k, value) => storage.set(k, value)
    },
    confirm() { throw new Error('Native confirm unavailable'); },
    alert() { throw new Error('Native alert unavailable'); }
  });
  await evaluateModule(context);
  for (const script of adapter) script.runInContext(context);
  if (start) {
    for (const script of startup) script.runInContext(context);
  } else {
    context.render = () => {};
  }
  return {
    ...vm.runInContext('({ engine, fresh, render, perform, manageAction, switchTheme, formatLog })', context),
    dev: context.window.SigaDeveloper, get: document.querySelector, storage, timers, timerStarts
  };
}

module.exports = { loadAdapter };
