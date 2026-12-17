import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const html = readFileSync(new URL('../ui/index.html', import.meta.url), 'utf8');

test('connector panel paints a spinner while its catalog or installed list loads', () => {
  assert.match(html, /\.loading-spinner\s*\{/);
  assert.match(html, /<main id="main"><div class="empty loading" role="status">/);
  assert.match(html, /function loadingViewHtml\(\)/);
  assert.equal(html.match(/main\.innerHTML = loadingViewHtml\(\);/g)?.length, 2);
});

test('connector panel inline script still compiles', () => {
  const script = html.match(/<script>([\s\S]*?)<\/script>/u)?.[1];
  assert.equal(typeof script, 'string');
  assert.doesNotThrow(() => new vm.Script(script));
});

test('connector panel initializes the host broadcast locale before seeding locale', () => {
  const declaration = html.indexOf("let hostBroadcastLocale = ''");
  const initial = html.indexOf('let ACTIVE_LOCALE = detectLocale()');
  assert.ok(declaration >= 0, 'ui/index.html lost the host locale broadcast store');
  assert.ok(initial >= 0, 'ui/index.html lost the load-time locale seed');
  assert.ok(declaration < initial, 'hostBroadcastLocale must be initialized before detectLocale(); framing without ?locale= otherwise aborts the whole panel with a TDZ ReferenceError');
});

/** Minimal browser globals for executing the inline panel script at load time. */
function createPanelSandbox() {
  const classList = () => ({
    add() {}, contains: () => false, remove() {}, replace() {}, toggle: () => false,
  });
  const makeElement = () => ({
    addEventListener() {}, append() {}, appendChild: (child) => child, blur() {}, checked: false,
    children: [], classList: classList(), click() {}, clientHeight: 100, clientWidth: 100, closest: () => null,
    contains: () => false, dataset: {}, disabled: false, focus() {}, getAttribute: () => null,
    getBoundingClientRect: () => ({ bottom: 100, height: 100, left: 0, right: 100, top: 0, width: 100 }),
    hasAttribute: () => false, hidden: false, href: '', innerHTML: '', insertAdjacentHTML() {}, matches: () => false,
    offsetHeight: 100, offsetWidth: 100, parentElement: { clientHeight: 100, clientWidth: 100 },
    querySelector: (selector) => document.querySelector(selector),
    querySelectorAll: (selector) => [document.querySelector(selector), makeElement()],
    remove() {}, removeAttribute() {}, removeEventListener() {}, replaceChildren() {}, replaceWith() {},
    scrollHeight: 100, scrollIntoView() {}, scrollLeft: 0, scrollTop: 0, scrollWidth: 100, setAttribute() {},
    style: new Proxy({}, { get: (target, prop) => (prop === 'setProperty' ? () => {} : (target[prop] ?? '')), set: (target, prop, value) => { target[prop] = value; return true; } }),
    textContent: '', title: '', value: '',
  });
  const elements = new Map();
  const query = (selector) => {
    if (!elements.has(selector)) elements.set(selector, makeElement());
    return elements.get(selector);
  };
  const document = {
    addEventListener() {}, body: makeElement(), cookie: '', createElement: () => makeElement(),
    documentElement: makeElement(), fonts: { ready: Promise.resolve() }, getElementById: query, head: makeElement(),
    querySelector: query, querySelectorAll: (selector) => [query(selector), makeElement()],
    removeEventListener() {}, title: '', visibilityState: 'visible',
  };
  const storage = { clear() {}, getItem: () => null, key: () => null, length: 0, removeItem() {}, setItem() {} };
  const sandbox = {
    AbortController, Event: class { constructor(type) { this.type = type; } },
    CustomEvent: class { constructor(type, init) { this.type = type; this.detail = init?.detail; } },
    addEventListener() {}, dispatchEvent() {},
    Headers, Request, Response, URL, URLSearchParams, atob, btoa, console, decodeURIComponent, document,
    encodeURIComponent, fetch: () => new Promise(() => {}), globalThis: null, history: { back() {}, pushState() {}, replaceState() {} },
    IntersectionObserver: class { disconnect() {} observe() {} unobserve() {} }, localStorage: storage,
    location: { assign() {}, hash: '', host: '127.0.0.1', href: 'http://127.0.0.1/mcp-connector/ui/', origin: 'http://127.0.0.1', pathname: '/mcp-connector/ui/', protocol: 'http:', reload() {}, replace() {}, search: '' },
    matchMedia: () => ({ addEventListener() {}, addListener() {}, matches: false, removeEventListener() {}, removeListener() {} }),
    MutationObserver: class { disconnect() {} observe() {} takeRecords() { return []; } },
    navigator: { clipboard: { writeText: async () => {} }, language: 'zh-CN', languages: ['zh-CN'], userAgent: 'node' },
    postMessage() {}, queueMicrotask() {}, removeEventListener() {}, requestAnimationFrame: () => 0,
    ResizeObserver: class { disconnect() {} observe() {} unobserve() {} }, scrollTo() {}, sessionStorage: storage,
    setInterval: () => 0, clearInterval() {}, setTimeout: () => 0, clearTimeout() {}, structuredClone,
  };
  sandbox.globalThis = sandbox;
  sandbox.window = sandbox;
  sandbox.self = sandbox;
  sandbox.parent = sandbox;
  return sandbox;
}

test('connector panel boots without ?locale= or host locale broadcast', () => {
  const script = html.match(/<script>([\s\S]*?)<\/script>/u)?.[1];
  assert.equal(typeof script, 'string');
  const sandbox = createPanelSandbox();
  assert.doesNotThrow(() => new vm.Script(script, { filename: 'ui/index.html' }).runInNewContext(sandbox),
    'the inline panel script must finish loading so the host toolbar protocol and market fetch run');
  assert.equal(sandbox.document.documentElement.lang, 'zh-CN');
});
