+++
title = "从波动方程到三种 Shader 视图"
home_title = "波场模拟与 GLSL 渲染"
description = "拆解归档的三维波场，以及阻尼波动方程在 WebGL 2 中的求解和着色。"
label = "实验笔记"
series = "实时模拟"
date = "2026-11-30"
archive_image = "/assets/covers/wave-field.webp"
archive_image_credit = "WebGL 实验截帧"
topics = ["webgl", "simulation", "shaders"]
+++

这个 WebGL 原型把模拟状态和最终画面分开。点水面会激发一道波纹，波前沿网格传播并遇到障碍物。再次激发的波纹与前一组波纹共同作用，因为它们更新的是同一张高度场。

## 在 GPU 上推进高度场

有限差分求解器在 192 × 192 的网格上以每秒 60 个模拟步推进二维阻尼波动方程。每格读取四邻域以及当前、上一时刻的高度。外缘吸收波动，两处圆柱产生局部反射。两张纹理在每步交换读写角色。

每个 RGBA8 像素打包两个 16 位有符号高度，以便使用 WebGL 2 上较通用的渲染目标。模拟精度受编码限制，障碍物和边界使用简化条件。

## 对照同一时刻的三种视图

- **着色**对 128 × 128 的网格做顶点位移，再通过中心差分重建法线，利用随观察角度变化的反射显出细微坡度。
- **波高**直接显示标量场，沿用同一相机和模拟状态。
- **法线**显示表面局部朝向。暂停后可以和同一时刻的波高仔细对照。

## 看实际实现

[查看高度场求解和 GLSL 渲染源码](/assets/samples/wave/wave-field.js)，其中包含四邻域更新和高度编码。[查看交互视图源码](/assets/samples/wave/wave-viewer.js)可了解模拟步进、输入处理和视图切换。

## 参考

Three.js 官方 Compute Water 演示提供了 GPU 状态缓冲交替读写的参考。本站为 WebGL 2 编写了独立的 GLSL 渲染、求解器和场景布局。 [Three.js Compute Water](https://threejs.org/examples/webgpu_compute_water.html)
