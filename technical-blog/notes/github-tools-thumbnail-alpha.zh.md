+++
title = "用背景色键生成透明缩略图"
description = "拆解 ThumbnailHelper 的 PNG 脚本，说明重采样、背景色与邻域判断怎样改变缩略图的 Alpha。"
label = "GitHub 技术笔记"
series = "ThumbnailHelper · 图像处理"
date = "2024-02-26"
date_label = "2024-02-26 · 公开代码"
topics = ["unreal", "rendering", "tools", "python", "open-source"]
+++

## 从 Alpha 遮罩入手

ThumbnailHelper 的 PNG 脚本把图像转为 RGBA，再按原图高度的两倍裁切和重采样到一个正方形。逐像素扫描时，它收集 3 × 3 窗口中实际存在的邻点。命中背景色键 `(0, 1, 0)` 的像素写成透明黑，其余像素由邻域条件决定是否保留原来的 RGBA。处理后再次重采样，另存带后缀的 PNG。

## 看清邻域条件

另一条判断分别累计邻域的 R、G、B，并按该通道的非零样本数求平均。当前脚本给三个通道都设了 `0.5` 的上界。输入的 RGB 是整数，只要某通道有非零样本，非零项的平均值就至少是 1。这条判断额外清除的是 RGB 全黑的邻域。深色细节因此值得单独检查。

测试可以准备一块纯背景键色、亮色包围的黑色细线，再加一条和背景相接的暗边。把输出叠到棋盘格上，能看清黑底预览容易遮住的透明差别。

## 留一张非方图测试

Pillow 的目标尺寸接收宽、高。脚本在最后一次裁切重采样时把原图高度放在前面。非方形输入先经过正方形的中间图，输出的宽和高也会互换。验收时可以用一张非方形测试图同时核对尺寸和 Alpha。

[ThumbnailHelper 项目说明](https://github.com/Hikohikoyan/ThumbnailHelper/blob/b68a124844753e4ced1d6ae54f24bc1628b5e8d1/README.md) · [输入重采样与邻域扫描](https://github.com/Hikohikoyan/ThumbnailHelper/blob/d7b17ab6ab8ba1fa7cc1cea820cebccfe5ee588a/Content/Python/convet_rgba.py#L12-L45) · [键色、判断与输出](https://github.com/Hikohikoyan/ThumbnailHelper/blob/d7b17ab6ab8ba1fa7cc1cea820cebccfe5ee588a/Content/Python/convet_rgba.py#L47-L98)
