+++
title = "HDK C++ Integration for Mesh Simplification"
description = "Integrating Nanite Tree Pipeline's C++ mesh simplifier for Houdini 19.0.383, with a published 794-to-197-face leaf example."
label = "Technical note"
series = "Procedural assets · Houdini · C++"
date = "2024-02-29"
date_label = "2024-02-29 · Project commit (UTC+8)"
archive_image = "/assets/covers/nanite-leaf-mesh.webp"
archive_image_credit = "Jiayao Zhang and Hiko · CC BY-SA 4.0"
topics = ["houdini", "cpp", "geometry", "open-source"]
+++

## Background

I built Nanite Tree Pipeline with Jiayao Zhang to turn traditional foliage cards into leaf geometry for Unreal Engine 5. The project was presented at UE Fest in 2023. I wrote the Houdini and Unreal workflow guide and later updated the project's C++ mesh simplifier for Houdini 19.0.383.

## Integrating with Houdini

The guide gives artists a way to find inputs, controls, and outputs. The C++ code also has to work with the node and dynamic module loaded by the target Houdini version. In NaniteTree, I committed changes to the mesh simplifier and its build configuration and included the module for Houdini 19.0.383. The contribution serves this project's pipeline.

[Inspect the NaniteTree project commit](https://github.com/jiayaozhang/NaniteTree/commit/a97e96a888554104c4c4a8b7e7d9b1ea66adb219)

## A concrete trade-off

Tracing and triangulating the original silhouette gives 794 faces. Setting the reduction target to 25% leaves 197 faces in this example. The polygon count tells me how much geometry changed. The side-by-side capture shows where the local silhouette changed. These figures describe one leaf. Materials, animation, LOD, and performance need their own checks in downstream scenes.

![Published overlay of leaf meshes from Nanite Tree Pipeline](/assets/covers/nanite-leaf-mesh.webp)

*Leaf geometry comparison by Jiayao Zhang and Hiko. Resized and converted to WebP for this page. [Original image](https://nanitetree.github.io/static/images/sample/nanitetree_compare25_leaf.png) · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)*

## What I kept

I now start with where the artist adjusts the leaf and how the target Houdini version loads the node. Once the single-leaf check passes, I can plan acceptance checks in downstream scenes.

[Compare the 794- and 197-face captures](/rendering/#rendering) · [Project page and credits](https://nanitetree.github.io/)
