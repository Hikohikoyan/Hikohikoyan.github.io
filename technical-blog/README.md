# 技术博客

中英文 Markdown 源稿放在 `notes/`，用相同短名保存 `.zh.md` 和 `.en.md`。站点在索引中列出这些文章，并为每篇生成正文和评论入口。只把确认可公开的稿件放进这个目录。

## 新增和更新

复制一对现有文章可沿用 TOML 元信息格式。`date_label` 用来区分制作记录和复盘。两种语言用相同的 `topics` 关键词 ID，标签以 `build.py` 的 `BLOG_TOPICS` 为准。保留短名可以让已有链接继续可用。公开 GitHub 文档整理稿在正文链接到固定提交的 README 或源码。在 `v2` 运行 `python build.py --zip` 生成本地页面和发布包。

## 配图

在 `gallery.toml` 或对应的 `gallery-github-*.toml` 为每篇填写至少三组 `[[短名]]`。第一张会出现在索引卡片上。现有图片填写 `path` 和中英文图注。技术示意图填写中英文图注以及对应的 `nodes_en`、`nodes_zh`。对照图加上 `layout = "compare"`。图注保留素材作者和许可。
