+++
title = "Packing a Color LUT from Paired Images"
description = "Read the binning, averaging and RGB-slice layout in the public TechArtTools LUT prototype, including what happens when colors are missing."
label = "GitHub technical note"
series = "TechArtTools · Color processing"
date = "2026-04-07"
date_label = "7 Apr 2026 · Public code"
topics = ["rendering", "materials", "data", "python", "open-source"]
+++

## Match pixels before grouping colors

The first LUT generator in TechArtTools treats two pixel-aligned images as examples of a color transform. Wherever it reads a pixel from the source, it pairs it with the target pixel at the same position. OpenCV’s BGR data is reordered to RGB and normalized to 0–1 for the calculation.

The default bins each source RGB tuple into a 32 × 32 × 32 grid by taking the integer part of each channel multiplied by 31. Target values collected in the same bin are averaged. Alignment is a requirement of the method. A moved object would pair pixels from different surfaces, and their colors would still be averaged as if the pairs were valid.

## Read a coordinate from the texture

The 32 × 32 × 32 color cube is written as a 1024 × 32 image. For grid indices `(r, g, b)`, the implementation stores the value at `x = 32r + b` and `y = g`. Red selects a horizontal block, blue selects the column inside it, and green selects the row. Colored probes at known bins can check this layout before trying to interpret a result in a viewer.

## Check unobserved bins

The prototype initializes the whole cube to zero. It then constructs a regular-grid interpolator over that cube, including unfilled entries. Its fill loop queries the missing bins exactly at those existing grid nodes. At an unobserved node, the mathematical result is the node’s initial zero, up to floating-point rounding. The fill loop therefore adds little useful information where input coverage is sparse.

A neutral ramp provides a simple test. It observes a line through the cube, while saturated off-ramp colors remain unmeasured. A useful validation would report how many bins had samples alongside the resulting strip.

[TechArtTools overview](https://github.com/Hikohikoyan/TechArtTools/blob/4516dbf500fa559782b058b3a64375cae1b0cb12/README.md) · [Binning, interpolation and texture packing](https://github.com/Hikohikoyan/TechArtTools/blob/4516dbf500fa559782b058b3a64375cae1b0cb12/LUT_Generator/LUT_Gen.py#L6-L78)
