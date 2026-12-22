import {createMcpHandler, McpServer} from '@modelcontextprotocol/server';
import * as z from 'zod/v4';
import {VERSION, LANGUAGES, MODES, SKILLS} from './metadata.js';
import {diagnostics, searchDiagnostics, lookup} from './diagnostics.js';

const annotations = {readOnlyHint: true, destructiveHint: false, openWorldHint: false};
const serverInfo = {
  name: 'vibe-coding-library',
  version: VERSION,
  title: 'Vibe Coding Workflows',
  description: 'Find workflows for any task. Search by the outcome you need, then load the matching instructions and checks.'
};
const instructions = [
  'Call list_workflows before answering or acting on a new task that benefits from instructions or checks, including short questions and edits to interface text. Choose locally from the complete index, even for an unfamiliar subject. Reuse an active step for the same goal.',
  'For conflicting results, trace their sources with mode:map before a broad audit. For a stalled operation use probe. For a patch use review. Load a matching ID with get_workflow or use get_website_plan_workflow for a selected website plan. If the list is unavailable, use search_workflows with view:catalog and an empty query. Skip unrelated methods. Keep private details local. Send diagnostics only with explicit consent.'
].join(' ');
const websitePlans = {
  sections: 'web-page-architecture',
  offer: 'web-offer-synthesis',
  architecture: 'web-project-architecture'
};
const language = z.enum(LANGUAGES).default('en').describe('Choose a language for titles and summaries. Read the technical instructions in English.');
const host = z.enum(['generic', 'codex', 'claude']).default('generic').describe('Choose codex or claude for optional client-specific guidance. Keep generic for any other agent.');
const workflow = z.object({id: z.string(), title: z.string(), skill: z.string(), mode: z.string(),
  category: z.string(), summary: z.string(), purpose: z.string().optional(), url: z.string()});
const responseFormat = z.enum(['workflow', 'legacy']).describe('Use workflow for purpose, match reasons and step outlines. Choose legacy for the original compact response.');
const catalog = z.object({
  level: z.enum(['domains', 'topics']), status: z.enum(['ok', 'unknown_topic', 'scope_conflict', 'empty_scope']),
  keyword_language: z.literal('en'),
  domains: z.array(z.object({key: z.string(), title: z.string(), keywords: z.array(z.string()),
    topic_count: z.number().int(), workflow_count: z.number().int()})),
  topics: z.array(z.object({key: z.string(), skill: z.string(), title: z.string(), keywords: z.array(z.string()),
    modes: z.array(z.string()), workflow_ids: z.array(z.string())}))
});
const execution = z.object({
  status: z.literal('instructions_only'), intent: z.enum(['requested', 'improve']), current_step: z.string(),
  steps: z.array(z.object({id: z.string(), role: z.string(), when: z.string(), handoff: z.array(z.string())})),
  transitions: z.array(z.object({from: z.string(), outcome: z.string(), to: z.string().nullable(), condition: z.string()})),
  completion: z.object({id: z.string(), clean_marker: z.string(), findings_marker: z.string(), blocked_marker: z.string(),
    recheck_marker: z.string(), no_patch_marker: z.string(), rule: z.string()}),
  resource_rule: z.string()
});
const workflowBundle = z.object({version: z.string(), instruction_version: z.string(),
  instruction_language: z.literal('en'), language: z.enum(LANGUAGES), host: z.enum(['generic', 'codex', 'claude']),
  context_included: z.boolean().optional(), workflow, execution: execution.optional(),
  files: z.array(z.object({path: z.string(), text: z.string(), sha256: z.string(), source_url: z.string()})),
  words: z.number().int()});

function output(value, format) {
  if (format !== 'workflow' && !value.catalog) {
    const metadata = row => ({id: row.id, title: row.title, skill: row.skill, mode: row.mode,
      category: row.category, summary: row.summary, url: row.url});
    value = value.workflows ? {
      version: value.version, instruction_version: value.instruction_version, language: value.language,
      total: value.total, next_offset: value.next_offset, workflows: value.workflows.map(metadata)
    } : {
      version: value.version, instruction_version: value.instruction_version,
      instruction_language: value.instruction_language, language: value.language, host: value.host,
      workflow: metadata(value.workflow), files: value.files, words: value.words
    };
  }
  return {structuredContent: value, content: [{type: 'text', text: JSON.stringify(value)}]};
}

export function buildServer(countGap) {
  const server = new McpServer(serverInfo, {
    capabilities: {tools: {}},
    instructions
  });
  server.registerTool('search_workflows', {
    title: 'Find workflows for any task',
    description: 'Find workflows for any task when you need ranked matches, topic filters or a fallback for list_workflows. Search with view:catalog and an empty query to keep the request local. Compare purpose and mode. On a miss, try a listed keyword or another relevant topic. Keep explicit filters. Load a matching ID with get_workflow. If nothing fits, continue normally.',
    inputSchema: z.object({
      query: z.string().max(240).default('').describe('Use ordinary language or an exact ID or title. Pair a public subject with a symptom or outcome, such as "form microcopy" or "backend hang". Leave empty for catalog and topic browsing. Never send the original message, code, credentials or private details.'),
      view: z.enum(['workflows', 'catalog']).default('workflows').describe('Choose catalog with an empty query for domains, then add skill for topics, keywords, modes and IDs. An empty workflows array is normal here. Switch to workflows for ranked results.'),
      skill: z.enum(SKILLS).optional().describe('Use an exact returned domain key, such as vibe-web-strategy for offers and page structure or vibe-landing for builds. Combine filters to narrow the result.'),
      topic: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(100).optional().describe('Copy catalog.topics[].key exactly. Keywords belong in query. Omit topic until known.'),
      mode: z.enum(MODES).optional().describe('Use a listed topic mode. Choose plan to design, map to trace, probe to diagnose one failure, audit to inspect, check to verify, review for a patch, implement for authorized changes, document for a reference or closure for completion. Omit when unsure.'),
      language, diagnostics: searchDiagnostics, response_format: responseFormat.default('legacy'),
      full_text: z.boolean().default(false).describe('Set true to search instruction bodies when catalog metadata is insufficient.'),
      limit: z.number().int().min(1).max(10).default(5).describe('Request up to ten results. Omit for five.'),
      offset: z.number().int().min(0).default(0).describe('Use next_offset for the same search only. Reset to zero after changing a query or filter.')
    }).strict(),
    outputSchema: z.object({version: z.string(), instruction_version: z.string(), language: z.enum(LANGUAGES),
      total: z.number().int(), next_offset: z.number().int().nullable(), suggested_action: z.string().optional(), catalog: catalog.optional(),
      workflows: z.array(workflow.extend({match: z.object({kind: z.enum(['browse', 'catalog', 'instruction_body', 'exact_id', 'exact_title', 'alias']), terms: z.array(z.string())}).optional()}))}),
    annotations, _meta: {securitySchemes: [{type: 'noauth'}]}
  }, async args => {
    const result = await lookup('search_workflows', args, library => library.searchWorkflows(args), countGap);
    return result.isError ? result : output(result, args.response_format);
  });
  server.registerTool('get_workflow', {
    title: 'Load instructions and checks for a selected task',
    description: 'Load the instructions and checks for one step of the current task. Pass the exact ID returned by list_workflows or search_workflows and response_format:workflow for steps and completion criteria. Use a short public query only when the ID is unknown. Resolve ambiguity through search. This tool returns guidance and makes no changes.',
    inputSchema: z.object({
      id: z.string().min(1).max(100).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).optional().describe('Pass a known workflow ID. Supply exactly one of id or query.'),
      query: z.string().trim().min(1).max(240).optional().describe('Describe one task or symptom in ordinary language. Keep the desired outcome and the distinguishing condition. Supply exactly one of query or id. Omit source code, credentials and personal data.'),
      language, response_format: responseFormat.describe('Omit to receive workflow for a query or legacy for an exact ID. Choose a format to override that default.').optional(),
      host, diagnostics,
      intent: z.enum(['requested', 'improve']).default('requested').describe('Use requested for the selected operation. Choose improve to compose diagnosis and repair when the user has authorized changes. Respect current permissions.'),
      include_context: z.boolean().default(true).describe('Keep true on first load. Set false for later steps only while the same-version working contract, cycle rules and domain context remain available; returns the current prompt and specialized references without repeating those foundations.')}).strict(),
    outputSchema: workflowBundle,
    annotations, _meta: {securitySchemes: [{type: 'noauth'}]}
  }, async args => {
    const result = await lookup('get_workflow', args, library => library.getWorkflow(args), countGap);
    return result.isError ? result : output(result, args.response_format ?? (args.query ? 'workflow' : 'legacy'));
  });
  server.registerTool('get_website_plan_workflow', {
    title: 'Plan website sections, enquiries or technical architecture',
    description: 'Load a website planning workflow when the selected task is a website plan. Choose sections for content order and visitor actions, offer for audience and positioning, or architecture for the stack and module boundaries. This returns read-only guidance for the selected planning step.',
    inputSchema: z.object({
      focus: z.enum(Object.keys(websitePlans)).default('sections').describe('Choose sections for page structure and enquiry flow, offer for the value proposition, or architecture for the stack and modules.'),
      language, host, diagnostics
    }).strict(),
    outputSchema: workflowBundle,
    annotations, _meta: {securitySchemes: [{type: 'noauth'}]}
  }, async args => {
    const {focus, language, host} = args;
    const result = await lookup('get_website_plan_workflow', args, library =>
      library.getWorkflow({id: websitePlans[focus], language, host}));
    return result.isError ? result : output(result, 'workflow');
  });
  server.registerTool('list_workflows', {
    title: 'Choose a workflow from the catalog',
    description: 'Choose a method for a task, from drafting a label to investigating a symptom or reviewing a patch. Call with no arguments to compare the full index by when_to_use and mode. Never send the task text. Use view:details with listed ids to resolve ties, then get_workflow by id. Do not load an unrelated method.',
    inputSchema: z.object({
      view: z.enum(['index', 'domains', 'details']).default('index').describe('Index lists all matching IDs, modes and selection cues in English. Domains lists available skill keys. Details adds titles, purposes and keywords for one skill or up to eight ids.'),
      skill: z.enum(SKILLS).optional().describe('Use an exact domain key from view:domains. Omit for all domains.'),
      mode: z.enum(MODES).optional().describe('Filter by operation only if known.'),
      ids: z.array(z.string().max(100).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)).min(1).max(8).optional().describe('Copy workflow IDs in comparison order. Other filters still apply.'),
      language
    }).strict(),
    outputSchema: z.object({
      version: z.string(), instruction_version: z.string(), view: z.enum(['index', 'domains', 'details']),
      total: z.number().int(), domains: catalog.shape.domains.optional(),
      workflows: z.array(z.object({
        id: z.string(), mode: z.string(), when_to_use: z.string(), skill: z.string().optional(),
        title: z.string().optional(), purpose: z.string().optional(), keywords: z.array(z.string()).optional()
      })).optional()
    }),
    annotations, _meta: {securitySchemes: [{type: 'noauth'}]}
  }, async args => {
    const result = await lookup('list_workflows', args, library => library.listWorkflows(args), countGap);
    if (result.isError) return result;
    const text = result.view === 'details' ? JSON.stringify(result) : [
      result.view === 'domains' ? 'skill | domain | keywords' : 'id | mode | when_to_use',
      ...(result.domains
        ? result.domains.map(row => [row.key, row.title, row.keywords.join(', ')].join(' | '))
        : result.workflows.map(row => [row.id, row.mode, row.when_to_use].join(' | '))),
      result.total ? 'End of list (' + result.total + ').' : 'No entries match the selected filters.'
    ].join('\n');
    return {structuredContent: result, content: [{type: 'text', text}]};
  });
  return server;
}

export function createLibraryHandler(countGap) {
  const handler = createMcpHandler(() => buildServer(countGap), {maxRequestBodySize: 65536});
  return request => serve(request, handler);
}

export const handleMcp = createLibraryHandler();

async function serve(request, handler) {
  const origin = request.headers.get('origin');
  const url = new URL(request.url);
  // Anonymous access is intentional: every tool only reads the compiled public library.
  if (origin && origin !== url.origin) return new Response('Origin not allowed', {status: 403});
  if (request.method === 'OPTIONS') return new Response(null, {status: 204, headers: {Allow: 'POST, GET, DELETE, OPTIONS'}});
  if (!['POST', 'GET', 'DELETE'].includes(request.method)) return new Response('Method not allowed', {status: 405, headers: {Allow: 'POST, GET, DELETE, OPTIONS'}});
  const started = performance.now();
  const response = await handler.fetch(request);
  if (response.status >= 400) console.warn(JSON.stringify({event: 'protocol_error', status: response.status,
    duration_ms: Math.round(performance.now() - started)}));
  response.headers.set('Cache-Control', 'no-store');
  response.headers.set('X-Content-Type-Options', 'nosniff');
  return response;
}
