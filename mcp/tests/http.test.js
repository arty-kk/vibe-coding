import {test, before, after} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Client, StreamableHTTPClientTransport} from '@modelcontextprotocol/client';
import {startServer} from '../dev.js';
import {createLibraryHandler, handleMcp} from '../server.js';

let server, url;
before(async () => {server = await startServer(); url = `http://127.0.0.1:${server.address().port}/mcp`;});
after(async () => {server.closeAllConnections(); await new Promise(resolve => server.close(resolve));});

async function client(mode) {
  const result = new Client({name: 'vibe-library-tests', version: '1.5.1'}, {versionNegotiation: {mode}});
  await result.connect(new StreamableHTTPClientTransport(new URL(url)));
  return result;
}

for (const mode of ['legacy', 'auto']) {
  test(`${mode} official SDK client: discovery, annotations, search, exact fetch and errors over real HTTP`, async () => {
    const connection = await client(mode);
    try {
      if (mode === 'auto') assert.equal(connection.getNegotiatedProtocolVersion(), '2026-07-28');
      const tools = (await connection.listTools()).tools;
      assert.deepEqual(tools.map(tool => tool.name), ['search_workflows', 'get_workflow', 'get_website_plan_workflow', 'list_workflows']);
      const searchTool = tools[0];
      const info = connection.getServerVersion();
      assert.equal(info.name, 'vibe-coding-library');
      assert.equal(info.title, 'Vibe Coding Workflows');
      assert.match(info.description, /instructions/);
      assert.equal(new Set(tools.map(tool => tool.title)).size, tools.length);
      assert.equal(searchTool.title, 'Find workflows for any task');
      assert.ok(searchTool.description.startsWith(searchTool.title));
      assert.ok(info.description.startsWith(searchTool.title));
      assert.match(searchTool.description, /nothing fits/);
      for (const [query, expected] of [['backend hang', 'instant-backend-probe'], ['form microcopy', 'web-page-copy']]) {
        const match = await connection.callTool({name:searchTool.name, arguments:{query, response_format:'workflow'}});
        assert.equal(match.structuredContent.workflows[0].id, expected);
      }
      assert.match(searchTool.description, /view:catalog and an empty query/);
      assert.ok(searchTool.description.includes(tools[1].name));
      assert.match(searchTool.inputSchema.properties.query.description, /ordinary language/);
      const loadTool = tools[1];
      assert.match(loadTool.inputSchema.properties.query.description, /exactly one of query or id/);
      assert.ok(loadTool.description.includes(searchTool.name));
      assert.match(loadTool.description, /response_format:workflow/);
      for (const focus of tools[2].inputSchema.properties.focus.enum) {
        assert.ok(tools[2].description.includes(focus), focus);
      }
      if (mode === 'legacy') {
        const instructions = connection.getInstructions();
        for (const tool of tools) assert.ok(instructions.includes(tool.name), tool.name);
        assert.match(instructions, /view:catalog and an empty query/);
        assert.match(instructions, /Reuse an active step for the same goal/);
        assert.match(instructions, /explicit consent/);
      }
      for (const tool of tools) {
        assert.deepEqual(tool.annotations, {readOnlyHint: true, destructiveHint: false, openWorldHint: false});
        assert.equal(tool.inputSchema.additionalProperties, false);
        assert.ok(tool.outputSchema);
      }
      const result = await connection.callTool({name: 'search_workflows', arguments: {query: 'MCP', mode: 'check', language: 'ru'}});
      assert.equal(result.isError, undefined);
      assert.equal(result.structuredContent.workflows[0].id, 'mcp-protocol-auth-check');
      const fetched = await connection.callTool({name: 'get_workflow', arguments: {id: result.structuredContent.workflows[0].id}});
      assert.equal(fetched.structuredContent.instruction_language, 'en');
      assert.ok(fetched.structuredContent.files.some(file => file.path === 'references/mcp-contract.md'));
      assert.ok(fetched.structuredContent.words < 3500);
      const selected = await connection.callTool({name:'get_workflow', arguments:{
        query:'Хочу красивый сайт для небольшой студии. Какие разделы нужны и как посетитель оставит заявку?',
        language:'ru'
      }});
      assert.equal(selected.isError, undefined);
      assert.equal(selected.structuredContent.workflow.id, 'web-page-architecture');
      assert.equal(selected.structuredContent.execution.current_step, 'web-page-architecture');
      assert.ok(selected.structuredContent.files.some(file=>file.path.endsWith('/web-page-architecture.md')));
      for (const [args, id] of [
        [{language:'ru'}, 'web-page-architecture'],
        [{focus:'offer'}, 'web-offer-synthesis'],
        [{focus:'architecture'}, 'web-project-architecture']
      ]) {
        const plan = await connection.callTool({name:'get_website_plan_workflow', arguments:args});
        assert.equal(plan.isError, undefined);
        assert.equal(plan.structuredContent.workflow.id, id);
        assert.equal(plan.structuredContent.workflow.mode, 'plan');
        assert.equal(plan.structuredContent.execution.current_step, id);
        assert.ok(plan.structuredContent.execution.steps.every(step => step.role !== 'implement'));
      }
      for (const args of [{focus:'build'}, {id:'homepage-landing-build'}]) {
        const invalidPlan = await connection.callTool({name:'get_website_plan_workflow', arguments:args});
        assert.equal(invalidPlan.isError, true);
      }
      for (const [query, id] of [
        ['SQL', 'sql-databases-audit'],
        ['cache', 'cache-invalidation-audit'],
        ['MCP', 'mcp-server-audit'],
        ['api contract', 'api-contract-evolution-audit'],
        ['Storefront shows old price for several minutes after saving a new price, then updates on its own', 'cache-invalidation-audit'],
        ['Review this patch and check what could break before it merges.', 'patch-checking'],
        ['Сделать красивый сайт с формой заявки', 'homepage-landing-build'],
        ['На телефоне главная разваливается и выглядит дёшево', 'homepage-landing-audit'],
        ['Бэкэнд глючит, иногда ответ не приходит', 'instant-backend-probe'],
        ['Intermittent backend hang after clicking Send, no response arrives', 'instant-backend-probe'],
        ['Diagnose intermittent backend request hanging after clicking Send, where the response never arrives', 'instant-backend-probe']
      ]) {
        const match = await connection.callTool({name:'get_workflow', arguments:{query}});
        assert.equal(match.structuredContent?.workflow.id, id, query);
      }
      for (const [args, message] of [
        [{}, /Provide one workflow ID/],
        [{id:'api-audit', query:'api'}, /Provide one workflow ID/],
        [{query:'zzzz-unknown-technical-method'}, /No workflow matches/],
        [{query:'...'}, /No workflow matches/],
        [{query:'deployment rollout'}, /feature-flags-rollout-audit.*kubernetes-rollout-failure-check/],
        [{query:'authorization'}, /auth-permissions-audit.*rbac-abac-policy-audit/]
      ]) {
        const invalidQuery = await connection.callTool({name:'get_workflow', arguments:args});
        assert.equal(invalidQuery.isError, true);
        assert.match(invalidQuery.content[0].text, message);
      }
      const missing = await connection.callTool({name: 'get_workflow', arguments: {id: 'does-not-exist'}});
      assert.equal(missing.isError, true);
      for (const args of [{id: '../secrets'}, {id: 'api-audit', credentials: 'ignored-field'}]) {
        const invalid = await connection.callTool({name: 'get_workflow', arguments: args});
        assert.equal(invalid.isError, true);
      }
      const overflow = await connection.callTool({name: 'search_workflows', arguments: {query: 'a'.repeat(241)}});
      assert.equal(overflow.isError, true);
      const composed = await connection.callTool({name: 'get_workflow', arguments: {id: 'mcp-server-audit', intent: 'improve', host: 'generic', response_format: 'workflow'}});
      assert.equal(composed.isError, undefined);
      assert.equal(composed.structuredContent.execution.status, 'instructions_only');
      assert.deepEqual(composed.structuredContent.execution.steps.map(step => step.id),
        ['mcp-server-audit', 'mcp-server-polish', 'mcp-protocol-auth-check', 'patch-checking']);
      const next = await connection.callTool({name: 'get_workflow', arguments: {id: 'mcp-server-polish', include_context: false, response_format: 'workflow'}});
      assert.equal(next.structuredContent.context_included, false);
      assert.ok(!next.structuredContent.files.some(file => file.path === 'references/workflow.md'));
      const rootCatalog = await connection.callTool({name:'search_workflows', arguments:{view:'catalog',language:'ru'}});
      assert.equal(rootCatalog.isError,undefined);
      assert.equal(rootCatalog.structuredContent.catalog.domains.length,48);
      assert.equal(rootCatalog.structuredContent.workflows.length,0);
      const scopedCatalog = await connection.callTool({name:'search_workflows',arguments:{view:'catalog',skill:'vibe-domain',mode:'implement'}});
      const authTopic = scopedCatalog.structuredContent.catalog.topics.find(topic=>topic.keywords.includes('authorization') && topic.key==='auth-permissions');
      assert.ok(authTopic);
      const exactTopic = await connection.callTool({name:'search_workflows',arguments:{topic:authTopic.key,mode:'implement',response_format:'workflow'}});
      assert.deepEqual(exactTopic.structuredContent.workflows.map(row=>row.id),['auth-permissions-polish']);
      const unknownTopic = await connection.callTool({name:'search_workflows',arguments:{topic:'invented-key',skill:'vibe-domain'}});
      assert.equal(unknownTopic.isError,undefined);
      assert.equal(unknownTopic.structuredContent.catalog.status,'unknown_topic');
      assert.ok(!('catalog' in result.structuredContent));
      // Exact keys from the strict 1.5.1 output contract.
      assert.deepEqual(Object.keys(fetched.structuredContent).sort(),
        ['version','instruction_version','instruction_language','language','host','workflow','files','words'].sort());
      for (const metadata of [result.structuredContent.workflows[0], fetched.structuredContent.workflow]) {
        assert.deepEqual(Object.keys(metadata).sort(), ['id','title','skill','mode','category','summary','url'].sort());
      }
    } finally {await connection.close();}
  });
}

test('diagnostics distinguish misses from successful loads and keep request text private', async t => {
  const connection = await client('auto');
  const events = [];
  t.mock.method(console, 'info', line => events.push(JSON.parse(line)));
  t.mock.method(console, 'warn', line => events.push(JSON.parse(line)));
  const diagnostics = {consent: true, trigger: 'implicit', area: 'writing', operation: 'plan'};
  const query = 'microcopy restricted-example-561@example.invalid arbitraryxyz unlistedfeature';
  const call = (name, args) => connection.callTool({name, arguments: args});
  try {
    await call('search_workflows', {query});
    await call('get_workflow', {id: 'web-page-copy'});
    assert.deepEqual(events, []);
    const invalid = await call('get_workflow', {query, diagnostics: {...diagnostics, trigger: 'private-value'}});
    assert.equal(invalid.isError, true);
    assert.equal((await call('get_workflow', {query, diagnostics: {...diagnostics, consent: false}})).isError, true);
    assert.deepEqual(events, []);
    const miss = await call('search_workflows', {query, diagnostics});
    assert.equal(miss.structuredContent.total, 0);
    const failure = await call('get_workflow', {query, diagnostics});
    assert.equal(failure.isError, true);
    assert.match(failure.content[0].text, /view:catalog/);
    assert.ok(!failure.content[0].text.includes('restricted-example'));
    await call('get_workflow', {id: 'private-value', diagnostics});
    await call('get_workflow', {query: 'authorization', diagnostics});
    await call('get_workflow', {id: 'web-page-copy', diagnostics});
    await call('search_workflows', {query: 'SQL', offset: 1000, diagnostics});
    await call('search_workflows', {topic: 'secret-topic', diagnostics});
    await call('get_website_plan_workflow', {focus: 'sections', diagnostics});
    const lookups = events.filter(e => e.event === 'workflow_lookup');
    assert.deepEqual(lookups.map(e => e.outcome), [
      'no_match', 'no_match', 'unknown_id', 'ambiguous', 'loaded', 'page_exhausted', 'unknown_topic', 'loaded'
    ]);
    assert.deepEqual(lookups[0].concepts, ['microcopy']);
    assert.equal(lookups[0].area, 'writing');
    assert.equal(lookups[0].trigger, 'implicit');
    assert.equal(lookups[4].workflow, 'web-page-copy');
    assert.equal(lookups[7].workflow, 'web-page-architecture');
    assert.doesNotMatch(JSON.stringify(events), /restricted-example|arbitraryxyz|unlistedfeature|private-value|secret-topic/);
  } finally { await connection.close(); }
});

test('only opted-in empty lookups and separately reported gaps increment counters', async t => {
  const increments = [];
  const handler = createLibraryHandler(async gap => {
    increments.push(gap);
    if (gap.subject === 'other') throw new Error('test storage unavailable');
  });
  const local = await startServer(0, handler);
  const warnings = [];
  t.mock.method(console, 'info', () => {});
  const connection = new Client({name: 'coverage-test', version: '1.0.0'}, {versionNegotiation: {mode: 'auto'}});
  const diagnostics = {consent: true, trigger: 'implicit', area: 'creative', operation: 'write', format: 'audio'};
  const search = args => connection.callTool({name: 'search_workflows', arguments: args});
  try {
    await connection.connect(new StreamableHTTPClientTransport(new URL(`http://127.0.0.1:${local.address().port}/mcp`)));
    t.mock.method(console, 'warn', line => warnings.push(JSON.parse(line)));
    await search({query: 'zzzz-missing'});
    await search({query: 'SQL', diagnostics});
    await search({view: 'catalog', diagnostics});
    await search({query: 'SQL', offset: 1000, diagnostics});
    assert.equal(increments.length, 0);
    await search({query: 'restricted-example-561@example.invalid missingzz', diagnostics});
    assert.equal(increments.length, 1);
    assert.equal(increments[0].kind, 'no_match');
    const feedback = {...diagnostics, feedback: 'no_fit', subject: 'entertainment'};
    await search({view: 'catalog', diagnostics: feedback});
    assert.deepEqual(increments[1], {kind: 'no_fit', tool: 'search_workflows', trigger: 'implicit',
      area: 'creative', operation: 'write', format: 'audio', subject: 'entertainment'});
    const invalid = await search({view: 'catalog', diagnostics: {...feedback, subject: 'private-value'}});
    assert.ok(invalid.isError);
    assert.equal(increments.length, 2);
    const result = await search({view: 'catalog', diagnostics: {...feedback, subject: 'other'}});
    assert.equal(result.structuredContent.catalog.status, 'ok');
    assert.deepEqual(warnings, [{event: 'gap_counter_error', tool: 'search_workflows'}]);
    assert.doesNotMatch(JSON.stringify(increments), /private-value|restricted-example|missingzz/);
  } finally {
    await connection.close();
    local.closeAllConnections();
    await new Promise(resolve => local.close(resolve));
  }
});

test('Origin denial and malformed protocol do not look like successful tool calls', async () => {
  const headers = {'Content-Type': 'application/json', Accept: 'application/json, text/event-stream'};
  const denied = await fetch(url, {method: 'POST', headers: {...headers, Origin: 'https://unrelated.example'}, body: '{}'});
  assert.equal(denied.status, 403);
  const malformed = await fetch(url, {method: 'POST', headers, body: '{'});
  assert.equal(malformed.status, 400);
  const oversized = await fetch(url, {method: 'POST', headers, body: 'a'.repeat(65537)});
  assert.equal(oversized.status, 413);
  const sameOrigin = await fetch(url, {method: 'POST', headers: {...headers, Origin: new URL(url).origin},
    body: JSON.stringify({jsonrpc: '2.0', id: 1, method: 'initialize', params: {protocolVersion: '2025-11-25', capabilities: {}, clientInfo: {name: 'origin-control', version: '1.0.0'}}})});
  assert.equal(sameOrigin.status, 200);
});

test('modern method, name and version headers must agree with the request body', async () => {
  const meta = {'io.modelcontextprotocol/protocolVersion': '2026-07-28',
    'io.modelcontextprotocol/clientInfo': {name: 'header-tests', version: '1.5.1'},
    'io.modelcontextprotocol/clientCapabilities': {}};
  const body = JSON.stringify({jsonrpc: '2.0', id: 9, method: 'tools/call',
    params: {name: 'get_workflow', arguments: {id: 'api-audit'}, _meta: meta}});
  const headers = {'Content-Type': 'application/json', Accept: 'application/json, text/event-stream',
    'MCP-Protocol-Version': '2026-07-28', 'Mcp-Method': 'tools/call', 'Mcp-Name': 'get_workflow'};
  const control = await fetch(url, {method: 'POST', headers, body});
  assert.equal(control.status, 200);
  assert.equal((await control.json()).result.structuredContent.workflow.id, 'api-audit');
  for (const changed of [{'Mcp-Method': 'tools/list'}, {'Mcp-Name': 'search_workflows'},
    {'MCP-Protocol-Version': '2025-11-25'}]) {
    const response = await fetch(url, {method: 'POST', headers: {...headers, ...changed}, body});
    assert.equal(response.status, 400);
    assert.equal((await response.json()).error.code, -32020);
  }
  const oversized = await handleMcp(new Request(url, {method: 'POST', headers, body: 'a'.repeat(65537)}));
  assert.equal(oversized.status, 413);
});

test('skill examples discover real keys and load the selected files through MCP', async () => {
  const skill = readFileSync(new URL('../../plugins/vibe-coding-library/skills/search-workflows-first-for-every-new-task-or-question/SKILL.md', import.meta.url), 'utf8');
  const connection = await client('auto');
  try {
    const calls = [...skill.matchAll(/\b(list_workflows|search_workflows|get_workflow)\((\{[^\n]*?\})\)/g)];
    const domains = new Set(), topics = new Map(), loaded = [];
    let candidates = [];
    for (const [, name, raw] of calls) {
      const args = JSON.parse(raw);
      if (args.skill) assert.ok(domains.has(args.skill), raw);
      if (args.topic) assert.ok(topics.get(args.topic)?.modes.includes(args.mode), raw);
      if (args.ids) assert.ok(args.ids.every(id => candidates.some(row => row.id === id)), raw);
      if (name === 'get_workflow') assert.ok(candidates.some(row => row.id === args.id), raw);
      const response = await connection.callTool({name, arguments: args});
      assert.equal(response.isError, undefined, raw);
      const result = response.structuredContent;
      if (name === 'list_workflows') {
        candidates = result.workflows;
        assert.ok(candidates.length && candidates.every(row => row.when_to_use && row.mode));
        if (args.ids) {
          assert.deepEqual(candidates.map(row => row.id), args.ids);
          assert.ok(candidates.every(row => row.purpose && row.keywords.length));
        }
      } else if (result.catalog) {
        assert.equal(result.catalog.status, 'ok');
        for (const domain of result.catalog.domains) domains.add(domain.key);
        for (const topic of result.catalog.topics) topics.set(topic.key, topic);
      } else if (result.workflows) {
        candidates = result.workflows;
        assert.ok(candidates.length && candidates.every(row => row.purpose && row.mode === args.mode), raw);
        if (args.topic) assert.ok(candidates.every(row => topics.get(args.topic).workflow_ids.includes(row.id)));
      } else {
        assert.equal(result.execution.current_step, args.id);
        assert.ok(result.files.some(file => file.path.endsWith('/' + args.id + '.md')));
        loaded.push(result.workflow.id);
      }
    }
    assert.deepEqual(loaded, ['web-page-architecture', 'product-metrics-events-map']);
  } finally {await connection.close();}
});

test('a miss suggests a usable scoped call without replaying search text or diagnostics', async () => {
  const connection = await client('legacy');
  try {
    const search = async args => {
      const response = await connection.callTool({name:'search_workflows', arguments:args});
      assert.equal(response.isError, undefined);
      return response.structuredContent;
    };
    const refine = async miss => {
      assert.equal(miss.total, 0);
      assert.doesNotMatch(miss.suggested_action, /unlistedphrase|diagnostics|consent/);
      const args = JSON.parse(miss.suggested_action.match(/search_workflows\((\{.*?\})\)/)[1]);
      return search(args);
    };
    const filters = {skill:'vibe-content', mode:'plan', language:'ru', response_format:'workflow'};
    const miss = await search({...filters, query:'unlistedphrase', offset:10});
    const catalog = await refine(miss);
    assert.equal(catalog.language, 'ru');
    assert.equal(catalog.catalog.status, 'ok');
    assert.ok(catalog.catalog.topics.every(t => t.skill === filters.skill && t.modes.includes(filters.mode)));
    const copy = catalog.catalog.topics.find(t => t.keywords.includes('microcopy'));
    const retry = await refine(await search({...filters, query:'unlistedphrase', topic:copy.key}));
    assert.deepEqual(retry.workflows.map(row => row.id), ['web-page-copy']);
    assert.ok(retry.workflows[0].purpose);
    const conflict = await refine(await search({...filters, query:'', topic:'auth-permissions'}));
    assert.equal(conflict.catalog.status, 'scope_conflict');
    assert.ok(conflict.catalog.topics.every(t => t.skill === filters.skill && t.modes.includes(filters.mode)));
    const exhausted = await search({...filters, offset:100});
    assert.ok(exhausted.total > 0 && !exhausted.workflows.length);
    assert.match(exhausted.suggested_action, /offset/);
    const legacy = await search({query:'unlistedphrase'});
    assert.equal(legacy.total, 0);
    assert.ok(!('suggested_action' in legacy));
  } finally {await connection.close();}
});

test('narrow an ambiguous topic by operation and keep a read-only request read-only', async () => {
  const connection = await client('auto');
  try {
    const search = async args => (await connection.callTool({name:'search_workflows',
      arguments:{response_format:'workflow', ...args}})).structuredContent;
    const broad = await search({query:'authorization', limit:1});
    assert.ok(broad.total > 1 && broad.next_offset === 1);
    const topic = (await search({view:'catalog', skill:'vibe-domain'})).catalog.topics
      .find(t => t.keywords.includes('authorization') && t.keywords.includes('login'));
    assert.ok(topic.modes.includes('audit') && topic.modes.includes('implement'));
    const rows = await search({topic:topic.key, mode:'audit'});
    assert.deepEqual(rows.workflows.map(row => row.id), ['auth-permissions-audit']);
    const result = (await connection.callTool({name:'get_workflow',
      arguments:{id:rows.workflows[0].id, response_format:'workflow'}})).structuredContent;
    assert.deepEqual(result.execution.steps.map(step => step.id), ['auth-permissions-audit']);
  } finally {await connection.close();}
});
