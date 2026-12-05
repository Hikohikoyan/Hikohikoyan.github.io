+++
title = "把成对图像的颜色映射写进 LUT"
description = "拆解 TechArtTools 公开原型的分箱、目标色平均和 RGB 切片布局，并说明未覆盖颜色会怎样。"
label = "GitHub 技术笔记"
series = "TechArtTools · 色彩处理"
date = "2026-04-07"
date_label = "2026-04-07 · 公开代码"
topics = ["rendering", "materials", "data", "python", "open-source"]
+++

## 先对齐像素，再按颜色分组

TechArtTools 的第一版 LUT 生成器把两张逐像素对齐的图当作颜色变换的样本。每一个来源像素都对应目标图上相同坐标的像素。脚本将 OpenCV 的 BGR 转为 RGB，再归一化到 0–1 计算。

默认使用 32 × 32 × 32 个格子。每个来源通道乘以 31 后取整数，得到对应格子的坐标。同一格收到多个目标颜色时，输出它们的平均值。对齐是这套方法的前提。只要物体移动，原来对应同一表面的两个像素就会错配，而计算仍会把它们混进平均值。

## 在纹理里定位一个三维格子

32 × 32 × 32 的色彩立方体写成 1024 × 32 的图。索引为 `(r, g, b)` 的格子对应 `x = 32r + b`、`y = g`。R 决定横向分块，B 是块内的列，G 是像素行。先选几组坐标明确的色块定位，能把布局错误与颜色估计误差分开。

## 复查输入没有覆盖的格子

原型先把整张色彩立方体初始化为零，再对包含空格子的完整网格建立插值器。填充循环正好查询这些空格子的原网格坐标。在未观测格点上，除了浮点舍入误差，查出的仍是原来存的零。这种填充对颜色覆盖不足的样本帮助很有限。

灰阶色带是一个好检查。它只经过立方体里的一条线，饱和色所在的区域没有实测样本。检查输出时，可以在 LUT 条带旁一起记录有样本的格子数。

[TechArtTools 项目说明](https://github.com/Hikohikoyan/TechArtTools/blob/4516dbf500fa559782b058b3a64375cae1b0cb12/README.md) · [分箱、插值和纹理排列](https://github.com/Hikohikoyan/TechArtTools/blob/4516dbf500fa559782b058b3a64375cae1b0cb12/LUT_Generator/LUT_Gen.py#L6-L78)
