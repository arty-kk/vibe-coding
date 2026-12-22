import assert from 'node:assert/strict';
import {test} from 'node:test';
import {Client, StreamableHTTPClientTransport} from '@modelcontextprotocol/client';
import library from '../generated/library.json' with {type:'json'};
import {listWorkflows, getWorkflow, libraryStatus} from '../library.js';
import {startServer} from '../dev.js';

test('the full index is complete, unique, compact and addressable by exact ID', () => {
  const index = listWorkflows();
  assert.equal(index.total, 260);
  assert.equal(index.total, libraryStatus().workflows);
  assert.equal(index.view, 'index');
  assert.equal(index.version, libraryStatus().version);
  assert.deepEqual(index.workflows.map(row => row.id), library.recipes.map(row => row.id));
  assert.equal(new Set(index.workflows.map(row => row.id)).size, index.total);
  assert.equal(new Set(index.workflows.map(row => row.when_to_use)).size, index.total);
  assert.ok(Buffer.byteLength(JSON.stringify(index)) < 36000);
  for (const row of index.workflows) {
    assert.deepEqual(Object.keys(row).sort(), ['id','mode','when_to_use']);
    assert.ok(row.when_to_use.trim().length && row.when_to_use.length <= 90);
    const loaded = getWorkflow({id:row.id});
    assert.equal(loaded.execution.current_step, row.id);
    assert.equal(loaded.workflow.mode, row.mode);
    assert.ok(loaded.files.length);
  }
});

test('each domain and mode returns precisely its slice, with no silent fallback', () => {
  const index = listWorkflows();
  for (const lang of ['en','ru','es','zh-CN']) {
    const domains = listWorkflows({view:'domains',language:lang});
    assert.equal(domains.total, 48);
    assert.ok(!domains.workflows);
    const seen = new Set();
    for (const d of domains.domains) {
      assert.ok(d.title && d.keywords.length);
      const subset = listWorkflows({skill:d.key});
      const details = listWorkflows({skill:d.key,view:'details',language:lang});
      assert.equal(subset.total, d.workflow_count);
      assert.deepEqual(subset.workflows.map(row => row.id), details.workflows.map(row => row.id));
      for (const row of details.workflows) {
        assert.equal(row.skill, d.key);
        assert.equal(row.title, library.locales[lang].titles[row.id]);
        assert.ok(row.purpose && row.keywords.length && row.when_to_use);
        assert.ok(!seen.has(row.id));
        seen.add(row.id);
      }
    }
    assert.equal(seen.size, index.total);
  }
  for (const mode of new Set(index.workflows.map(row => row.mode))) {
    assert.deepEqual(listWorkflows({mode}).workflows, index.workflows.filter(row => row.mode === mode));
  }
  assert.equal(listWorkflows({mode:'review',skill:'vibe-content'}).total, 0);
  assert.equal(listWorkflows({mode:'review',ids:['web-page-copy']}).total, 0);
});

for (const mode of ['legacy','auto']) {
  test(mode + ' MCP clients can list, compare and load real candidates without a user query', async () => {
    const server = await startServer();
    const client = new Client({name:'index-test',version:'1.9.0'},{versionNegotiation:{mode}});
    const call = args => client.callTool({name:'list_workflows',arguments:args});
    try {
      await client.connect(new StreamableHTTPClientTransport(new URL('http://127.0.0.1:'+server.address().port+'/mcp')));
      const root = await call({});
      assert.ok(!root.isError);
      assert.deepEqual(root.structuredContent, listWorkflows());
      const lines = root.content[0].text.split('\n');
      assert.equal(lines.length, 262);
      assert.ok(Buffer.byteLength(root.content[0].text) < 25000);
      for (const [i, row] of root.structuredContent.workflows.entries()) {
        assert.deepEqual(lines[i+1].split(' | '), [row.id, row.mode, row.when_to_use]);
      }
      const domains = await call({view:'domains'});
      const skill = domains.structuredContent.domains.find(d => d.key === 'vibe-content').key;
      const scoped = await call({skill, mode:'plan'});
      assert.ok(scoped.structuredContent.workflows.some(row => row.id === 'web-page-copy'));
      const ids = ['web-page-copy','product-landing-copy-audit'];
      const comparison = await call({view:'details', ids:[...ids,ids[0]], language:'ru'});
      assert.deepEqual(comparison.structuredContent.workflows.map(row => row.id),ids);
      const chosen = comparison.structuredContent.workflows.find(row => row.mode === 'plan');
      const loaded = await client.callTool({name:'get_workflow',arguments:{id:chosen.id,response_format:'workflow'}});
      assert.equal(loaded.structuredContent.execution.current_step, 'web-page-copy');
      for (const args of [{view:'details'},{view:'domains',skill},{view:'domains',ids},
        {ids:['unknown-workflow']},{ids:['../private']},{ids:[]},{ids:Array(9).fill(ids[0])},
        {query:'private words'},{mode:'unknown'},{skill:'fake-domain'}]) {
        const error = await call(args);
        assert.equal(error.isError, true, JSON.stringify(args));
      }
    } finally {await client.close(); server.closeAllConnections(); await new Promise(resolve=>server.close(resolve));}
  });
}
