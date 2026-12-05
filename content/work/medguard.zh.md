+++
title = "MedGuard · Android 本地化语音交互"
description = "我为 Gemma 4 黑客松团队的 Android 原型加入中英文界面资源与本地化语音交互。"
label = "团队原型 · Gemma 4 Good Hackathon"
date = "2026-05-18"
period = "2026 年 5 月 · Kaggle 参赛提交"
order = 4
role = "参赛文档共同作者 · Android 本地化与语音交互"
result = "Android 改动已合并，团队提交已公开"
proof_anchor = "section-2"
proof_label = "查看我的代码贡献"
source = "https://www.kaggle.com/competitions/gemma-4-good-hackathon/writeups/medical-guard"
source_label = "阅读 Kaggle 参赛提交"
image = "/assets/gallery/medguard-localized-voice.webp"
image_width = 1200
image_height = 720
image_alt = "Android 中英文语言设置、语音识别回调与聊天界面状态之间的关系图"
image_caption = "根据 MedGuard 已合并的拉取请求绘制的本站示意图。"
+++

## 团队原型

我们以「Medical Guard」为名参加 Gemma 4 Good Hackathon，用 Android 原型探索怎样在手机端运行 Gemma 4。Kaggle 公开参赛文档列我为共同作者，团队仓库由 Jiayao Zhang 托管。 [Kaggle 参赛文档与署名](https://www.kaggle.com/competitions/gemma-4-good-hackathon/writeups/medical-guard) · [团队仓库](https://github.com/jiayaozhang/MedGuard)

## 我的贡献

我加入了中英文资源与 Android 应用语言配置，提交了本地化语音交互模式。识别回调会报告监听和识别状态，聊天界面在等待转写时可以显示当前步骤。拉取请求于 2026 年 5 月 14 日合并。 [已合并的请求及文件改动](https://github.com/jiayaozhang/MedGuard/pull/1/files) · [本地化语音交互提交](https://github.com/jiayaozhang/MedGuard/commit/a9c3a0c7d5786fde2b945716a62ff9cd10f6a5ba)

## 手机端运行的边界

模型就绪后，团队原型通过 MediaPipe 在手机上运行 Gemma 4。我也提交了首次启动时的模型安装流程，让界面可以在推理就绪前显示安装进度。语音识别由 Android 的独立系统服务负责。即使应用优先请求离线识别，系统仍可能根据设备和已装语言包调用在线识别服务。 [首次模型安装提交](https://github.com/jiayaozhang/MedGuard/commit/5c7a784f71b512d4d125ae840091a0377d8e95f7) · [合并版本的语音服务](https://github.com/jiayaozhang/MedGuard/blob/1d32e22a20ad20e07c16c9cad9ab41f15165961a/app/src/main/java/com/medguard/service/VoiceService.kt#L11-L20)
