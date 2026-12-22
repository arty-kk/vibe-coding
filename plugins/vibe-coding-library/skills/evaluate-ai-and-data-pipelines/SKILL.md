---
name: evaluate-ai-and-data-pipelines
description: "Investigate missing records, duplicate data and pipeline quality. Evaluate AI features, retrieval accuracy and tool selection."
---

# Evaluate data pipelines and AI behavior

When data goes missing or appears twice, start with `data-pipeline-quality-audit`. Compare the first affected source and destination, including late arrivals and replay behavior.

Load `ai-ml-problem-framing` for a proposed AI capability, `ai-evaluation-audit` for measurement, `rag-audit` for answers that conflict with retrieved sources, or `llm-agent-tools-audit` for missed or mistaken tool calls.

Call `get_workflow` with the chosen `id` and `response_format:workflow`. Apply its current step within the requested scope. Follow the returned transitions only as needed. If none fits, use `search_workflows` with `view:catalog` and an empty query to check other domains. Continue normally if there is no relevant method.
