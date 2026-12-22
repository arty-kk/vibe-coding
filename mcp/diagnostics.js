import * as z from 'zod/v4';
import {MODES, VERSION} from './metadata.js';

export const requestErrorCodes = new Set([
  'invalid_catalog_query', 'unknown_skill', 'no_match', 'ambiguous', 'invalid_selector', 'unknown_id'
]);

export const categories = z.object({
  trigger: z.enum(['implicit', 'explicit', 'follow_up', 'direct', 'unknown']),
  area: z.enum(['product', 'writing', 'localization', 'discovery', 'design', 'website', 'data', 'ai',
    'documentation', 'architecture', 'development', 'testing', 'operations', 'security', 'other']),
  operation: z.enum([...MODES, 'other'])
});

export const diagnostics = categories.extend({consent: z.literal(true)}).strict().optional().describe(
  'Omit by default. Only with explicit user consent, share the trigger, task category, operation, catalog concepts and outcome in service logs. Use unknown if the trigger is unclear.'
);

function outcomeOf(result) {
  if (result.workflow) return 'loaded';
  if (result.catalog) return result.catalog.status === 'ok' ? 'catalog' : result.catalog.status;
  if (!result.total) return 'no_match';
  return result.workflows.length ? 'matches' : 'page_exhausted';
}

export async function lookup(tool, args, execute) {
  let result;
  let failure;
  let library;
  try {
    library = await import('./library.js');
    result = execute(library);
  } catch (error) {
    const reason = requestErrorCodes.has(error?.cause) ? error.cause : 'internal';
    const message = reason === 'internal' ? 'The workflow library could not complete this request. Try again.' : error.message;
    console.warn(JSON.stringify({event: 'tool_error', tool, reason}));
    failure = {reason, message};
  }

  if (args.diagnostics?.consent === true && library && failure?.reason !== 'internal') {
    const {trigger, area, operation} = args.diagnostics;
    const outcome = failure?.reason ?? outcomeOf(result);
    const record = {
      event: 'workflow_lookup', version: VERSION, tool, trigger, area, operation, outcome,
      concepts: library.catalogConcepts(args.query),
      workflow: result?.workflow?.id,
      domain: result?.workflow?.skill ?? args.skill,
      filter: args.mode
    };
    console.info(JSON.stringify(record));
  }
  if (failure) return {isError: true, content: [{type: 'text', text: failure.message}]};
  return result;
}
