+++
title = "An Unreal Thumbnail Atlas with a Lookup Table"
description = "How ThumbnailHelper groups TGA exports, places the thumbnails in a Pillow canvas, and records the source of each slot in JSON."
label = "GitHub technical note"
series = "ThumbnailHelper · Unreal tools"
date = "2024-02-26"
date_label = "26 Feb 2024 · Public code"
topics = ["unreal", "tools", "python", "open-source"]
+++

## Pair the image with a key

ThumbnailHelper includes a batch script for exported asset thumbnails. Its input is a directory of TGA files and a group size. Each group produces a PNG plus a JSON dictionary. The image shows the grid. The dictionary connects a slot back to the basename of the image it came from. An empty slot gets a null value.

The lookup keys follow row and column, such as `"0,1"` for the second position in the first row. The script takes files in directory enumeration order. The first slot can change when the directory changes, so keep each PNG with the JSON from the same run.

## Read the dimensions from the code

The grid side is the smallest power of two at least as large as the number of images in the current group. The script fits each image to a square with Pillow’s Lanczos resampler. Placement uses a pitch of `256 / grid_size`, while the canvas side is `256 × grid_size`.

For a group of three images, the grid side is 4, the tile is 64 × 64, and the PNG is 1024 × 1024. The populated grid fits inside a 256 × 256 area at the top left. The remaining canvas area stays black. That distinction matters if a reader derives UVs or pixel positions from the JSON. Multiplying by the full atlas width would put the slots in the wrong place.

## Check a small fixture

A three-image fixture with distinct colors makes it easy to check row and column order, placement pitch and null slots. The script chooses a canvas size anew for each group, so use the matching PNG dimensions when consuming the output.

[ThumbnailHelper overview](https://github.com/Hikohikoyan/ThumbnailHelper/blob/b68a124844753e4ced1d6ae54f24bc1628b5e8d1/README.md) · [Grid sizing and placement](https://github.com/Hikohikoyan/ThumbnailHelper/blob/d7b17ab6ab8ba1fa7cc1cea820cebccfe5ee588a/Content/Python/merge_thumbnails.py#L6-L45) · [PNG and JSON output](https://github.com/Hikohikoyan/ThumbnailHelper/blob/d7b17ab6ab8ba1fa7cc1cea820cebccfe5ee588a/Content/Python/merge_thumbnails.py#L59-L85)
