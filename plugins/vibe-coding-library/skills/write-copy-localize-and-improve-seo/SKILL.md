---
name: write-copy-localize-and-improve-seo
description: "Write or improve product pages, notifications, translations or landing page copy. Check discoverability in search and answer engines."
---

# Write and review product content

Load `web-page-copy` to draft a page, `product-landing-copy-audit` to diagnose confusing wording, or `product-landing-copy-polish` to revise it. Anchor the words to the audience, action and actual consequence. Preserve the user's language and domain terminology.

Check notification meaning with `notification-content-audit`, locale and plural handling with `localization-audit`, or indexing and answer visibility with `seo-geo-audit`. Pick the narrowest requested outcome.

Call `get_workflow` with the chosen `id` and `response_format:workflow`. Apply its current step within the requested scope. Follow the returned transitions only as needed. If none fits, use `search_workflows` with `view:catalog` and an empty query to check other domains. Continue normally if there is no relevant method.
