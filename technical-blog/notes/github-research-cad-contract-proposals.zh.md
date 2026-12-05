+++
title = "一层 JSON 代码围栏怎样影响 CAD 评估"
description = "Hard-CAD 固定同一批模型回复，只改变接口接收回复的方式，再比较结果。"
label = "GitHub 技术笔记"
series = "研究复现"
date = "2026-12-05"
date_label = "2026 年 12 月 · 公开资料复核"
topics = ["cad", "data", "interfaces", "reproducibility", "open-source"]
+++

接口拒绝一条模型回复时，其中的项目可能还没经过内容检查就退出了评估。我们在 Hard-CAD 的提议实验里把这一步单独拿出来看。实验用了 30 条模板描述，零件编号、坐标和单位都是显式的，人工编写的参考配方一共定义了 61 项切除操作。 [公开实验说明](https://github.com/Hard-CAD/hard-cad/blob/e67ec6d0f8d995157a8f7c15562ea9728b46b50b/examples/contract_proposals/README.md)

## 固定同一批回复

严格 JSON 接口接收了 30 条回复中的 22 条，匹配到 61 项参考操作中的 41 项。8 条回复被整条拒收。算召回率时，分母仍保留全部 61 项参考操作。全样本精确率记为不可用，因为被拒回复里的提议数量没有经过确认。

事后比较的另一条解码路径只移除完整的一层外部 JSON 代码围栏。它复用原回复，既不重新调用模型，也不修正字段。在这批受控数据上，解码后匹配到全部 61 项参考操作。这个对照测出的是接口对回复格式的敏感程度。换成自由撰写的工程描述，需要单独验证。 [冻结的实验比较与范围](https://github.com/Hard-CAD/hard-cad/blob/e67ec6d0f8d995157a8f7c15562ea9728b46b50b/examples/contract_proposals/README.md)

## 追踪格式变化怎样传到测量层

下游记录覆盖 99 个归档 CAD 端点。在 169 个适用的要求实例中，严格解析路径覆盖了 119 个，另有 50 个在该路径下不可用。解码后，归档对照覆盖了 169 个适用实例的局部判定。研究还分别保留了不适用的端点和布尔运算不可测的端点。否则，接口没收到可用数据和几何真的不满足要求就容易被记成一回事。 [下游计数和样本范围](https://github.com/Hard-CAD/hard-cad/blob/e67ec6d0f8d995157a8f7c15562ea9728b46b50b/examples/contract_proposals/README.md)

## 重算之前先核对输入身份

Jiayao Zhang 实现的复核程序固定协议和结果文件，用配方重建提示，再从逐项记录检查汇总。它还检查解码组与严格组是否指向同一批回复。链接版本可以查看复核代码。实际运行还需要配套的协议和逐项结果文件，这些文件在该版本中缺失。 [固定版本的复核源码](https://github.com/Hard-CAD/hard-cad/blob/e67ec6d0f8d995157a8f7c15562ea9728b46b50b/examples/contract_proposals/replay.py) · [论文与作者贡献](https://doi.org/10.1016/j.cag.2026.104824)
