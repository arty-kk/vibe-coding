---
name: vibe-library
description: "Choose an engineering workflow at the start of substantive coding work. Use for requests to build or redesign a site, investigate a bug or flaky test, change architecture or data, review a patch, or prepare a release. Recognize an ordinary symptom or desired change as the starting point."
---

# Vibe Coding Library

## Load the first step

Choose a workflow before drafting a plan or making the first edit. Keep the requested scope. Use `intent:improve` for authorized diagnosis and repair. Keep advice-only and findings-only requests read-only.

- For site structure, enquiries, an offer or a technical stack, use `get_website_plan_workflow` with the matching focus. If that tool is unavailable, load `web-page-architecture`, `web-offer-synthesis` or `web-project-architecture` by ID.
- For an intermittent backend hang with an unknown cause, load `instant-backend-probe`.
- For a concrete goal or symptom, call `get_workflow` with one concise `query`, such as “checkout hangs after submitting the form”. For a workflow already chosen, pass its exact `id` and `response_format:workflow`.
- Use `search_workflows` for a broad topic or a failed lookup. When the error lists candidates, pick the exact ID whose purpose and operation fit. If a search is empty, refine with one technical area and one concrete symptom, or browse with an empty query and supported catalog filters. Preserve explicit user filters.

Use the fields exposed by the active tools. When `get_workflow` only offers `id`, search first. Send only a public technical description. Keep code, credentials and personal information in the project context.

## Follow the loaded workflow

Apply the current prompt and its references using project evidence. The returned file paths name library resources. Follow the project's instructions and the user's permissions.

Load a new ID when the current step reaches its transition. Carry forward the result, evidence and any verification gaps. Set `include_context:false` only when the shared instructions and new step's domain context are already available from the same instruction version.

After an authorized repair, verify the changed behavior and review the full patch against the original base. Use the clean marker only after a pass with no further corrections, no qualifying findings and evidence for the required checks. Stop with the concrete blocker when required evidence is unavailable or the same failure repeats without new evidence.
