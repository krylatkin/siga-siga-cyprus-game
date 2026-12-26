const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { parseArgs } = require('node:util');
const vm = require('node:vm');

const { values } = parseArgs({ options: { dir: { type: 'string' } } });
const dir = values.dir ?? path.resolve(__dirname, '../../dist');
assert.ok(dir.trim(), 'Expected a directory after --dir');
const html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8').replace(/<!--[\s\S]*?-->/g, '');

// The VM models classic scripts loaded synchronously at the end of the page.
const tags = [...html.matchAll(/<script\b[\s\S]*?<\/script\s*>/gi)];
const files = tags.map(([tag]) => {
  const src = tag.match(/^<script\s+src\s*=\s*(["'])([^"']+)\1\s*>\s*<\/script\s*>$/i);
  assert.ok(src, 'Expected a plain external script in index.html: ' + tag);
  return src[2].replace(/^\.\//, '').split(/[?#]/)[0];
});
assert.deepEqual(files, ['themes.js', 'engine.js', 'game.js', 'bootstrap.js', 'mobile.js', 'developer.js'],
  'Unexpected script order in index.html');
const scripts = files.map(file => {
  const filename = path.join(dir, file);
  return new vm.Script(fs.readFileSync(filename, 'utf8'), { filename });
});
const startupIndex = files.indexOf('bootstrap.js');
const adapter = scripts.slice(0, startupIndex);
const startup = scripts.slice(startupIndex);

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
  body.innerHTML = html.slice(0, tags[startupIndex].index);
  return {
    body, documentElement: element(), createElement: element, addEventListener() {},
    getElementById: id => elements.get(id) ?? null,
    querySelector: selector => elements.get(selector.slice(1)) ?? null,
    querySelectorAll: () => []
  };
}

// A reload shares only the supplied storage. Simulations skip startup and rendering.
function loadAdapter({ storage = new Map(), math = Math, start = true } = {}) {
  const document = createDocument();
  const timers = new Set();
  const context = vm.createContext({
    console, Math: math, document,
    window: { innerHeight: 900, scrollY: 0, addEventListener() {} },
    matchMedia: () => ({ matches: false, addEventListener() {} }),
    setTimeout(callback, delay) {
      const timer = { callback, delay };
      timers.add(timer);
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
  for (const script of adapter) script.runInContext(context);
  if (start) {
    for (const script of startup) script.runInContext(context);
  } else {
    context.render = () => {};
  }
  return {
    ...vm.runInContext('({ engine, fresh, render, switchTheme, formatLog })', context),
    dev: context.window.SigaDeveloper, get: document.querySelector, storage, timers
  };
}

module.exports = { loadAdapter };
