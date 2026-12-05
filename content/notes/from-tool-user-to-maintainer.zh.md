+++
title = "从工具使用者到工具维护者"
description = "从着色器工具和编辑器动作的公开记录，回看参数怎样变得可检查，以及 Fork 值得维护的边界。"
label = "技术回顾"
series = "制作工具"
date = "2026-11-30"
date_label = "2026-11-30 · 工具回顾"
related = "ue-editormcp"
archive_image = "/assets/resources/ue-action-schema.webp"
archive_image_credit = "注册表查询结果图解"
topics = ["tools", "unreal", "open-source", "python"]
+++

2025 年 2 月，我在 TechArtTools 加了 HLSL 读取器，也改了着色器参数的打包逻辑。我熟悉输入时，可以直接看生成的着色器来排查转换结果。要让别人接手，就得把这些输入、输出和例子也维护起来。[2025 年 2 月的提交](https://github.com/Hikohikoyan/TechArtTools/commit/e8837fdb44ee325bdaa65f65630557b6b2cfae70)。

## 给每个操作留一处检查点

UEEditorMCP 继承的动作注册表给了一个具体例子。搜索 `create blueprint`，首条结果是 `blueprint.create`。读取它的参数定义，就能知道名称和父类是必填项，示例还交代了填法。查找、看参数和执行是三步，遇到陌生操作时可以在修改资产前多检查一次，熟悉的动作序列则可以批量执行。

## 读取参数定义

![UEEditorMCP 注册表的只读运行结果，创建蓝图是首条搜索结果，必填参数为名称和父类。](/assets/resources/ue-action-schema.webp)

*根据公开分支 `53c72e96` 版本的注册表输出绘制。*

## 决定 Fork 值得长期维护什么

公开 Fork 留下了上游历史，也让别人能找到实验所用的版本。长期维护则需要额外投入。判断一项本地改动值不值得保留时，我想先看一个小例子，留下修改前的资产、执行的动作和修改结果，必要时附上编译输出。对更多人有用的独立修复，随后可以提给上游。做可复跑的例子，也是在练习怎样让别人检查和复用我的研究工具。[阅读 UEEditorMCP 案例](/work/ue-editormcp/)。
