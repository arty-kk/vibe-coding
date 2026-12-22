# Vibe Coding Workflows

**Find workflows for any task.** Describe the outcome in your own words. Your agent can search 260 workflows across 48 areas, compare methods and load the instructions and checks for the next step. This distribution connects to MCP runtime 1.9.0 and serves the versioned 1.7.2 workflow instructions.

Install the plugin by its stable ID `vibe-coding-library`. Direct MCP use needs no native skill installation. The optional native packages expose `$search-workflows-first-for-every-new-task-or-question` in Codex and `/vibe-coding-library:search-workflows-first-for-every-new-task-or-question` in Claude Code. Search supports English, Spanish, Russian and Simplified Chinese; technical purposes and instructions are English.

The public Streamable HTTP endpoint is:

```text
https://vibe-coding-library.artem-satsuk.chatgpt.site/library/mcp
```

Select transport **Streamable HTTP**, authentication **None**. No publisher account, token or API key is required. Your agent or model provider retains its normal settings and charges.

Start with `list_workflows({})` to see the complete index. Match the requested outcome locally to a selection cue and operation. Compare up to eight IDs with `view:"details"` for titles, purposes and keywords. To save context, request `view:"domains"` first, then pass the chosen key as `skill`. Load only the selected step. Reuse it for a continuation. If nothing fits, proceed normally.

Use `search_workflows` to refine a match or on older clients without the index. Request `{"view":"catalog","query":""}` for domain keys. Copy a domain key into `skill` and repeat the catalog request to see topics. Copy a topic key into `topic`, switch to the default workflows view and request `response_format:workflow` for purposes and match reasons. Use a listed `mode` only when the operation is clear. If a text search misses, try a public subject with one distinguishing condition or browse the topic with an empty query. Preserve explicit constraints. Body search is opt-in.

`get_workflow` accepts an ordinary task or symptom in `query` or a known workflow `id`. Use `host:generic` for any MCP client and select `intent:improve` when the user has authorized diagnosis and repair. The returned `execution` outlines the current step and when to load the next one.

`get_website_plan_workflow` loads a method for planning site sections and enquiries, clarifying the offer, or choosing the stack and module boundaries. Choose the corresponding focus.

Apply the text with your project tools and rules. Carry actual evidence between stages and fetch each reached next-step ID. Use `include_context:false` only while the same-version foundations and domain context remain available. Later prompts are not loaded in advance. Recheck corrections against the original patch boundary; only an actual final clean pass may emit the clean marker.

After a server update, reconnect or refresh discovery in clients that cache tool descriptions. Automatic tool choice remains controlled by the agent and its tool settings.

Optional lookup diagnostics are off by default. Only enable them for a request if you agree to share the trigger category, task area, operation, public subject, format, catalog concepts and outcome in hosting logs and aggregate counts of empty lookups and reported gaps. Omit the diagnostics field to opt out. Read the [MCP privacy policy](https://vibe-coding-library.artem-satsuk.chatgpt.site/privacy) for details.

The MCP server reads its compiled public library. It has no repository, local-file or connected-account access, and does not edit or deploy code. Do not send source code, credentials, personal data or confidential information as search input.

[Live server and examples](https://vibe-coding-library.artem-satsuk.chatgpt.site/) · [Catalog](https://arty-kk.github.io/vibe-coding/) · [Source](https://github.com/arty-kk/vibe-coding) · [Support](https://github.com/arty-kk/vibe-coding/issues) · [Privacy](https://vibe-coding-library.artem-satsuk.chatgpt.site/privacy) · [Terms](https://vibe-coding-library.artem-satsuk.chatgpt.site/terms)

The complete offline Vibe Coding plugin remains available separately, with 49 local skills and all 260 recipes. The Library distribution uses one skill to search the catalog by goal and load a matching method on demand.

Use `response_format:workflow` with `search_workflows` and exact-ID `get_workflow` calls to include purposes and structured outlines. Query-based `get_workflow` calls include the outline by default.

Discover before searching when the topic is unknown:

```text
search_workflows({"view":"catalog"})
search_workflows({"view":"catalog","skill":"vibe-domain"})
search_workflows({"topic":"auth-permissions","mode":"implement","response_format":"workflow"})
get_workflow({"id":"auth-permissions-polish","response_format":"workflow"})
```

The compact catalog lists actual domain/topic keys and canonical English keywords without instruction bodies. Choose by the meaning of the user’s request; reuse known keys for the same library version. Topic lookup uses explicit membership, not an invented query term. Text search remains available, including Russian authorization forms. Unknown topic keys return catalog guidance. A miss does not authorize dropping an explicit filter. No embedding model, API key or external query processing is required. Existing requests that omit the new catalog/topic arguments retain their previous result shapes.

Text typo repair uses only the actual metadata vocabulary and registered concepts: words of at least five letters may be corrected by one edit or an adjacent transposition when the semantic target is unambiguous. Exact topic/workflow ID arguments are never fuzzy-corrected. Unknown or ambiguous phrases remain eligible for catalog-guided selection by the caller.
