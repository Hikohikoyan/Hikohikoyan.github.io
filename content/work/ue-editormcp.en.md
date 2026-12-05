+++
title = "UEEditorMCP"
description = "I reproduced how an Unreal Editor tool finds a Blueprint action and checks its required inputs using a pinned registry."
label = "Editor tooling · Open source"
date = "2026"
period = "March 2026 · Public fork"
order = 2
role = "Public fork owner · Read-only workflow verification"
result = "149 definitions loaded · Blueprint lookup and required inputs reproduced"
proof_anchor = "section-1"
proof_label = "Reproduce the check"
source = "https://github.com/Hikohikoyan/UEEditorMCP"
source_label = "View fork source"
image = "/assets/resources/ue-action-schema.webp"
image_width = 1080
image_height = 608
image_alt = "The registry returns blueprint.create for create blueprint. Its schema requires name and parent_class."
image_caption = "Workflow diagram from a local read-only run of the public registry at 53c72e96"
+++

## Replay the registry

My read-only run loaded 149 definitions. `blueprint.create` ranked first and required `name` and `parent_class`.

Run from `Python/ue_editor_mcp` in the [53c72e96 checkout](https://github.com/Hikohikoyan/UEEditorMCP/tree/53c72e96a089c563b5c23b1bbca65ab36495fefa/Python/ue_editor_mcp/registry).

```python
from registry import get_registry
registry = get_registry()
first = registry.search("create blueprint")[0]["id"]
print(registry.count, first)
print(registry.get(first).input_schema["required"])
```

## Key decisions

- **Keep the upstream revision inspectable.** I used a public fork and pinned the registry check to a commit so another reviewer can run the same query.
- **Inspect before executing.** The inherited workflow gives assistants separate search, schema and execution steps. Checking the schema costs an extra call and makes unfamiliar inputs explicit. Known actions can run in a batch.

## My shader tooling

In TechArtTools I added an HLSL reader that extracts constant buffers, samplers and struct declarations for subsequent conversion. The linked commit shows the reader implementation. [My TechArtTools commit](https://github.com/Hikohikoyan/TechArtTools/commit/e8837fdb44ee325bdaa65f65630557b6b2cfae70).

[Tooling retrospective](/notes/from-tool-user-to-maintainer/)

## Limitations and next steps

The registry check covers discovery and parameter lookup. The Unreal editor integration comes from the MIT-licensed upstream project, which credits UEBlueprintMCP as its architectural basis. [UEEditorMCP upstream](https://github.com/yangskin/UEEditorMCP) · [UEBlueprintMCP](https://github.com/lilklon/UEBlueprintMCP).

For a production workflow, the next check is to run a representative batch in a disposable project, keep the initial and resulting Blueprint, and record compiler output. That gives an editor team three artifacts to review before adopting the workflow.
