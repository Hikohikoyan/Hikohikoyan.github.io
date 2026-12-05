+++
title = "MeowTodo 首页怎样显示一条任务"
description = "从微信小程序的公开 README 和首页模板回看任务字段、星级显示，以及排序应该由哪一层负责。"
label = "GitHub 技术笔记"
series = "界面与数据"
date = "2020-07"
date_label = "2020-07 · 公开代码存档"
topics = ["interfaces", "data", "hci", "open-source"]
+++

MeowTodo 是我在 2020 年做过的微信小程序。我写了首页的任务列表模板。现在回看，最值得记下来的是 README 里打算怎样排任务，以及当时的首页实际读取了什么。[项目 README](https://github.com/Hikohikoyan/MeowTodoList/blob/08ec456dc3967e46b3edda4dd336c4b9040659a4/README.md#L4-L17) · [首页模板](https://github.com/Hikohikoyan/MeowTodoList/blob/08ec456dc3967e46b3edda4dd336c4b9040659a4/miniprogram/pages/index/index.wxml#L4-L28)

## 一条任务怎样进入页面

列表里的每条记录包含一个 `item`。首页逐条读取数据，左边放任务名和优先级星标，右边放分组和截止时间。星标的个数直接来自 `important`。因此同一条示例任务改分组时，只会改变右侧文字。这个阶段用页面内的示例数据就能检查布局，不必等接口接好。[首页示例数据](https://github.com/Hikohikoyan/MeowTodoList/blob/08ec456dc3967e46b3edda4dd336c4b9040659a4/miniprogram/pages/index/index.js#L11-L55)

## 把排序留在数据这一层

README 写下了排序设想，先看距离截止时间有多久，再看紧急程度、重要程度和加入时间。公开模板按收到的列表顺序循环，星标只负责显示。打开这份代码可以核对字段到页面的对应关系。端到端的排序仍要用独立的输入和预期结果来检查。

## 今天会先检查什么

如果重做，我会用两条截止时间相同的模拟任务检查第二排序条件，再换一组只改变重要度的任务。最后把空列表、空截止时间和星级越界也放进测试数据。这样可以单看排序结果，也能单看一行任务在窄屏上是否还读得清。
