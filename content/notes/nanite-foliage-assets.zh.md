+++
title = "Nanite 植被转换中的几何选择"
description = "植被卡片转换为实际网格时，怎样检查轮廓、拓扑和在引擎中的表现。"
label = "技术文章"
series = "程序化资产"
date = "2023"
date_label = "2023 · UE Fest 公开分享"
archive_image = "/assets/covers/nanite-leaf-mesh.webp"
archive_image_credit = "Jiayao Zhang 与 Hiko · CC BY-SA 4.0"
topics = ["geometry", "rendering", "unreal", "houdini"]
+++

Nanite Tree Pipeline 是我和 Jiayao Zhang 合作的项目。我们希望把传统植被卡片转换成可用于 Unreal Engine 5 Nanite 的叶片几何，并保留艺术家能调整的入口。工程做法在 2023 年 UE Fest 分享，公开项目页提供了代码和示例。

## 从卡片恢复几何

管线在 Houdini 中重建顶点分布，再处理面合并和细节层级。现有卡片和透明遮罩仍然给出了有用的剪影信息。转换后需要回到引擎中检查叶片的外形、顶点动画和材质表观，确认换了表示方式之后，原有的设计仍然可读。

![简化前后相叠的叶片几何](/assets/covers/nanite-leaf-mesh.webp)

*叶片网格对照 · Nanite Tree Pipeline · Jiayao Zhang 与 Hiko。*

## 说明对照的条件

公开演示对照了生成网格配不透明叶材，与传统流程网格配遮罩叶材。这个对照有助于讨论整条制作方案在给定条件下的表现。要判断收益来自哪项变化，还需要分别对照网格、材质和动画。

这种把结果拉回到具体转换条件的习惯，也延续到后来对 CAD 修订的检查。

[公开项目页与代码](https://nanitetree.github.io/) · [CAD 修订证据笔记](/notes/cad-revision-evidence/)
