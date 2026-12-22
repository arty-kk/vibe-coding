---
name: reconcile-report-numbers-and-user-metrics
description: "Investigate conflicting figures in reports, dashboards or funnels. Explain differences in active user counts, conversion rates and event totals even when no data files are supplied."
---

# Reconcile report numbers

Call `get_workflow` with `id:product-metrics-events-map` and `response_format:workflow` to trace each number from the source event to the displayed result. Use `product-decision-metrics-check` for a disputed definition or `data-pipeline-quality-audit` for suspected ingestion or transformation errors.

Compare the counting unit, inclusion rules, identity resolution, time zone and refresh cutoff. Locate the first point at which the two populations differ. For a ratio, compare both denominators as well as numerators. With no data, give the smallest comparison that would distinguish the leading explanations. Keep private records out of tool calls.
