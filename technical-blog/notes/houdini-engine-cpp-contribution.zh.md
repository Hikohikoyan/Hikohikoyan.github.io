+++
title = "Houdini HDK C++ 减面接入"
description = "为 Nanite Tree Pipeline 接入 Houdini 19.0.383 的 C++ 网格简化，记录一个由 794 面减到 197 面的公开样例。"
label = "技术笔记"
series = "程序化资产 · Houdini · C++"
date = "2024-02-29"
date_label = "2024-02-29 · 项目提交（UTC+8）"
archive_image = "/assets/covers/nanite-leaf-mesh.webp"
archive_image_credit = "Jiayao Zhang 与 Hiko · CC BY-SA 4.0"
topics = ["houdini", "cpp", "geometry", "open-source"]
+++

## 背景

Nanite Tree Pipeline 是我与 Jiayao Zhang 合作的工具。它把传统植被卡片转换成可供 Unreal Engine 5 使用的叶片几何。项目于 2023 年 UE Fest 分享。我编写了 Houdini 和 Unreal 使用指南，后来更新了项目的 C++ 网格简化工具，使其能用于 Houdini 19.0.383。

## Houdini 接入

使用指南负责让美术人员找到输入、参数和输出。C++ 部分还要适配 Houdini 的节点以及该版本加载的动态模块。我在 NaniteTree 仓库提交了网格简化代码和构建配置，并提供 Houdini 19.0.383 对应的模块产物。改动面向这条项目管线。

[查看 NaniteTree 项目提交](https://github.com/jiayaozhang/NaniteTree/commit/a97e96a888554104c4c4a8b7e7d9b1ea66adb219)

## 一个具体的取舍

选取同一片叶子，描出边界再三角化，得到 794 面。把简化目标设为 25% 后，该样例保留了 197 面。检查时可以对照面数，也能直接看出局部轮廓的变化。两项读数对应一个样例，材质、动画、LOD 和性能还要分别在下游场景检查。

![Nanite Tree Pipeline 公开的叶片网格叠图](/assets/covers/nanite-leaf-mesh.webp)

*叶片网格对照，Jiayao Zhang 与 Hiko。网页版本缩放并转为 WebP。 [原图](https://nanitetree.github.io/static/images/sample/nanitetree_compare25_leaf.png) · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)*

## 收获

我后来先看两处入口，一处是美术人员在哪里调整叶片，另一处是目标 Houdini 版本怎样加载节点。单叶检查通过后，再安排下游场景的验收。

[切换 794 面与 197 面的截图](/rendering/#rendering) · [项目页与署名](https://nanitetree.github.io/)
