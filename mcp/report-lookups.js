import {createInterface} from 'node:readline';
import {categories, requestErrorCodes} from './diagnostics.js';
import {libraryStatus, MODES, SKILLS} from './metadata.js';
import library from './generated/library.json' with {type: 'json'};

const tools = new Set(libraryStatus().tools);
const workflowIds = new Set(library.recipes.map(row => row.id));
const outcomes = new Set([...requestErrorCodes, 'matches', 'loaded', 'catalog', 'page_exhausted',
  'unknown_topic', 'scope_conflict', 'empty_scope']);
const errors = new Map();
const lookups = new Map();

function count(group, fields) {
  const key = JSON.stringify(fields);
  const row = group.get(key) ?? {...fields, count: 0};
  row.count++;
  group.set(key, row);
}

function collect(record) {
  const event = record?.source ?? record;
  if (!tools.has(event?.tool)) return;
  if (event.event === 'tool_error') {
    const reason = requestErrorCodes.has(event.reason) || event.reason === 'internal' ? event.reason : 'unspecified';
    count(errors, {tool: event.tool, reason});
    return;
  }
  if (event.event !== 'workflow_lookup' || !outcomes.has(event.outcome)) return;
  const labels = categories.safeParse(event);
  if (!labels.success) return;
  const concepts = Array.isArray(event.concepts) ? event.concepts.filter(term =>
    typeof term === 'string' && Object.hasOwn(library.searchLexicon.terms, term)).sort().slice(0, 3) : [];
  const workflow = workflowIds.has(event.workflow) ? event.workflow : undefined;
  const domain = SKILLS.includes(event.domain) ? event.domain : undefined;
  const filter = MODES.includes(event.filter) ? event.filter : undefined;
  const feedback = event.outcome === 'catalog' && event.feedback === 'no_fit' ? 'no_fit' : undefined;
  count(lookups, {tool: event.tool, ...labels.data, outcome: event.outcome, feedback, concepts, workflow, domain, filter});
}

for await (const line of createInterface({input: process.stdin})) {
  if (!line.trim()) continue;
  try {
    const value = JSON.parse(line);
    if (Array.isArray(value?.events)) value.events.forEach(collect);
    else collect(value);
  } catch {
    process.stderr.write('Expected one JSON event or Sites events object per line.\n');
    process.exitCode = 1;
    break;
  }
}
if (!process.exitCode) {
  const sorted = group => [...group.values()].sort((a, b) => b.count - a.count);
  console.log(JSON.stringify({tool_errors: sorted(errors), opted_in_lookups: sorted(lookups)}, null, 2));
}
