+++
title = "为什么 CAD 总分变好了，零件反而不合格"
description = "以 Hard-CAD 论文中的一对真实修订为例，解释整体重叠分数与局部要求各自回答什么问题。"
label = "研究笔记"
series = "几何验证"
date = "2026-11-30"
date_label = "2026-11-30 · 研究解读"
related = "hard-cad"
archive_image = "/assets/resources/cad15-overlap-cut.webp"
archive_image_credit = "论文实测结果图解"
topics = ["cad", "geometry", "data", "reproducibility"]
+++

想象一个零件，侧面需要留出一条槽。修订后，外形和图纸更接近了一些，槽里却多出一块材料。只看总分，容易把这次修订判成小幅改进。可如果这条槽要留给另一个部件，零件就得返工。

## 看清局部间隙

![两组金属夹具中的定位销与内侧壁留有不同的间隙](/assets/illustrations/hard-cad-local-clearance.webp)

*局部间隙的 AI 生成示意图。下文的实测案例来自一处侧切。*

## 看一对真实的修订

在 Hard-CAD 里，我和 Jiayao Zhang 用同一套要求检查修订前后的模型。论文里的 `cad15` 案例中，整体体积重叠分数从 0.229885 升到 0.230011。原本留空的侧切区域却多了 28.27 mm³ 材料，未通过检查。重叠分数是共有体积占两者合并体积的比例，切口检查只测量指定范围内的材料。

## 对照两项测量

![cad15 侧切区域示意图。整体重叠从 0.229885 上升到 0.230011，要求留空的区域新增 28.27 立方毫米的材料。](/assets/resources/cad15-overlap-cut.webp)

*几何为示意，测量值来自 [Hard-CAD 论文](https://doi.org/10.1016/j.cag.2026.104824)第 6.4 节。*

## 先找出必须单独检查的要求

评审前，先写清楚哪些部位必须管用。对这个侧切来说，要记下应当留空的范围。前后两个版本按同一条件检查，把测量值和总分放在一起。这样评审者既能看到外形更接近目标，也能指出零件应该返工的具体原因。

论文筛选出 41 对可分析修订。这个案例说明了一种值得留意的失效方式。要判断它在别的数据中多常见，还需要另做抽样。[试做简化间隙检查](/work/hard-cad/#geometry-demo) · [读修订证据笔记](/notes/cad-revision-evidence/)。
