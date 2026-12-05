+++
title = "先给候选排序，再检查孔是否贯穿"
description = "三种用代码构造的 STEP 测试件，将图文检索和贯穿孔的实际检查拆成两步。"
label = "GitHub 技术笔记"
series = "研究复现"
date = "2026-12-05"
date_label = "2026 年 12 月 · 公开资料复核"
topics = ["cad", "geometry", "computer-vision", "reproducibility", "open-source"]
+++

图像检索能找出一块看着有孔的板。审核时如果要确认直径 8 mm 的孔是否贯穿板厚，还需要做几何测量。Hard-CAD 的这个公开示例用源码构造了三个测试件，把两步放在一起看。 [公开示例](https://github.com/Hard-CAD/hard-cad/blob/e67ec6d0f8d995157a8f7c15562ea9728b46b50b/examples/semantic_binding/README.md)

## 让测试件只在孔这一处有差别

三块板的外形都是 36 × 24 × 6 mm。第一块有一个直径 8 mm 的贯穿孔。第二块的孔径相同，深度只有 4 mm。第三块保留为实心板。生成器分别导出三块板的 STEP，还以已知间距把它们放进一个装配体。尺寸和构造都可以直接查看。 [测试件生成源码](https://github.com/Hard-CAD/hard-cad/blob/e67ec6d0f8d995157a8f7c15562ea9728b46b50b/examples/semantic_binding/generate_demo.py)

## 检索负责排顺序，几何负责出判定

运行脚本使用预训练的 CLIP 图文模型，为两条文本查询给三个实体排序。用于检索的渲染视图经过居中和尺度归一化，画面里不保留绝对尺寸。后续由 FreeCAD 检查指定的直径 8 mm 贯穿区域里有多少材料。按测试件的构造，预期贯穿孔通过，盲孔和实心板不通过。这个预期只约束几何检查，检索排序由模型实际输出。 [示例运行源码](https://github.com/Hard-CAD/hard-cad/blob/e67ec6d0f8d995157a8f7c15562ea9728b46b50b/examples/semantic_binding/run.py)

## 在反馈记录中保留失败的是哪条条件

几何检查失败时，示例把未满足的孔条件和对应的源文件摘要一起保留，同时把绑定错误标签留空。指定孔域内有材料，是对已知实体和区域的测量。要进一步判断工程文档是否指错了实体，还需要单独的对应标注。这三个测试件可以直接展示这一区别，素材也无需用到工业模型。 [示例中的反馈记录逻辑](https://github.com/Hard-CAD/hard-cad/blob/e67ec6d0f8d995157a8f7c15562ea9728b46b50b/examples/semantic_binding/run.py)
