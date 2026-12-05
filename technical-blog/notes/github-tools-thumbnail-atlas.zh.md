+++
title = "给 Unreal 缩略图集配一张索引表"
description = "拆解 ThumbnailHelper 如何给 TGA 导出图分组，用 Pillow 装配图集，再把每个槽位的来源记进 JSON。"
label = "GitHub 技术笔记"
series = "ThumbnailHelper · Unreal 工具"
date = "2024-02-26"
date_label = "2024-02-26 · 公开代码"
topics = ["unreal", "tools", "python", "open-source"]
+++

## 一张图配一份索引

ThumbnailHelper 仓库里有一个处理资源缩略图的批处理脚本。输入是 TGA 文件目录和每组图数。每组输出一张 PNG 和一份 JSON。PNG 显示缩略图，JSON 记录每个槽位的来源文件名，空槽记为 null。

索引键用行和列表示。例如 `"0,1"` 对应第一行的第二个位置。脚本沿用目录枚举顺序。目录改动后，第一格不一定还对应同一张图，消费端应始终把本次输出的 PNG 和 JSON 配对使用。

## 从代码还原画布尺寸

脚本取一个不小于组内图数的最小二次幂作为网格边长，用 Pillow 的 Lanczos 把每张图裁切至正方形。放置间距为 `256 / grid_size`，整张画布的边长却是 `256 × grid_size`。

以一组三张图为例，网格边长是 4，缩略图单格是 64 × 64，输出 PNG 是 1024 × 1024。网格用到的区域在左上角 256 × 256 内，画布其余部分是黑色。如果要根据 JSON 反推像素位置或 UV，直接把格子按整图宽度等分会取错位置。

## 用三张色块验收

三张颜色不同的测试图足以检查键的行列顺序、放置间距和空槽。末组图数可能不同，脚本会重新计算网格和画布尺寸，消费端应读取该组配套的 PNG。

[ThumbnailHelper 项目说明](https://github.com/Hikohikoyan/ThumbnailHelper/blob/b68a124844753e4ced1d6ae54f24bc1628b5e8d1/README.md) · [网格和图像放置](https://github.com/Hikohikoyan/ThumbnailHelper/blob/d7b17ab6ab8ba1fa7cc1cea820cebccfe5ee588a/Content/Python/merge_thumbnails.py#L6-L45) · [PNG 与 JSON 输出](https://github.com/Hikohikoyan/ThumbnailHelper/blob/d7b17ab6ab8ba1fa7cc1cea820cebccfe5ee588a/Content/Python/merge_thumbnails.py#L59-L85)
