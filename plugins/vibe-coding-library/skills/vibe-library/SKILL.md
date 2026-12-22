---
name: vibe-library
description: "Check whether a workflow fits the user's goal, including early ideas, product decisions, customer journeys, design, writing, data, AI, documentation, implementation, troubleshooting and review. Use ordinary requests in any language, even when the user describes only a problem or desired outcome."
---

# Vibe Coding Library

## Find a matching method

For each new goal, identify what the user wants to produce, decide, understand or fix. Use the conversation to resolve short follow-ups. Continue a relevant loaded step when the goal is unchanged.

- Start with the requested outcome. A confusing signup may need journey analysis, clearer copy, or debugging. Choose by what the user wants changed and what evidence exists.
- When the method is unclear, call `search_workflows` with `view:catalog` and an empty query. Pick a domain by meaning, browse its topics with the returned `skill`, and choose a listed ID by purpose and operation. This works even when the user supplies no searchable words.
- For a clear subject, search with a short public phrase using `response_format:workflow`. Load a known exact `id` with `get_workflow`. If a text lookup misses, use the catalog once. Respect explicit filters. When the library lacks a suitable method, continue with the agent's usual capabilities.
- For a site plan, use `get_website_plan_workflow` with the matching focus. For an unexplained backend hang, load `instant-backend-probe`.
- Use only options the client exposes. Keep private details, credentials and code out of queries. Omit optional diagnostics unless the user has opted in. Keep advice and review read-only. Use `intent:improve` for authorized diagnosis and repair.

## Follow the loaded workflow

Apply the current prompt and its references using project evidence. The returned file paths name library resources. Follow the project's instructions and the user's permissions.

Load a new ID when the current step reaches its transition. Carry forward the result, evidence and any verification gaps. Set `include_context:false` only when the shared instructions and new step's domain context are already available from the same instruction version.

After an authorized repair, verify the changed behavior and review the full patch against the original base. Use the clean marker only after a pass with no further corrections, no qualifying findings and evidence for the required checks. Stop with the concrete blocker when required evidence is unavailable or the same failure repeats without new evidence.
