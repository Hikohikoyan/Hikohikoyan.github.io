# Hiko Portfolio v2

## 预览和发布

直接打开 `site/index.html` 看英文站，或打开 `site/zh/index.html` 看中文站。也可以在此目录运行 `python -m http.server 4173 --bind 127.0.0.1 --directory site` 后访问 `http://127.0.0.1:4173/`。

首页用全屏轮播展示 Hard-CAD、《破浪》、Nanite、HLSL 工具、虚拟相机实验与技术博客。每张卡片先讲内容和个人分工，再展示配图或卡内演示及技术亮点。只通过卡片末尾明确标注的按钮打开正文。主图保持原比例。桌面滚轮与方向键左右浏览，手机使用原生上下滑动。拖动桌面卡片的文字区或打开「总览」，可以沿着弧形缩略视图选卡。

首页背景左上逐行显示履历，右下按随机顺序逐字输出已公开博客的完整段落，每次打开页面自动播放一轮。桌面可拖动露出的背景文字区翻阅。经历卡支持在两组记录之间跳转、用手柄拖动、用 J/K 浏览或暂停。首页保留 `#career-netease` 等分享入口，正文也有自己的路径和对应锚点。独立简历可打印为单页 A4。技术博客用连续的竖向阅读版式，文章配图可自动或手动切换。博客索引可搜索标题、主题或年份。

Hard-CAD 的 CAD30 卡片并排显示发布仓库的两张模型渲染，实测数值与通过状态作为网页文本呈现。两张图共用同一画幅和数据排版，局部结论与全局材料变化分开显示。[原始模型渲染与测量](https://github.com/Hard-CAD/hard-cad#a-void-can-clear-while-extra-material-grows)

Hard-CAD、Nanite Tree Pipeline 和 HLSL 读取器附有论文、演示、合作项目或代码提交。关于页列出工作与研究方向及公开联系方式。虚拟相机和 Nanite 网格对照有单独的交互页面。

「作品」打开[作品目录](site/zh/work/index.html)，可切换图集和列表。[《破浪》](site/zh/work/breakwater/index.html)收录短片、材质对照和委托方案。原有的中英文 services 链接会转到对应作品。预览随卡片进入视野播放，启用减少动态效果或省流量模式时保留静帧。

## 切换个人主页

使用现有的 `Hikohikoyan/Hikohikoyan.github.io` 仓库，主页地址继续用 `https://hikohikoyan.github.io/`。新版英文放在根路径，中文在 `/zh/`。旧的 `About Me.html` 与 `tag/About Me.html` 跳转到个人档案。[个人主页仓库](https://github.com/Hikohikoyan/Hikohikoyan.github.io)

1. 从 `main` 开迁移分支，把 `hiko-portfolio-v2-github-source.zip` 的内容放到仓库根目录并提交。核对新工作流 `.github/workflows/pages.yml`，从迁移分支移除旧 Notablog 工作流 `.github/workflows/man.yaml`。保留当前 `doc` 分支供回退。
2. 合并进入 `main`，到 **Settings → Pages → Build and deployment → Source** 选择 **GitHub Actions**。在 **Actions → Hiko Portfolio Pages** 选择 `main` 并点 **Run workflow**。此后提交到 `main` 会自动构建并发布。若需回退，将发布来源切回分支 `doc` 的根目录。[GitHub Pages 发布来源](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)
3. 发布后从根地址打开中文页、文章、案例和评论入口。评论使用已有的 `Hikohikoyan/hiko.github.io` 的 Issues。

也可以使用成品包 `hiko-portfolio-v2-pages.zip` 做一次性分支部署。将解压出来的文件放在所选发布分支的根目录，保留 `.nojekyll`，再选择 **Deploy from a branch**。经常更新博客时，用上面的源码包方式。

构建默认使用 `https://hikohikoyan.github.io/` 作为对外站址。从 `v2/` 运行 `python build.py --zip` 即可重建发布包。若用项目站，在 PowerShell 运行 `$env:HIKO_SITE_URL = 'https://hikohikoyan.github.io/仓库名/'; python build.py --zip`，将 `仓库名` 换成你的仓库名称。GitHub Actions 从 Pages 配置读取实际站址。运行时资源依然使用相对路径。项目站的 `sitemap.xml` 可单独提交给搜索引擎，爬虫的 `robots.txt` 以 `github.io` 的主机根目录为准。[robots.txt 路径规则](https://developers.google.com/search/docs/crawling-indexing/robots/robots_txt)

对外使用发布包里的文件。待审稿、未公开方案、原型原图和制作记录留在本地稿件库。即使图片只供首页摘录或轮播使用，也按对外可分享的内容核对。

页面采用深色玻璃和 CSS 墨色晕染，媒体保留自身颜色。鼠标移动会出现短粒子轨迹，点击与触屏轻点产生水纹。思维卡片的 WebGL 场景另有随输入变化的 SDF 折射。减少动态效果模式关闭这类动效，纸质打印版简历保留白纸黑字。

## 更新内容

| 更新目标 | 编辑位置 |
| --- | --- |
| 案例 | `content/work/` |
| 2025–2026 近期技术成果 | `content/recent.toml`，为每项维护双语说明、个人贡献、配图和公开来源 |
| 思维卡片的提取位置与配图 | `content/thoughts.toml` |
| 卡片文案和技术亮点 | `content/card-editorial.toml` |
| 背景和经历控制台的技术摘录 | `content/journal-excerpts.toml`，指定从哪篇已公开文章的哪一节取完整段落 |
| 卡内演示 | `templates/card-previews.zh.html`、`templates/card-previews.en.html` 与 `src/card-preview.*` |
| 动态简历及条目来源 | `content/career.zh.toml` 与 `content/career.en.toml`。两版使用同序的条目 ID、日期与分类，正文和来源链接使用 Markdown |
| 技术博文、开发日志和个人回顾 | `content/notes/` 与 [技术博客源稿](technical-blog/README.md)，归档按日期倒序 |
| 文章配图轮播 | `content/note-gallery.toml` 与 `technical-blog/gallery*.toml`，每篇至少三张，首张用于索引 |
| 关键词 | 每篇中英文笔记的 `topics` 列表，词云标签由 `build.py` 内的 `BLOG_TOPICS` 提供 |
| 作品目录与《破浪》 | `templates/work.html`、`templates/services.html`，文案在 `content/work.*.toml` 和 `content/services.*.toml` |
| 首页结构与指定卡片 | `templates/wall.html` 和 `build.py` 的 `render_wall` |
| 新图片 | 上传到 `src/assets/` 下，可按文章建子目录。文章内用 `![有意义的图片说明](/assets/图像路径.webp)` 引用即可，构建时会换成适合当前站点路径的相对链接 |
| 个人资料和公开联系信息 | `build.py` 的 `render_special` |
| 一页 A4 简历 | `src/cv.html` 与 `src/zh/cv.html` |

发新文章时可以复制一对已有笔记，保持同一短名的 `.en.md` 和 `.zh.md` 文件。两篇各自填写标题、描述、日期和正文。文章头部 `+++` 之间是 TOML 元信息，正文是 Markdown。`date_label` 可注明是制作、存档、公开分享或事后回顾的时间。已有笔记的短名也是可分享的网址标识。

索引图来自文章图组的第一张。配图的图注保留作者和来源，AI 图像注明 AI 生成。引用 GitHub 文档时在正文保留可以直达的 README 或源码链接。

可以用 Notion 选图、登记来源和写稿。发布时将确认可公开的图导出成 WebP 或 PNG，放入 `src/assets/` 并与对应稿件一起提交。Notion API 返回的自托管文件 URL 一小时后过期。若希望 Notion 和个人主页共用同一张图，可以在发布后把网站上的公开图片地址贴回 Notion。[Notion 附件说明](https://developers.notion.com/reference/file-object)

为案例首屏增加证据入口时，配对填写 `proof_anchor` 和 `proof_label`。前者使用当前页面真实存在的锚点，后者写明点击后可以检查的内容。波场笔记中的源码由构建从 `scene/` 复制。

本地重建需要 Python 3.11 或以上。

```powershell
python -m pip install -r requirements.txt
python build.py
```

修改 Hard-CAD 三维视图后，重打浏览器脚本。成品使用本地相对路径，Hard-CAD 的浏览器脚本在点击「三维视图」后加载。首页轮播在 `src/wall.js`，液态背景在 `src/wall-atmosphere.js`。

```powershell
npm --prefix scene ci
npm --prefix scene run build
python build.py
```

## 思维卡片的数据

构建从批准的成对 Markdown 文章中按“章节标题和结束句”抽取连续段落。个别标注的中文原句来自已授权的 Notion 笔记。每条都带来源、文章地址和本地图。照片保留原摄署名。

首页固定展示主要案例和交互实验。其余思维卡刷新时会重排。静态 HTML 含全部首页卡片，关闭脚本时可以直接选读。

GitHub Pages 构建会生成 `api/thoughts.en.json`、`api/thoughts.zh.json` 与对应的浏览器脚本。更新 Markdown 和配图后，重新构建即可更新这些文件。

## 评论

文章内点「到 GitHub 写评论」会打开附有文章链接的 Issue 草稿。登录后可在 GitHub 提交，评论公开可见。中文版和英文版共用按篇目筛选的评论列表。编辑标题时保留开头的 `[hiko-feedback …]`，Issue 才会出现在对应列表中。[GitHub Issue 草稿说明](https://docs.github.com/en/issues/tracking-your-work-with-issues/using-issues/creating-an-issue#creating-an-issue-from-a-url-query)

作品集默认使用已启用 Issues 的 `Hikohikoyan/hiko.github.io` 接收评论。换仓库时修改 `content/comments.toml` 的 `repo` 或设置 `HIKO_ISSUES_REPO`，再重建静态站。仓库应公开并启用 Issues。站点通过链接进入 GitHub 的提交界面。[当前评论仓库](https://github.com/Hikohikoyan/hiko.github.io/issues)

## 设计与素材

- 授权的 Psychoactive 提供了画幅揭示、短片转场与底栏的参考。站点以黑白排版搭配项目原色、纸纹和随滚动变化的 CSS 液态背景。案例参考 Samuel D’Urso 的项目叙述顺序。[Samuel 的 Synpulse 案例](https://designbysam.ch/projects/synpulse-brand-refresh)
- 技术档案中的波场笔记记录了此前用 Three.js 开发的程序化场景，采用 WebGL 2 和独立 GLSL，波动求解、表面、波高和法线说明见实验笔记。Hard-CAD 的间隙示例用 Three.js 绘制可转动的教学几何，以 GLSL 画出须留空的区域。共享尺寸和论文结果分别标注。[波场笔记](site/zh/notes/wave-field-rendering/index.html) · [Three.js Compute Water](https://threejs.org/examples/webgpu_compute_water.html) · [Three.js 许可](src/THREE-LICENSE.txt)
- Logo 根据 Hiko 提供的原图重绘为透明底的 SVG，用于首页、导航、标签页和作品集分享卡。[Logo 矢量文件](src/assets/hiko-logo.svg)
- 经历来自本人旧版作品集简历及可核对的项目记录。教育、岗位、时间和工作范围以可确认的信息为限。腾讯游戏是 Nanite Tree Pipeline 的公开项目署名单位。动态简历也收录了从早期空间设计到实时三维工具、几何诊断和交互研究构想的笔记。[Nanite 记录](https://nanitetree.github.io/) · [ThumbnailHelper](https://github.com/Hikohikoyan/ThumbnailHelper) · [2025 年更新](https://github.com/Hikohikoyan/TechArtTools/commit/e8837fdb44ee325bdaa65f65630557b6b2cfae70) · [Hard-CAD](https://doi.org/10.1016/j.cag.2026.104824)
- 《不着岸》展示已脱敏的 Godot 原型界面裁切。
- 《破浪》改编自 [Materials Variants Shoe © 2021 Shopify](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/MaterialsVariantsShoe)，原样鞋和贴图使用 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。重新制作了配色、材质、立体织线、水景、布光和镜头。
- Nanite Tree Pipeline 的整树和叶片对照取自项目公开材料，转为 WebP，署名 Jiayao Zhang 与 Hiko，按 CC BY-SA 4.0 提供。[Nanite 项目](https://nanitetree.github.io/) · [整树原图](https://github.com/jiayaozhang/NaniteTree/blob/9d95c702bb607d2588dabbbf6f2b5457f8a01d78/Webpage/Intro.png) · [叶片原图](https://nanitetree.github.io/static/images/sample/nanitetree_compare25_leaf.png) · [许可](https://creativecommons.org/licenses/by-sa/4.0/)
- Hard-CAD 的图形摘要和论文链接沿用个人站现有授权与署名记录。 [项目论文](https://doi.org/10.1016/j.cag.2026.104824)
