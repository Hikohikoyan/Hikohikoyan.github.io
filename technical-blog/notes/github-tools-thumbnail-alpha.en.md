+++
title = "Keying a Background for Transparent Thumbnails"
description = "How a ThumbnailHelper script resamples PNGs, checks a background key, and writes an RGBA thumbnail."
label = "GitHub technical note"
series = "ThumbnailHelper · Image processing"
date = "2024-02-26"
date_label = "26 Feb 2024 · Public code"
topics = ["unreal", "rendering", "tools", "python", "open-source"]
+++

## Work on the alpha mask

ThumbnailHelper’s PNG script prepares thumbnails for transparent backgrounds. It converts the image to RGBA and fits it into a square at twice the input height. It then visits each pixel and collects the available neighbors in a 3 × 3 window. Pixels matching the RGB key `(0, 1, 0)` become transparent black. Pixels left by the mask keep their existing RGBA values. After processing, the script resamples again and writes a suffixed PNG.

## Check what the neighbor rule accepts

The second test sums the RGB channels in the neighborhood and divides each sum by the number of nonzero samples in that channel. In this version, every channel is compared with the same `0.5` bound. With integer RGB inputs, the mean of any nonzero samples is at least 1. The second test therefore also clears an all-black RGB neighborhood. Thin dark details call for particular attention because the decision depends on pixel color and its neighbors.

Useful fixtures include a solid key field, a black detail bordered by a brighter color and a dark edge against the background. A checkerboard behind the output exposes alpha differences that a black preview can conceal.

## Verify the rectangle case

Pillow takes target dimensions in width–height order. The final fit passes the original height first. A non-square input therefore comes back with swapped output dimensions, following an intermediate square fit. Verify both the alpha mask and image dimensions with a non-square test asset.

[ThumbnailHelper overview](https://github.com/Hikohikoyan/ThumbnailHelper/blob/b68a124844753e4ced1d6ae54f24bc1628b5e8d1/README.md) · [Input fit and neighborhood scan](https://github.com/Hikohikoyan/ThumbnailHelper/blob/d7b17ab6ab8ba1fa7cc1cea820cebccfe5ee588a/Content/Python/convet_rgba.py#L12-L45) · [Color key and output fit](https://github.com/Hikohikoyan/ThumbnailHelper/blob/d7b17ab6ab8ba1fa7cc1cea820cebccfe5ee588a/Content/Python/convet_rgba.py#L47-L98)
