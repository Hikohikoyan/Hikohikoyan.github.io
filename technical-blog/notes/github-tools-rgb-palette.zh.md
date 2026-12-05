+++
title = "从 PNG 和 TGA 提取精确 RGB 色板"
description = "拆解 TechArtTools 如何把输入统一成 RGB、按像素去重，再用同一排序生成色板和文本清单。"
label = "GitHub 技术笔记"
series = "TechArtTools · 图像工具"
date = "2026-04-07"
date_label = "2026-04-07 · 公开代码"
topics = ["tools", "data", "python", "open-source"]
+++

## 先决定什么算一种颜色

色板工具扫描一个目录中的 PNG 和 TGA。RGBA 图像按 Alpha 合到白底上，其他非 RGB 模式交给 Pillow 转换。脚本读取输出的像素，用同一份集合去重，得到整个目录里出现过的 RGB 三元组。

这是一份精确数值清单。两个颜色只要有一个通道差一级，就各占一格。同一个 RGB 在图里占了多大面积，清单都只记一次。RGBA 分支中的全透明像素合到白底后按白色计入。

## 固定排序和排版

脚本按红、绿、蓝依次降序排列。只要颜色集合相同，目录枚举顺序变化也不会改变色板顺序。格子从左向右、逐行填入，文本报告沿用同一排序。默认每格 50 像素、每行 10 格，色板宽度为 500 像素。

## 用报告定位图像变化

测试可以用两块不透明的纯色加一块透明区域，检查去重和白底合成。报告还可以区分作为输入采集的白色与最后一行尚未填满的白底。渐变或重采样会留下许多不同的 RGB，生成的长列表适合核对图像数值。

[TechArtTools 项目说明](https://github.com/Hikohikoyan/TechArtTools/blob/4516dbf500fa559782b058b3a64375cae1b0cb12/README.md) · [RGB 提取与去重](https://github.com/Hikohikoyan/TechArtTools/blob/4516dbf500fa559782b058b3a64375cae1b0cb12/LUT_Generator/ColorPlatteGen.py#L9-L35) · [排序、色板及报告](https://github.com/Hikohikoyan/TechArtTools/blob/4516dbf500fa559782b058b3a64375cae1b0cb12/LUT_Generator/ColorPlatteGen.py#L38-L97)
