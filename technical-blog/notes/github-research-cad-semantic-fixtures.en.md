+++
title = "Ranking a candidate and checking its bore"
description = "Three authored STEP fixtures separate image–text retrieval from an explicit through-hole check."
label = "GitHub technical note"
series = "Research reproducibility"
date = "2026-12-05"
date_label = "Dec 2026 · Public artifact review"
topics = ["cad", "geometry", "computer-vision", "reproducibility", "open-source"]
+++

An image search can surface a plate that looks as if it has a hole. A reviewer who needs to know whether an 8 mm bore passes through the plate still needs a measurement. The Hard-CAD example makes the two steps visible with three synthetic solids generated from source. [Public example](https://github.com/Hard-CAD/hard-cad/blob/e67ec6d0f8d995157a8f7c15562ea9728b46b50b/examples/semantic_binding/README.md)

## Build controls that differ in one feature

Each plate starts at 36 × 24 × 6 mm. One has an 8 mm circular opening through the full thickness. One has a blind hole with the same diameter and a depth of 4 mm. One remains solid. The generator exports the three STEP solids and also packs them into an assembly with known separations. The dimensions and construction are part of the example. [Fixture generator](https://github.com/Hard-CAD/hard-cad/blob/e67ec6d0f8d995157a8f7c15562ea9728b46b50b/examples/semantic_binding/generate_demo.py)

## Keep the ranking and the check separate

The runner describes the solids with a pretrained CLIP image–text model and ranks them for two queries. The rendered views are centered and normalized for retrieval, so they no longer encode absolute scale. A separate FreeCAD check measures material in the specified 8 mm through-region. The runner expects the through plate to pass and the blind and solid plates to fail. These are analytic control expectations. The ranking order is whatever the retrieval stage returns. [Example runner](https://github.com/Hard-CAD/hard-cad/blob/e67ec6d0f8d995157a8f7c15562ea9728b46b50b/examples/semantic_binding/run.py)

## Keep failure tied to the measured condition

For a failed check, the example records the false bore predicate alongside source hashes and leaves the binding-error label empty. This keeps the evidence usable. Material in the bore is a result about a specified region on a known solid. Diagnosing a document-to-entity binding error would require separate reference annotations. The three fixtures make the distinction inspectable without using industrial models. [Feedback recording in the example runner](https://github.com/Hard-CAD/hard-cad/blob/e67ec6d0f8d995157a8f7c15562ea9728b46b50b/examples/semantic_binding/run.py)
