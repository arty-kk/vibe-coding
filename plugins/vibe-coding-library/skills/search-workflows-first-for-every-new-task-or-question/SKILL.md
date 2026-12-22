---
name: search-workflows-first-for-every-new-task-or-question
description: "Find workflows for any task. Match the goal of every new user task or question to a real catalog entry before answering or acting. Use list_workflows to choose locally and search_workflows only for refinement or fallback."
---

# Find workflows for any task

Start with the intended outcome, even for a short request, a symptom or a change to one line of interface text. Respect restrictions on external tools. Keep the original message, names, private data, credentials and code local.

## Select a method

1. Identify the deliverable, the subject and what success would look like. Split independent goals and start with the prerequisite. Reuse an active step for the same goal. For a new goal, reuse a current catalog from this conversation or request it once.
2. Call `list_workflows({})` for the cross-domain index. No query or invented keyword is needed. Compare each `when_to_use` and `mode` locally in the user's language. If the task clearly belongs to a known domain, pass its exact `skill`. With a tight context budget, request `view:"domains"` first, then list the matching domain. If that branch misses, consult the full index.
3. Choose by the job to be done. Use `plan` to design or draft, `map` to trace sources, `probe` to isolate one failure, `audit` to find issues, `check` to verify one claim, `review` to assess a patch, `implement` for authorized changes, `document` for references and `closure` for completion. Omit an uncertain mode. A shared noun is insufficient.
4. For one clear fit, copy the exact ID into `get_workflow`. For competing methods, compare up to eight listed IDs with `list_workflows` and `view:"details"`. Read title, purpose, keywords and scope. Load only the first needed step, never every candidate.

## Decide between similar methods

A studio asking which sections lead to an enquiry needs a page plan. A question about the stack needs technical architecture. After reading the index, compare the two and load the page plan for the first case.

```text
list_workflows({"view":"details","ids":["web-page-architecture","web-project-architecture"]})
get_workflow({"id":"web-page-architecture","response_format":"workflow"})
```

For a selected website plan, `get_website_plan_workflow` can replace the last call. Choose `sections` for the page flow, `offer` for positioning or `architecture` for the stack.

For a short button label and failure message, choose `web-page-copy`. If submission hangs, trace the operation with `instant-backend-probe`. For drop-off after signup, inspect `onboarding-activation-audit`. If reports disagree, map event sources, definitions and time windows before auditing instrumentation.

## Recover without guessing

If the client lacks `list_workflows`, call `search_workflows({"view":"catalog","query":""})`. An empty `workflows` array is normal here. Copy a domain key to `skill` in another empty catalog request. Copy a topic key to `topic` in the default workflows view and compare purposes with `response_format:"workflow"`. Keep explicit filters.

For ranked search, use a public subject and one symptom or output in `query` (240 characters maximum). If “metrics discrepancy” misses, search by the underlying objects.

```text
search_workflows({"query":"metrics events","mode":"map","response_format":"workflow"})
get_workflow({"id":"product-metrics-events-map","response_format":"workflow"})
```

- For zero or irrelevant matches, try a listed concept, reconsider one inferred filter or use `full_text:true` for a distinctive term inside instructions. For more results follow `next_offset` until null. Reset the offset when the search changes.
- For a stale ID or `unknown_topic`, refresh the list once. For `scope_conflict` or `empty_scope`, preserve explicit constraints. Stop after two unsuccessful refinements or when no plausible method remains. Continue normally without forcing a match. Distinguish tool failure from a coverage gap.
- Omit diagnostics unless explicitly opted in. With consent, use supported categories only and report `diagnostics.feedback:"no_fit"` once through a final search catalog check for a confirmed gap. Exclude ambiguity, outages and missing permission.

## Execute the selected step

Use exactly one of `id` or `query` for `get_workflow`. Prefer the selected ID. Verify `workflow.id`, `files` and `execution.current_step`. Keep advice and review read-only. Use `intent:"improve"` only for authorized diagnosis and repair.

Follow `execution.transitions` only when the evidence satisfies the next condition. Carry the specified handoff. Set `include_context:false` only if the same version’s shared rules and domain instructions are available. After an authorized correction, verify it and recheck the complete patch against the original base. Emit a clean marker only after a completed clean pass. Stop on a blocker or repeated failure without new evidence.
