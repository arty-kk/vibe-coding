import library from './generated/library.json' with { type: 'json' };
import engine from './generated/catalog-engine.js';
import {buildExecution} from './workflow.js';
import {createDiscovery} from './discovery.js';
import {VERSION, INSTRUCTION_VERSION, MODES, SKILLS} from './metadata.js';

export {LANGUAGES, MODES, SKILLS, VERSION, DIGEST, INSTRUCTION_VERSION, libraryStatus} from './metadata.js';
const byId = new Map(library.recipes.map(row => [row.id, row]));
const discovery = createDiscovery(library);
const topics = Object.fromEntries(SKILLS.map(skill => [skill,
  Object.values(library.locales).map(locale => locale.categories[skill])]));
const actions = Object.fromEntries(MODES.map(mode => [mode, Object.values(library.locales).map(locale => locale.modes[mode])]));
let prepared;
let bodies;

export function catalogConcepts(query) {
  if (!query || !prepared) return [];
  const {terms} = prepared[0].rules.query(query);
  return terms.filter(term => Object.hasOwn(library.searchLexicon.terms, term)).sort().slice(0, 3);
}

function catalogError(code, message) {
  return new Error(message, {cause: code});
}

function metadata(row, language) {
  const locale = library.locales[language];
  return {id: row.id, title: locale.titles[row.id], skill: row.skill, mode: row.mode,
    category: locale.categories[row.skill], summary: locale.summaries[row.skill], purpose: row.purpose,
    url: `https://arty-kk.github.io/vibe-coding/workflows/${row.id}/`};
}

function rankWorkflows(query, {skill = '', mode = '', full_text = false} = {}) {
  prepared ??= engine.prepare(library.recipes.map(row => ({...row,
    titles: Object.values(library.locales).map(locale => locale.titles[row.id])})), topics, actions, library.searchLexicon);
  if (full_text && !bodies) {
    bodies = Object.fromEntries(library.recipes.map(row => [row.id, {
      body: library.files[row.path].text.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    }]));
  }
  return engine.select(prepared, {q: query, topic: skill, action: mode, full: full_text}, bodies).matches;
}

export function listWorkflows({view = 'index', skill, ids, mode, language = 'en'} = {}) {
  const base = {version: VERSION, instruction_version: INSTRUCTION_VERSION, view};
  if (view === 'domains') {
    if (skill || ids) throw catalogError('invalid_list_scope', 'Use domains without skill or ids. Choose index to narrow the list.');
    const {domains} = discovery.catalog({mode, language});
    return {...base, total: domains.length, domains};
  }
  if (view === 'details' && !skill && !ids) {
    throw catalogError('invalid_list_scope', 'Choose a skill or up to eight listed ids for details. Use index for the full list.');
  }
  if (ids?.some(id => !byId.has(id))) {
    throw catalogError('unknown_id', 'Unknown workflow ID. Refresh list_workflows and copy an exact id.');
  }
  const rows = ids ? [...new Set(ids)].map(id => byId.get(id)) : library.recipes;
  const workflows = rows.filter(row => (!skill || row.skill === skill) && (!mode || row.mode === mode))
    .map(({id, mode, when_to_use, skill, purpose, keywords}) => view === 'details'
      ? {id, mode, when_to_use, skill, title: library.locales[language].titles[id], purpose, keywords}
      : {id, mode, when_to_use});
  return {...base, total: workflows.length, workflows};
}

function catalogGuidance(catalog) {
  switch (catalog.status) {
    case 'unknown_topic':
      return 'Unknown topic. Check the returned keys or browse its domain with an empty catalog query. Correct an inferred key, preserve explicit constraints.';
    case 'scope_conflict':
      return 'The topic conflicts with the domain or mode. Check only inferred filters against the returned alternatives. If explicit constraints conflict, report the conflict.';
    case 'empty_scope':
      return 'No method supports these filters. Revisit only inferred filters. If all constraints are explicit, stop and explain the gap.';
  }
  return catalog.level === 'domains'
    ? 'Match the goal to a title and keywords. Copy domains[].key into skill and repeat search_workflows with view:catalog and query:"". This list contains no instructions.'
    : 'Copy topics[].key into topic and choose a supported mode if known. Use search_workflows with query:"" and response_format:workflow to compare purposes. Load a clear workflow_ids match directly by id.';
}

function searchGuidance({query, skill, mode, topic, full_text, language}, total, page, nextOffset) {
  if (page.length) {
    const more = nextOffset === null ? '' : ' If needed, repeat this search with offset ' + nextOffset + '.';
    return 'Compare purpose and mode. Load a matching id with get_workflow and response_format:workflow. If several fit, narrow by a distinguishing condition or operation.' + more;
  }
  if (total) return 'Past the last result. Reset offset to zero. Follow next_offset only while the query and filters stay unchanged.';
  const scope = {skill, topic, mode, language};
  if (topic && query.trim()) {
    const browse = {query: '', ...scope, response_format: 'workflow'};
    return 'Check the topic without extra words. Try search_workflows(' + JSON.stringify(browse) + '). If still empty, check the domain and mode against the catalog.';
  }
  const browse = {view: 'catalog', query: '', ...scope};
  const retry = query.trim()
    ? 'Retry with one listed keyword and a distinguishing symptom.' + (full_text ? '' : ' Use full_text:true only for a term inside instructions.')
    : 'Check for conflicting filters.';
  return 'Inspect available keys with search_workflows(' + JSON.stringify(browse) + '). ' + retry + ' Preserve explicit filters. Stop when no plausible alternative remains.';
}

export function searchWorkflows({query = '', skill, mode, topic, view = 'workflows', language = 'en', full_text = false, limit = 5, offset = 0}) {
  if (skill && !SKILLS.includes(skill)) throw catalogError('unknown_skill', 'Unknown skill. Use a skill identifier returned by search_workflows.');
  if (view === 'catalog' || topic && !discovery.byTopic.has(topic)) {
    if (view === 'catalog' && query.trim()) throw catalogError('invalid_catalog_query', 'Catalog view lists available keys. Leave query empty, choose a returned skill/topic key, then use view:workflows to search.');
    const catalog = discovery.catalog({skill, mode, topic, language});
    return {version: VERSION, instruction_version: INSTRUCTION_VERSION, language,
      total: view === 'catalog' ? (catalog.level === 'domains' ? catalog.domains.length : catalog.topics.length) : 0,
      next_offset: null, workflows: [], catalog,
      suggested_action: catalogGuidance(catalog)};
  }
  const matches = rankWorkflows(query, {skill, mode, full_text});
  const scoped = topic ? matches.filter(({entry}) => discovery.byTopic.get(topic).recipe_ids.includes(entry.id)) : matches;
  const page = scoped.slice(offset, offset + limit);
  const nextOffset = offset + page.length < scoped.length ? offset + page.length : null;
  return {version: VERSION, instruction_version: INSTRUCTION_VERSION, language, total: scoped.length,
    next_offset: nextOffset,
    workflows: page.map(({entry, match}) => ({...metadata(entry, language), match: {kind: match.kind, terms: match.terms}})),
    suggested_action: searchGuidance({query, skill, mode, topic, full_text, language}, scoped.length, page, nextOffset)};
}

function workflowForQuery(query) {
  const ranked = rankWorkflows(query);
  const [first, second] = ranked;
  if (!first) {
    const concepts = catalogConcepts(query);
    const hint = concepts.length ? ` Try one recognized subject: ${concepts.join(', ')}.` : '';
    throw catalogError('no_match', `No workflow matches that goal.${hint} Call search_workflows with view:catalog and an empty query, choose a domain by meaning, then load a listed ID only if it fits.`);
  }
  if (second?.match.score !== first.match.score) return first.entry.id;

  const tied = ranked.filter(item => item.match.score === first.match.score);
  const family = library.workflowSpec.families.find(item => item.audit === first.entry.id);
  if (family) {
    const members = new Set([family.audit, family.implement, ...family.checks.map(check => check.id)]);
    if (tied.every(item => members.has(item.entry.id))) return family.audit;
  }

  const candidates = tied.slice(0, 4).map(({entry}) => `${entry.id} (${entry.mode})`).join(', ');
  throw catalogError('ambiguous', `Several workflows match equally. Pick the workflow whose operation fits from ${candidates}, then pass its exact ID to get_workflow. Narrow the goal with search_workflows when you need more detail.`);
}

export function getWorkflow({id, query, language = 'en', host = 'generic', intent = 'requested', include_context = true}) {
  const hasId = id !== undefined;
  if (hasId ? query !== undefined : !query?.trim()) throw catalogError('invalid_selector', 'Provide one workflow ID or one nonempty task description.');
  const identity = hasId ? id : workflowForQuery(query.trim());
  const row = byId.get(identity);
  if (!row) throw catalogError('unknown_id', 'Unknown workflow ID. Search by technical goal with search_workflows, then load one of the returned IDs.');
  const foundation = ['references/workflow.md', 'references/cycles.md', `skills/${row.skill}/SKILL.md`];
  const paths = [...new Set([...(include_context ? foundation : []), row.path,
    ...row.dependencies.filter(path => include_context || !foundation.includes(path)),
    ...(host === 'generic' || !include_context ? [] : ['references/hosts.md'])])];
  const files = paths.map(path => ({...library.files[path],
    source_url: `https://github.com/arty-kk/vibe-coding/blob/v${INSTRUCTION_VERSION}/plugins/vibe-coding/${path}`}));
  return {version: VERSION, instruction_version: INSTRUCTION_VERSION, instruction_language: 'en',
    language, host, context_included: include_context, workflow: metadata(row, language), files,
    execution: buildExecution(library, identity, intent),
    words: files.reduce((count, file) => count + file.text.trim().split(/\s+/u).length, 0)};
}
