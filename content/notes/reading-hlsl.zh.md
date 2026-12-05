+++
title = "从 HLSL 声明读到一条着色指令"
description = "用一份固定版本的 Python 脚本看着色器的常量、采样器和几个运算指令。"
label = "图形工具"
series = "制作工具"
date = "2025-02-08"
date_label = "2025 年 2 月 8 日 · 代码提交"
archive_image = "/assets/gallery/hlsl-instruction.webp"
archive_image_credit = "根据 TechArtTools e8837fd 的规则绘制"
topics = ["shaders", "python", "tools", "open-source"]
+++

着色器排查有两个不同的问题。代码从哪里读取参数和采样器？这些值在一条指令里做了什么？TechArtTools 里的 HLSL 读取器用两个步骤来找。这里的例子对应 [2025 年 2 月 8 日的提交](https://github.com/Hikohikoyan/TechArtTools/commit/e8837fdb44ee325bdaa65f65630557b6b2cfae70)。

## 先看着色器读什么

Python 脚本在输入文本里匹配 `cbuffer`、`sampler` 和 `struct`，把匹配到的声明去重。排查时可以先看哪些参数来自常量缓冲区、用了什么采样器，再往下读具体计算。[查看声明提取](https://github.com/Hikohikoyan/TechArtTools/blob/e8837fdb44ee325bdaa65f65630557b6b2cfae70/ShaderReader/ReadHLSL.py#L14-L21)。

## 再看一条指令算什么

脚本把 `rcp(x)` 读成倒数 `1 / x`，把 `rsqrt(x)` 写成 `1 / sqrt(x)`。遇到 `Sample` 或 `Load` 等字样也会加注释，方便沿相关语句回看纹理读取。生成的文本适合人工检查。编译结果和数值行为仍应在着色器环境中验证。[查看替换规则](https://github.com/Hikohikoyan/TechArtTools/blob/e8837fdb44ee325bdaa65f65630557b6b2cfae70/ShaderReader/ReadHLSL.py#L81-L99)。

![图示展示读取器处理着色指令的例子](/assets/gallery/hlsl-instruction.webp)

*根据公开代码的替换规则绘制。*
