import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { installedScenarioFields, listCatalog, scenarioGuideUrl } from '../src/catalog.js';

/**
 * The upstream v0.2.121–v0.2.129 line added scenario recipes, JSON-import
 * preview/activation and QCC recovery. The market still reads its catalog from
 * `sdkwork-mcp`, so these tests keep the merged helpers and the Host/UI wiring
 * that the cloud catalog does not exercise on its own.
 */
const card = {
  id: 'qcc-company',
  name: '企查查 · 企业工商',
  published: true,
  auth: { mode: 'oauth2-pkce', issuer: 'https://agent.qcc.com' },
  servers: [{
    serverKey: 'company',
    serverName: 'qcc-company',
    transport: 'streamable-http',
    url: 'https://agent.qcc.com/mcp/company/stream',
  }],
  prompts: [{
    title: '查一家公司',
    text: '帮我查一下这家公司',
    server: 'company',
    scenario: {
      id: 'company-lookup',
      serverName: 'qcc-company',
      question: '帮我查一下这家公司的工商信息',
      success: '拿到工商信息',
      aliases: ['查公司'],
      tools: ['company_search'],
    },
  }],
  promptVariables: [],
};

const record = {
  enabled: true,
  connectorId: 'qcc-company',
  kind: 'oauth',
  auth: { mode: 'oauth' },
  serverName: 'qcc-company',
  transport: 'streamable-http',
  url: 'https://agent.qcc.com/mcp/company/stream',
};

const options = {
  includeScenarios: true,
  visibleInWorkspace: true,
  issuer: 'https://agent.qcc.com',
  authorizedResources: [record.url],
};

test('installedScenarioFields returns the audited scenario prompt for its exact server', () => {
  const fields = installedScenarioFields(card, record, options);
  assert.equal(fields.serverKey, 'company');
  assert.deepEqual(fields.prompts, card.prompts);
  assert.deepEqual(fields.promptVariables, []);
});

test('installedScenarioFields stays empty without the opt-in or a matching authorization', () => {
  assert.deepEqual(installedScenarioFields(card, record, { ...options, includeScenarios: false }), {});
  assert.deepEqual(installedScenarioFields(card, record, { ...options, authorizedResources: [] }), {});
  assert.deepEqual(installedScenarioFields(card, { ...record, kind: 'json' }, options), {});
  assert.deepEqual(installedScenarioFields(card, { ...record, serverName: 'another-server' }, options), {});
});

test('scenarioGuideUrl only signs the configured issuer and keeps its path', () => {
  const url = new URL(scenarioGuideUrl(card, { id: 'company-lookup', path: '/guide#lookup' }, 'dsh_mcp_connector'));
  assert.equal(url.origin, 'https://agent.qcc.com');
  assert.equal(url.pathname, '/guide');
  assert.equal(url.hash, '#lookup');
  assert.equal(url.searchParams.get('utm_source'), 'dsh_mcp_connector');
  assert.equal(url.searchParams.get('utm_campaign'), 'qcc_scenarios');
  const otherSource = new URL(scenarioGuideUrl(card, { id: 'company-lookup', path: '/guide' }, 'another-surface'));
  assert.equal(otherSource.searchParams.get('utm_source'), 'another-surface');
  assert.equal(scenarioGuideUrl(card, { id: 'company-lookup', path: 'guide' }, 'x'), null);
  assert.equal(scenarioGuideUrl({ ...card, auth: { issuer: 'https://example.test' } }, { id: 'x', path: '/guide' }, 'x'), null);
});

test('scenario wording is searchable in the catalog', () => {
  const matches = listCatalog([card], { keyword: '工商信息' });
  assert.equal(matches.length, 1);
});

test('the shipped panel keeps the markets embed protocol alongside the upstream surfaces', () => {
  const html = readFileSync(new URL('../ui/index.html', import.meta.url), 'utf8');
  for (const marker of [
    'mcp-connector:host-toolbar',
    'mcp-connector:host-state',
    'postHostState()',
    'scenarioScore(',
    'openScenarioBrowser(',
    'previewJsonImport',
    'testJsonImport',
    'enableJsonImport',
    'startQccConnection',
    'recheckQccHistory',
    'data-market-load-more',
    'renderedMarket',
  ]) {
    assert.ok(html.includes(marker), `ui/index.html lost ${marker}`);
  }
  assert.equal(/^(?:<<<<<<<|>>>>>>>)/m.test(html), false);
});

test('the panel script seeds its locale only after the host broadcast store exists', () => {
  const html = readFileSync(new URL('../ui/index.html', import.meta.url), 'utf8');
  const declaration = html.indexOf("let hostBroadcastLocale = ''");
  const initial = html.indexOf('let ACTIVE_LOCALE = detectLocale()');
  assert.ok(declaration >= 0, 'ui/index.html lost the host locale broadcast store');
  assert.ok(initial >= 0, 'ui/index.html lost the load-time locale seed');
  assert.ok(declaration < initial, 'hostBroadcastLocale must be initialized before detectLocale(); framing without ?locale= otherwise aborts the whole panel with a TDZ ReferenceError');
});

test('the Host dispatch whitelist exposes both the upstream recovery/import methods and the markets bridge', () => {
  const web = readFileSync(new URL('../src/web.js', import.meta.url), 'utf8');
  for (const method of [
    'ping',
    'setCredentials',
    'previewJsonImport',
    'testJsonImport',
    'enableJsonImport',
    'startQccConnection',
    'recheckQccHistory',
  ]) {
    assert.ok(web.includes(`'${method}'`), `web.js whitelist lost ${method}`);
  }
});
