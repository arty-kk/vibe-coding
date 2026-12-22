---
name: design-websites-and-interfaces
description: "Plan, build, finish or redesign a website, landing page or app interface. Use for vague visual feedback, confusing navigation, broken layouts, and mobile or keyboard problems."
---

# Design a site or interface

For sections and enquiries, use `get_website_plan_workflow` with focus `sections` or load `web-page-architecture`. Choose `web-offer-synthesis` for positioning, `web-art-direction` for a visual concept or `web-visual-system` for type, color and spacing.

Load `homepage-landing-build` for a new page, `homepage-landing-polish` for an authorized redesign, or `homepage-landing-audit` for an assessment. For an existing app, inspect a flow with `ux-flow-audit` or keyboard barriers with `accessibility-audit`. Verify affected interactions on the rendered surface when available.

Call `get_workflow` with the chosen `id` and `response_format:workflow`. Apply its current step within the requested scope. Follow the returned transitions only as needed. If none fits, use `search_workflows` with `view:catalog` and an empty query to check other domains. Continue normally if there is no relevant method.
