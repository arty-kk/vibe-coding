---
name: debug-bugs-and-failing-tests
description: "Investigate why a feature hangs, crashes, shows old data, loses input or behaves inconsistently. Diagnose intermittent tests and regressions."
---

# Diagnose an observable failure

Select the smallest boundary supported by the symptom. Load `instant-backend-probe` for a request that hangs, `instant-frontend-probe` for an unresponsive UI, `test-coverage-audit` for intermittent tests, or `cache-invalidation-audit` for stale reads after writes.

If the owner is unclear, trace the operation with `runtime-flow-map`. Establish a failing example and a valid control. Apply a repair only when authorized, then rerun both cases and review the resulting patch.

Call `get_workflow` with the chosen `id` and `response_format:workflow`. Apply its current step within the requested scope. Follow the returned transitions only as needed. If none fits, use `search_workflows` with `view:catalog` and an empty query to check other domains. Continue normally if there is no relevant method.
