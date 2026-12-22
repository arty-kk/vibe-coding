---
name: search-workflows-before-answering-even-simple-requests
description: "Check the workflow catalog before answering any new request, including a one-line question, writing, analysis or implementation. Use the user's intent in any language to decide whether a method applies."
---

# Find a method for the current goal

1. Call `search_workflows` before the first answer or action on each new goal, including a short text, a question or a request outside software. Check coverage with `view:catalog` and an empty query. If the area is already known, pass its supported `skill` to see listed topics and IDs. Respect restrictions on external tools and reuse the active step for the same goal.
2. Choose the operation from the outcome. For conflicting results, first trace each result to its inputs using `mode:map` in the catalog's mapping domain. Compare definitions, source events, transformations and time windows before auditing the system. For new wording choose a writing method, for friction inspect the journey, and for a stalled operation trace the failing boundary. Preserve explicit filters. Narrow by a listed topic or short public concept when needed.
3. When a method fits, load its exact `id` with `get_workflow` and `response_format:workflow`. Follow only the relevant step within the requested scope. Keep advice and review read-only. Use `intent:improve` only for authorized diagnosis and repair. If nothing fits, continue the original task normally.

Keep personal information, project text and code local. Omit diagnostics by default. Only for explicit opt-in and a compatible client, classify the trigger, area, operation and desired output. If a reviewed catalog has no suitable method, report that once with `diagnostics.feedback:no_fit` on a final catalog check. Skip feedback on outages, ambiguity or missing permission.

Carry the evidence and open questions to the next step only when its condition holds. After a correction, verify the affected behavior and review the complete patch against the original base again. Report the actual result and any missing evidence. Only a completed clean review can justify the clean marker.
