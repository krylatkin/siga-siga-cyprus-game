const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const dist = path.resolve(__dirname, '../../dist');
const html = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');
function script(name) {
  const filename = path.join(dist, name + '.js');
  return new vm.Script(fs.readFileSync(filename, 'utf8'), { filename });
}
const adapter = ['themes', 'engine', 'game'].map(script);
const startup = ['bootstrap', 'mobile', 'developer'].map(script);

function createDocument() {
  const elements = new Map();
  function element() {
    let markup = '';
    const ids = new Set();
    const events = new EventTarget();
    return {
      style: { setProperty() {} }, dataset: {}, open: false, value: '',
      classList: { add() {}, remove() {}, toggle() {} },
      append() {}, remove() {}, setAttribute() {},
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
