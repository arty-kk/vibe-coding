---
name: map-code-plan-architecture-and-document
description: "Explain an unfamiliar repository, plan an architecture or migration, trace dependencies and data ownership, or write project documentation."
---

# Map the system and explain its behavior

Load `project-atlas-map` for orientation, `runtime-flow-map` to trace what happens after an action, `domain-data-map` for data ownership, or `integration-map` for external dependencies.

Use `migration-refactor-plan` to plan a transition and `web-project-architecture` to design the stack and modules of a site. Choose `readme-gen` for a setup guide, `design-gen` to document architecture, or `documentation-sync-audit` to find drift. Verify claims against the actual project.

Call `get_workflow` with the chosen `id` and `response_format:workflow`. Apply its current step within the requested scope. Follow the returned transitions only as needed. If none fits, use `search_workflows` with `view:catalog` and an empty query to check other domains. Continue normally if there is no relevant method.
