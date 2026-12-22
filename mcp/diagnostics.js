import * as z from 'zod/v4';
import {MODES, VERSION} from './metadata.js';

export const requestErrorCodes = new Set([
  'invalid_list_scope', 'invalid_catalog_query', 'unknown_skill', 'no_match', 'ambiguous', 'invalid_selector', 'unknown_id'
]);

export const categories = z.object({
  trigger: z.enum(['implicit', 'explicit', 'follow_up', 'direct', 'unknown']),
  area: z.enum(['product', 'writing', 'localization', 'discovery', 'design', 'website', 'data', 'ai',
    'documentation', 'architecture', 'development', 'testing', 'operations', 'security',
    'education', 'research', 'marketing', 'business', 'personal', 'creative', 'other']),
  operation: z.enum([...MODES, 'explain', 'compare', 'calculate', 'write', 'translate', 'analyze', 'other']),
  format: z.enum(['answer', 'instructions', 'plan', 'checklist', 'copy', 'document', 'report',
    'table', 'presentation', 'image', 'audio', 'video', 'code', 'other']).optional(),
  subject: z.enum(['editing', 'translation', 'customer_support', 'education', 'research', 'marketing',
    'planning', 'design', 'analytics', 'finance', 'science', 'travel', 'food', 'entertainment',
    'software', 'automation', 'other']).optional()
});

export const diagnostics = categories.extend({consent: z.literal(true)}).strict().optional().describe(
  'Omit by default. With explicit user consent, share only task categories, format, trigger and catalog labels for diagnostics and aggregate gap counts. Use unknown if the trigger is unclear.'
);

export const searchDiagnostics = diagnostics.unwrap().extend({
  feedback: z.literal('no_fit').optional().describe('Use once on a final catalog check if the reviewed methods do not cover the goal.')
}).optional().describe(diagnostics.description);

function outcomeOf(result) {
  if (result.workflow) return 'loaded';
  if (result.catalog) return result.catalog.status === 'ok' ? 'catalog' : result.catalog.status;
  if (!result.total) return 'no_match';
  return result.workflows.length ? 'matches' : 'page_exhausted';
}

export async function lookup(tool, args, execute, countGap) {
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
    const {trigger, area, operation, format, subject, feedback} = args.diagnostics;
    const outcome = failure?.reason ?? outcomeOf(result);
    const record = {
      event: 'workflow_lookup', version: VERSION, tool, trigger, area, operation, format, subject, outcome,
      concepts: library.catalogConcepts(args.query),
      workflow: result?.workflow?.id,
      domain: result?.workflow?.skill ?? args.skill,
      filter: args.mode
    };
    if (feedback === 'no_fit' && outcome === 'catalog' && args.view === 'catalog') {
      record.feedback = 'no_fit';
    }
    console.info(JSON.stringify(record));
    if (countGap && (outcome === 'no_match' || record.feedback)) {
      try {
        await countGap({
          kind: record.feedback ?? outcome, tool, trigger, area, operation, format: format ?? 'other',
          subject: subject ?? record.concepts[0] ?? record.domain ?? 'unspecified'
        });
      } catch {
        console.warn(JSON.stringify({event: 'gap_counter_error', tool}));
      }
    }
  }
  if (failure) return {isError: true, content: [{type: 'text', text: failure.message}]};
  return result;
}
