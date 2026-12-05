+++
title = "从 Unreal 材质参数生成 Unity Shader 文件"
description = "阅读 TechArtTools 公开转换器，追踪复制出的材质节点字段怎样写成两份可以分别检查的 Unity 文件。"
label = "GitHub 技术笔记"
series = "TechArtTools · 着色器工具"
date = "2025-02-08"
date_label = "2025-02-08 · 转换器公开提交"
topics = ["unreal", "shaders", "materials", "tools", "python", "open-source"]
+++

## 从复制出的字段开始

TechArtTools 的 README 以从 Unreal 材质编辑器复制节点为入口。公开代码里的过滤器还会读取一份 HLSL。工具保留预先指定的节点字段，插入一道分隔符，再附上筛选过的着色器文本。中间文件只保存了转换器需要的字段，两类输入也有各自的位置。

## 追踪一个参数怎样进入两份文件

生成器会把参数名、默认值以及相关信息装进一份记录。同一份记录参与两个输出。`gen.shader` 写材质侧看到的 ShaderLab 属性，`gen.cginc` 写给着色代码使用的声明。例如，公开类型表把纹理映射为 ShaderLab 的 `2D` 属性和 include 内的 `sampler2D`。默认贴图可由采样器类型选择，缺省时用白色。

代码还会用字符串转换表处理筛选出来的 Unreal 材质表达式，再把输出放进填充片元及着色上下文的函数。这个版本生成的 Pass 使用 `ForwardBase`。属性与声明能对上之后，实际受光仍取决于 Pass、包含文件、着色器关键字和引擎输入。

## 按输出顺序检查

可以先用一份简单样例，核对 ShaderLab 的一个属性与 include 声明是否对应，再检查引擎拿到了什么值。最后固定默认参数看一组对照画面，再单独改一个输入。这样可以判断差异最先出在文件生成、参数绑定还是着色计算。

[转换器 README](https://github.com/Hikohikoyan/TechArtTools/blob/e8837fdb44ee325bdaa65f65630557b6b2cfae70/README.md) · [材质图字段过滤](https://github.com/Hikohikoyan/TechArtTools/blob/e8837fdb44ee325bdaa65f65630557b6b2cfae70/ShaderCodeConvertor/UnrealMaterialGraphFilter.py#L81-L120) · [属性与 include 生成](https://github.com/Hikohikoyan/TechArtTools/blob/e8837fdb44ee325bdaa65f65630557b6b2cfae70/ShaderCodeConvertor/UnityShaderGenerator.py#L131-L258)
