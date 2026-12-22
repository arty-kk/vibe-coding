---
name: plan-product-and-user-journeys
description: "Turn an idea into a brief or work plan. Investigate onboarding, user drop-off, unclear requirements, product decisions or what to measure."
---

# Plan the product or user journey

Use the user’s goal to select a first step. Load `task-shaping` for an idea that needs scope and acceptance criteria, `workstream-decomposition` to split agreed work, or `product-requirements-audit` to inspect existing requirements.

For “people sign up and leave”, load `onboarding-activation-audit` to identify the first meaningful outcome and friction. Use `product-journey-map` to trace the path or `product-decision-metrics-check` to check evidence for a decision. State any missing evidence before drawing conclusions.

Call `get_workflow` with the chosen `id` and `response_format:workflow`. Apply its current step within the requested scope. Follow the returned transitions only as needed. If none fits, use `search_workflows` with `view:catalog` and an empty query to check other domains. Continue normally if there is no relevant method.
