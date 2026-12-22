---
name: review-changes-and-prepare-releases
description: "Review a patch or pull request, assess regression risk, check compatibility, plan a gradual rollout or decide whether a release is ready."
---

# Review changes and release risk

Load `patch-checking` for review of a change, `api-contract-compatibility-check` for older clients, `feature-flags-rollout-audit` for enabling a feature in stages, or `release-readiness-audit` for a ship decision.

Preserve the comparison base. When correction is authorized, verify it and repeat review against that base. Report blockers and missing evidence explicitly. A clean marker requires a complete pass with evidence and no further corrections.

Call `get_workflow` with the chosen `id` and `response_format:workflow`. Apply its current step within the requested scope. Follow the returned transitions only as needed. If none fits, use `search_workflows` with `view:catalog` and an empty query to check other domains. Continue normally if there is no relevant method.
