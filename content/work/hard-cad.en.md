+++
title = "Hard-CAD"
description = "I co-authored a CAD diagnostic method that catches local failures an overall score can miss. Try the clearance check or inspect our published study."
label = "Research · Published"
date = "2026"
period = "2026 · publication"
order = 1
role = "First author · Methodology, analysis and validation"
result = "Published study of 30 modeling briefs and 41 eligible revision pairs"
proof_anchor = "geometry-demo"
proof_label = "Test a clearance"
source = "https://doi.org/10.1016/j.cag.2026.104824"
source_label = "Read the paper"
image = "/assets/covers/hard-cad.webp"
image_width = 1400
image_height = 487
image_alt = "Published graphical abstract showing requirement definition, paired revision checks and a record of changes"
image_caption = "Published graphical abstract · Hikoyan Huang and Jiayao Zhang · Computers & Graphics 104824"
scene = "cad"
+++

## What Hard-CAD checks

A generated CAD revision can score higher for overall overlap while leaving material in a cut that needs to stay clear. Hard-CAD reruns the same local check on each version so a reviewer can identify the regression.

I contributed to the study design, data curation, formal analysis and validation. My co-author Jiayao Zhang is credited with software. [Published author contributions](https://www.sciencedirect.com/science/article/pii/S0097849326002979).

## The method

Bind each requirement to its geometric operands, coordinate frame, units and threshold. Measure it on both versions and retain the inputs and results so a reviewer can rerun the check and distinguish a new regression from an existing defect.

## What we measured

Of 41 eligible revision pairs from 30 modeling briefs, three changed material volume. Among 84 paired cut requirements, one newly failed and one recovered.

In `cad15`, overall overlap (IoU) rose from 0.229885 to 0.230011 as 28.27 mm³ of material entered the required side cut. The pair had low overall overlap. The paper separately documents local defects that persisted even in high-overlap pairs. [Read the published analysis](https://doi.org/10.1016/j.cag.2026.104824).

In `cad30`, material inside the required base void fell from 37.70 mm³ to 0.00 mm³, so that local requirement passed after revision. Net extra material elsewhere grew by 1,987.30 mm³. The checks distinguish a local recovery from the broader change in material. [View the source renders and measurements](https://github.com/Hard-CAD/hard-cad#a-void-can-clear-while-extra-material-grows).

[Read the companion note on keeping revision evidence](/notes/cad-revision-evidence/).

## Key decisions

**Hold the requirement fixed.** Binding the entities, frame, units and bound makes measurements comparable. It takes upfront work to qualify the inputs.

**Record unavailable measurements.** A reason for each missing value makes pass and fail counts interpretable. The checker needs a separate state for this.

**Show both scales.** Overall overlap gives context. A local bound decides whether a specific requirement passed.

## Replay the illustrative pair

In mm, the stop spans x = 10–22 and the reference block spans x = 28–56. Both are 24 high and 8 deep. The sample block adds a centered 4 × 8 tab on the left.

| Revision | Block x | Gap | IoU |
| --- | --- | --- | --- |
| A | 36 mm | 10 mm · pass | 69.4% |
| B | 29 mm | 3 mm · fails | 93.7% |

Subtract 22 from the tab's left edge for the gap. Divide common material volume by union volume for IoU. The demo includes the same dimensions as a JSON download.

## Limitations and next checks

This study observed little material change across the eligible revisions. It supports investigating specific geometric changes. To evaluate whether feedback improves repairs, we would need more pairs that change material and check outcomes within a fixed tool budget.

Bindings from real engineering documents also need qualification. The next test is whether independently mapped features yield the same operands and local measurements before a generated model is scored.
