+++
title = "Geometry choices in the Nanite foliage pipeline"
description = "A look at silhouette, topology and in-engine checks when rebuilding foliage cards as actual geometry."
label = "Technical article"
series = "Procedural assets"
date = "2023"
date_label = "2023 · UE Fest public talk"
archive_image = "/assets/covers/nanite-leaf-mesh.webp"
archive_image_credit = "Jiayao Zhang and Hiko · CC BY-SA 4.0"
topics = ["geometry", "rendering", "unreal", "houdini"]
+++

Nanite Tree Pipeline is a collaboration with Jiayao Zhang. The goal was to convert conventional foliage cards into leaf geometry for Unreal Engine 5 Nanite while keeping controls artists could adjust. The project was discussed at UE Fest in 2023. The public materials include code and examples.

## Recover geometry from cards

The Houdini workflow reconstructs the vertex layout, then handles polygon merging and levels of detail. The original card and its mask provide useful silhouette information. Back in the engine, I can check the leaf shape, vertex animation and material appearance to see whether the design survives the change in representation.

![An overlay of leaf geometry before and after simplification](/assets/covers/nanite-leaf-mesh.webp)

*Leaf-mesh comparison · Nanite Tree Pipeline · Jiayao Zhang and Hiko.*

## State the comparison conditions

The public demo compared generated geometry with an opaque leaf material against conventionally made geometry with a masked leaf material. That comparison describes the two workflows under the tested conditions. Attributing any gain to an individual change would require separate comparisons of geometry, material and animation.

Tying a result to its conversion conditions carried through to my later work on checking CAD revisions.

[Public project and code](https://nanitetree.github.io/) · [Keeping evidence across a CAD revision](/notes/cad-revision-evidence/)
