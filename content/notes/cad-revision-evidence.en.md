+++
title = "Keeping evidence across a CAD revision"
description = "Pair the same CAD check across revisions and keep the record."
label = "Research note"
date = "2026-11-30"
related = "hard-cad"
topics = ["cad", "geometry", "reproducibility", "open-source"]
+++

When I review a CAD revision, the first thing I want to know is whether a required part of the geometry changed. A model can improve globally while a local clearance becomes too small or a cut stops going all the way through.

## Pair the requirement

Run the same requirement on the old and new model. For each, record the geometry it checks and whether it passes.

In the paper’s `cad15` example, volume overlap rose from 0.229885 to 0.230011. At the same time, 28.27 mm³ of material entered a cut that had to stay clear. The summary score missed the failed check. [See the measured pair](/notes/why-aggregate-scores-mislead/).

## Keep the record close to the result

The report should make it possible to answer which requirement was evaluated, what it was applied to, and what is needed to run the check again. A second reviewer can then distinguish a changed model from a changed checking procedure.

This is a short companion to [Hard-CAD](/work/hard-cad/). The [published paper](https://doi.org/10.1016/j.cag.2026.104824) covers the study design and the eligible revision pairs.
