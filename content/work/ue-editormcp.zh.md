+++
title = "UEEditorMCP"
description = "我用固定版本的动作注册表复跑了 Unreal 编辑器工具查找蓝图操作、核对必填参数的过程。"
label = "编辑器工具 · 开源"
date = "2026"
period = "2026 年 3 月 · 建立公开分支"
order = 2
role = "公开分支持有者 · 只读流程验证"
result = "加载 149 项动作定义，复现蓝图检索和必填项"
proof_anchor = "section-1"
proof_label = "复跑注册表检查"
source = "https://github.com/Hikohikoyan/UEEditorMCP"
source_label = "查看分支源码"
image = "/assets/resources/ue-action-schema.webp"
image_width = 1080
image_height = 608
image_alt = "搜索创建蓝图时注册表返回 blueprint.create。参数定义要求名称和父类。"
image_caption = "流程图依据 53c72e96 版本公开注册表的本地只读运行结果绘制"
+++

## 复跑注册表检查

只读验证加载了 149 项动作定义。首条结果是 `blueprint.create`，必填项是 `name` 和 `parent_class`。

在 `Python/ue_editor_mcp` 目录运行。[固定版本 53c72e96](https://github.com/Hikohikoyan/UEEditorMCP/tree/53c72e96a089c563b5c23b1bbca65ab36495fefa/Python/ue_editor_mcp/registry)

```python
from registry import get_registry
registry = get_registry()
first = registry.search("create blueprint")[0]["id"]
print(registry.count, first)
print(registry.get(first).input_schema["required"])
```

## 关键决策

- **保留可复跑的上游版本。** 我用公开分支保留既有提交历史，把验证固定到同一提交，方便他人重复查询。
- **执行前检查参数。** 上游工作流把搜索、读取定义和执行拆成三步。额外读取一次参数，能先弄清陌生动作需要的输入。熟悉的动作可以批量执行。

## 我编写的着色器工具

我在 TechArtTools 中增加了 HLSL 读取器，提取常量缓冲区、采样器和结构体声明，供后续转换使用。相关提交可以直接检查读取器的实现。[我的 TechArtTools 提交](https://github.com/Hikohikoyan/TechArtTools/commit/e8837fdb44ee325bdaa65f65630557b6b2cfae70)

[阅读工具维护复盘](/notes/from-tool-user-to-maintainer/)

## 局限与下一步

这次验证覆盖动作发现和参数查询。Unreal 编辑器集成来自 MIT 许可的上游项目，其架构基础为 UEBlueprintMCP。[UEEditorMCP 上游](https://github.com/yangskin/UEEditorMCP) · [UEBlueprintMCP](https://github.com/lilklon/UEBlueprintMCP)

正式接入制作流程前，下一步是在临时工程中运行一组有代表性的动作，并保存修改前后的蓝图及编译输出，供团队判断这套流程是否适用。
