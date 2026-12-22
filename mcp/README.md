# Vibe Coding Workflows MCP service

Find workflows for any task. Connect an agent that supports MCP over Streamable HTTP. Use `list_workflows` to compare real entries by outcome without sending a task description. The displayed title is Vibe Coding Workflows. The server ID remains `vibe-coding-library`. Use `search_workflows` for ranked results or as a fallback on older clients. Load a matching step with `get_workflow` or a selected website plan with `get_website_plan_workflow`. Continue normally if no method fits. Reuse the active step for the same goal. The host and model select tools. Runtime 1.9.0 serves the versioned 1.7.2 instructions.

## Selecting a method

Call `list_workflows({})` once for all 260 IDs, operations and English selection cues. For a smaller response, call `list_workflows({"view":"domains"})` and pass the chosen key as `skill`. The two routes cover the same workflows. Reuse a current list within the conversation.

Compare a shortlist with `list_workflows({"view":"details","ids":["web-page-architecture","web-project-architecture"]})`. Details include the localized title, technical purpose, keywords and selection cue. Supply a domain or one to eight IDs. Filters intersect. Load only a matching ID with `get_workflow` and `response_format:workflow`. If no method fits, continue without one.

Maintain one short selection cue per workflow ID in `selection-cues.json`. The compiler verifies ID coverage and includes cues in the versioned snapshot. Regenerate with `python3 mcp/generate.py`.

## Codex startup

Require the connection at startup to make the tools available for the first prompt. This setting checks connectivity. It does not force a tool call.

```sh
codex -c 'mcp_servers.vibe_library.url="https://vibe-coding-library.artem-satsuk.chatgpt.site/library/mcp"' \
  -c 'mcp_servers.vibe_library.required=true'
```

Ask for the task in ordinary words once Codex starts. Keep the same settings in your MCP connection configuration for repeated use.

Explicit composition in `plugins/vibe-coding/workflows.json` preserves all 260 IDs. Read-only requests stay read-only; authorized corrections carry evidence through repair, relevant checks and repeated Patch Checking. Later prompts load when reached. `include_context:false` reuses available same-version foundations. Missing required evidence and repeated unchanged failure cannot become a clean verdict.

The canonical browser engine is `plugins/vibe-coding/assets/catalog/engine.js`. The public site uses an identical copy, and the CLI uses equivalent Python ranking. Search preserves exact IDs and filters, recognizes task goals in the supported languages, and can retry an empty metadata search using the request's known terms. Body search is explicit in MCP and the public site. The offline catalog and CLI also search instruction bodies.

The official TypeScript MCP SDK 2.3.1 serves both 2025 initialization-era clients and MCP 2026-07-28 self-contained requests. Inputs are strict and bounded. The HTTP entry rejects conflicting protocol headers, invalid origins and bodies over 64 KiB. There is no runtime outbound lookup or filesystem access. Errors are logged without arguments or results.

## Lookup diagnostics

Run `node mcp/report-lookups.js < events.ndjson` after generating the library to summarize one JSON event or one Sites `events` object per line. Use a single export for each period to avoid overlap.

Omit `diagnostics` for standard use. A client with the user's explicit consent can attach a category to a single call, for example `{"diagnostics":{"consent":true,"trigger":"implicit","area":"product","operation":"audit"}}`. Only send the field to a server that advertises it. Use `unknown` when the caller cannot identify how a request started.

Check the private `workflow_gaps` table in Sites for cumulative opted-in request counts. The `no_match` rows count empty lookups. The `no_fit` rows count client feedback after reviewing a catalog, supplied once per unmet goal through `diagnostics.feedback` with `view:catalog`. Keep the two measures separate because a task can produce both. Counts measure calls, including potential retries, and cannot identify individual users.

Read `workflow_lookup` events in the hosting logs. Group by trigger, area, operation, outcome and public catalog concepts. A search with zero results and a failed query-based load both report `no_match`. Count these separately by tool. Use `page_exhausted` for an out-of-range page. Count the ordinary `tool_error` log separately to avoid counting the same call twice. Per-call diagnostics describe requests that reached the tool handler. They cannot measure missed activations or reconstruct the original prompt.

## Local development

```sh
npm ci --prefix mcp --ignore-scripts --no-audit --no-fund
python3 mcp/generate.py
npm test --prefix mcp
node mcp/run-review.js
node mcp/dev.js
```

The local endpoint binds to `127.0.0.1:3105/mcp`. `generate.py` validates catalog hashes and workflow ownership and projects the same search engine used by the website into an ES module. Connect and list tools from the compact generated metadata. The service loads the instruction corpus on a tool call and prepares the search index only for a search. Give `run-review.js` a public endpoint and an optional report path to check the five positive and three negative cases through the official client.

## Hosting

The deployed public endpoint is `https://vibe-coding-library.artem-satsuk.chatgpt.site/library/mcp`. `site/app` contains the reviewed routes, console and policies for a Sites Vinext checkout. Set up the standard Sites starter in an isolated checkout, retain its build integration and configure `@modelcontextprotocol/server` 2.3.1 and Zod 4.3.6. Keep the Site project ID and set its D1 binding to `DB`. Stage the source, then generate a migration with `npm run db:generate` in the hosting checkout whenever the schema changes.

```sh
python3 mcp/generate.py
python3 mcp/stage-site.py /absolute/path/to/isolated-hosting-checkout
```

Build, source synchronization, packaging and deployment use the Sites source workflow. The hosting checkout contains the full reproducible starter and lockfile. The public read-only library runs as a regular HTTP service; it does not provision Sites' separate private MCP connection. Keep the public library's audience and privacy contract explicit. The OpenAI challenge route returns exactly the token provided by the publisher portal after domain setup; it serves 404 before configuration.

After deployment, verify the production endpoint with the same review harness, inspect the public console and record the reviewer walkthrough. Package only the explicit client-side plugin inventory with `scripts/package_openai_mcp.py`; infrastructure source, dependencies and credentials are excluded.

## Review contract

`review-cases.json` contains five positive cases and three negative cases, with exact tool inputs for deterministic replay. The package builder imports the reviewer fields and excludes the replay-only `calls` field. The walkthrough demonstrates live MCP requests and their responses through the public console. Reviewers can inspect the raw requests, source links and exact hashes.

Use `response_format:workflow` on search and retrieval for purposes and structured outlines. Omit it to get the original shape on search and exact-ID calls, or the structured outline on a `get_workflow` query.

After selecting a website plan, load that step in one call. Choose `sections` for page structure and enquiries, `offer` for audience and positioning, or `architecture` for the stack and modules.

```text
get_website_plan_workflow({"focus":"sections","language":"ru"})
get_workflow({"query":"Бэкэнд глючит, иногда ответ не приходит","language":"ru"})
get_workflow({"query":"Тесты то проходят, то падают без правок","language":"ru"})
```

When the top matches are steps in one workflow family, `get_workflow` can start at its read-only audit. When distinct workflows tie, the response lists candidate IDs and their operations. For a miss in the workflow response format, `suggested_action` gives a follow-up call that preserves the scope without repeating the search text. A text miss inside a known topic suggests browsing its members. An exhausted page calls for resetting the offset. Catalog keys identify branches, and keywords are free text for `query`. Keep explicit filters and revisit inferred filters only. Stop after a clear fit or two unsuccessful refinements.

```text
search_workflows({"view":"catalog"})
search_workflows({"view":"catalog","skill":"vibe-domain"})
search_workflows({"topic":"auth-permissions","mode":"implement","response_format":"workflow"})
get_workflow({"id":"auth-permissions-polish","response_format":"workflow"})
```

The compact catalog lists actual domain/topic keys and canonical English keywords without instruction bodies. Choose by the meaning of the user’s request; reuse known keys for the same library version. Topic lookup uses explicit membership, not an invented query term. Text search remains available, including Russian authorization forms. Unknown topic keys return catalog guidance. A miss does not authorize dropping an explicit filter. No embedding model, API key or external query processing is required. Existing requests that omit the new catalog/topic arguments retain their previous result shapes.

Match everyday symptoms by their subject and distinguishing condition. Recover longer requests that mention a catalog subject and an independent tag for the same workflow. Browse with an empty query. A description containing only generic request words yields no match. Correct words of at least five letters by one edit or one adjacent transposition when the catalog vocabulary gives an unambiguous correction. Pass exact topic and workflow IDs as identifiers.
