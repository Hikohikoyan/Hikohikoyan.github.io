+++
title = "From using a tool to maintaining it"
description = "A retrospective on shader tooling, readable editor actions and choosing what a fork needs to own."
label = "Technical reflection"
series = "Production tools"
date = "2026-11-30"
date_label = "30 Nov 2026 · Tooling retrospective"
related = "ue-editormcp"
archive_image = "/assets/resources/ue-action-schema.webp"
archive_image_credit = "Registry output diagram"
topics = ["tools", "unreal", "open-source", "python"]
+++

In February 2025 I added an HLSL reader and revised shader parameter packing in TechArtTools. A conversion can save time when I remember the inputs and can inspect the generated shader. The ongoing work is making those inputs and outputs clear enough for someone else to pick up. [February 2025 commit](https://github.com/Hikohikoyan/TechArtTools/commit/e8837fdb44ee325bdaa65f65630557b6b2cfae70).

## Check the action first

Search UEEditorMCP’s inherited registry for `create blueprint`. The first result is `blueprint.create`. Its schema requires a name and a parent class and shows an example. Reading the schema before running a new action costs a call, but reveals what it needs. A known sequence can be batched.

## Read the schema

![Read-only UEEditorMCP registry output, showing the top search result blueprint.create with required inputs name and parent_class.](/assets/resources/ue-action-schema.webp)

*Diagram of registry output reproduced from the pinned public source, commit `53c72e96`.*

## Decide what the fork needs to carry

A public fork preserves the upstream record and makes an experiment easy to point to. Long-term maintenance adds work. For a local change to earn its place, I want a small example that shows the starting asset, the operation and the result, with compiler output where it matters. An isolated fix with broader relevance can then be proposed upstream. Keeping an experiment reproducible is practice for building research tools another person can inspect and rerun. [Read the UEEditorMCP case](/work/ue-editormcp/).
