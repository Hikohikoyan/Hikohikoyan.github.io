+++
title = "An Exact RGB Palette from PNG and TGA Files"
description = "How a TechArtTools script normalizes images, deduplicates RGB tuples, and renders a swatch sheet with a matching text report."
label = "GitHub technical note"
series = "TechArtTools · Image tools"
date = "2026-04-07"
date_label = "7 Apr 2026 · Public code"
topics = ["tools", "data", "python", "open-source"]
+++

## Decide what counts as one color

The palette tool scans PNG and TGA images in one directory. An RGBA input is composited over white using its alpha channel. Other non-RGB modes use Pillow’s RGB conversion. The script reads the resulting pixels and collects their RGB tuples in a set shared across the whole folder.

This is an exact inventory. Two tuples that differ by one channel value occupy separate swatches. Repeated occurrences produce one entry even when a color is dominant in the source. A fully transparent pixel from the RGBA branch contributes white after compositing.

## Make the sheet repeatable

The set is sorted by descending red, then green, then blue. That gives the same swatch order for the same set, regardless of directory enumeration. The script fills rows from left to right and writes a text report in the same order. Swatch size and columns are separate options. With the defaults, 50-pixel tiles and 10 columns give a sheet 500 pixels wide.

## Use the report to inspect image changes

An opaque two-color sample plus one transparent RGBA patch can exercise both deduplication and the matte. The report distinguishes a white tile that came from a collected RGB value from the white padding at the end of an incomplete swatch row. Gradients or resampling can yield a long inventory that is still useful for auditing exact colors.

[TechArtTools overview](https://github.com/Hikohikoyan/TechArtTools/blob/4516dbf500fa559782b058b3a64375cae1b0cb12/README.md) · [RGB extraction](https://github.com/Hikohikoyan/TechArtTools/blob/4516dbf500fa559782b058b3a64375cae1b0cb12/LUT_Generator/ColorPlatteGen.py#L9-L35) · [Sort order, swatch sheet and report](https://github.com/Hikohikoyan/TechArtTools/blob/4516dbf500fa559782b058b3a64375cae1b0cb12/LUT_Generator/ColorPlatteGen.py#L38-L97)
