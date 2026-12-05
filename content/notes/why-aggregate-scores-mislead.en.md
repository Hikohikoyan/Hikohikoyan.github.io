+++
title = "When the better CAD score hides a worse part"
description = "One revision from Hard-CAD shows why an overall shape score and a requirement check answer different questions."
label = "Research note"
series = "Geometry verification"
date = "2026-11-30"
date_label = "30 Nov 2026 · Research explainer"
related = "hard-cad"
archive_image = "/assets/resources/cad15-overlap-cut.webp"
archive_image_credit = "Diagram of published results"
topics = ["cad", "geometry", "data", "reproducibility"]
+++

Suppose a part needs a channel left open along one side. A model revision makes the outer shape match the drawing a little better, but it also fills the channel. If a reviewer sees only the overall score, the revision looks like a small improvement. The part they need has become less usable.

## What a local clearance looks like

![Two illustrated metal fixtures in which the pin has different clearance against the inner jaw](/assets/illustrations/hard-cad-local-clearance.webp)

*AI-generated illustration of a local clearance. The measured study case below concerns a cut.*

## Follow a real revision

In Hard-CAD, Jiayao Zhang and I checked the same requirements before and after a revision. For `cad15`, whole-model overlap rose from 0.229885 to 0.230011. The previously clear side cut gained 28.27 mm³ of material and failed. The overlap score divides shared volume by combined volume. The cut check measures material inside one region.

## Compare the readings

![Abstract drawing of the cad15 side cut. Model overlap rises from 0.229885 to 0.230011, while 28.27 cubic millimetres of material enter the required clear region.](/assets/resources/cad15-overlap-cut.webp)

*Schematic geometry. Measured values are from §6.4 of [Hard-CAD](https://doi.org/10.1016/j.cag.2026.104824).*

## What to record

Record the region that must stay clear. Check it in both versions and keep both results next to the overall score. A reviewer can see that the shape moved toward the target and still send the part back.

The paper examined 41 eligible pairs. Estimating how often this happens elsewhere would take a new sample. [Try a clearance check](/work/hard-cad/#geometry-demo) · [Read the evidence note](/notes/cad-revision-evidence/).
