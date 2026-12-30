# No Human is Limited

> **Jiehong Lin 的个人博客** —— 算法与技术、音乐与美术，以及正在连载的小说。
> A personal blog about algorithms, technology, art, and fiction.

[![Deploy Jekyll site to Pages](https://github.com/ljh6137/MyPage/actions/workflows/jekyll.yml/badge.svg)](https://github.com/ljh6137/MyPage/actions/workflows/jekyll.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-brightgreen.svg)](LICENSE.txt)
[**线上站点 →**](https://ljh6137.github.io/MyPage/)

本站基于 [jekyll-theme-yat](https://github.com/jeffreytse/jekyll-theme-yat) 深度定制，
如今是一套名为 **NHIL-OS v4.2** 的「轨道遥测 × 神经档案馆」交互式界面：
全息星空画布、准星光标、全息卡片、终端与命令面板，把整个博客做成了一台可以玩的操作系统。

---

## 界面特色

- **NHIL-OS 遥测界面** —— 全视口星空/神经星座 canvas、网格与扫描线 HUD 叠层、滚动进度条、
  毛玻璃顶栏（品牌居左 · 搜索/音效/主题居右），亮暗双主题可切换并记忆。
- **Ctrl+K 命令面板** —— 全站文章/标签/分类搜索，附快捷指令：`warp`（跃迁脉冲）、`random`（随机跳转）、`theme`、`audio`。
- **指挥台终端** —— 首页终端支持 `help / whoami / stats / latest / random / search / warp / theme / audio / clear`。
- **交互式知识图谱 & 全息星盘** —— canvas 绘制，可拖拽，节点悬停即检索。
- **音效合成器** —— Web Audio 生成的科幻 hover/click/warp 音效，可一键静音。
- **LAB · 奇趣实验室**（[lab.html](https://ljh6137.github.io/MyPage/lab.html)）—— 三件展品：
  ① 馆藏星图（全站字数遥测、TOP10 排行、扇区分布）；
  ② 文字显微镜（粘贴任意文字做实时体检与判定）；
  ③ 展签抽取柜（17 张作品扉页题记抽卡）。
- **全站彩蛋** —— 任意页面依次敲下 `N H I L` 触发跃迁脉冲；读过的文章记入「我的足迹」
  （只存本地 localStorage，不上传、不追踪）。
- **ACADEMY · 学习空间**（[academy.html](https://ljh6137.github.io/MyPage/academy.html)）—— LLM / Agent / Harness 九章课程：路线图、图解、延伸阅读与外链精选（视频课、图解博客、官方文档、论文清单）。
- **连载档案页** —— [`serial.html`](https://ljh6137.github.io/MyPage/serial.html) 以案卷/卷宗形式陈列所有长篇。

## 站内内容（37 篇 · 约 147 万字符 · 51 小时阅读）

| 分类 | 内容 |
| --- | --- |
| AI / Web | 大模型推理加速、RAG 工程化、Agentic AI 与 MCP、现代 CSS 前沿 |
| 音乐 / 美术 | 合成器与声音、和弦进行的情绪语法；看懂一幅画、色彩的语法 |
| 算法 / 随笔 | 双指针、DP 学习记录，以及几篇闲时随笔 |
| 汽车 | **AUTO 新能源专题** —— 八章：发展史 / 三电 / 平台架构 / 智能驾驶 / 补能 / 制造供应链 / 商业市场 / 前沿未来 |
| 学习 | **ACADEMY 学习空间** —— 九章课程：LLM 基础 / Transformer / 训练 / 推理 / Agent / Harness / 评测安全 / 前沿地图 |
| 小说 | **《澜城疑案手记》** 10 章当代本格侦探连载；**时间与记忆三部曲**（3 × 3 万字）；**山海与时间十部曲**（10 部 × 10 万字，共 115 万字） |
| Fiction | **《封存的黎明》 / *The Sealed Dawn*** —— 科幻长篇，[中文版](https://ljh6137.github.io/MyPage/小说/2026/12/14/sealed-dawn.html) · [英文版](https://ljh6137.github.io/MyPage/en/the-sealed-dawn.html) 双语互链 |

入口：[首页指挥台](https://ljh6137.github.io/MyPage/) · [连载](https://ljh6137.github.io/MyPage/serial.html) · [ACADEMY](https://ljh6137.github.io/MyPage/academy.html) · [AUTO](https://ljh6137.github.io/MyPage/auto.html) · [LAB](https://ljh6137.github.io/MyPage/lab.html) · [归档](https://ljh6137.github.io/MyPage/archives.html) · [分类](https://ljh6137.github.io/MyPage/categories.html)

## 本地开发

**环境要求**：Ruby ≥ 3.1（建议 3.4，与 CI 一致）、Jekyll。

```bash
bundle install               # 安装依赖
bundle exec jekyll serve     # 本地预览 → http://localhost:4000
bundle exec jekyll build     # 或只构建一次
```

- 没有 bundler 时，直接 `jekyll build` 也可以。
- `_preview.yml` 是本地预览用的附加配置（已 gitignore），需要时用
  `jekyll build --config _config.yml,_preview.yml` 叠加。
- Ruby 3.4 起 `bigdecimal` 变为 bundled gem，`liquid` 需要它 —— 已在 `Gemfile` 中声明，勿删。

## 部署

推送到 `main` 分支即自动上线：

1. GitHub Actions 工作流 [`jekyll.yml`](.github/workflows/jekyll.yml) 触发；
2. `bundle exec jekyll build --baseurl "/MyPage"`（baseurl 由 `configure-pages` 自动注入）；
3. 产物发布到 GitHub Pages → <https://ljh6137.github.io/MyPage/>

约定与注意事项：

- `_config.yml` 中 `future: true` —— 连载章回用「未来日期」模拟日更节奏，照常发布。
- CI 使用 `ruby/setup-ruby@v1` + Ruby 3.4 + `actions/checkout@v5`，
  兼容 GitHub 托管 runner 升级到 `ubuntu-26.04` 后的环境（旧版 pin 的 SHA 会把新镜像误判为 self-hosted）。

## 写一篇新文章

在 `_posts/` 下新建 `YYYY-MM-DD-slug.md`，front matter 速查：

```yaml
---
layout: post
title: 标题
subtitle: 副标题
author: Jiehong Lin          # 可省略，默认取 site.author
categories: AI               # 算法 | AI | Web | 音乐 | 美术 | 小说 | Fiction | 闲时随笔
tags: [标签一, 标签二]

# 以下均为可选
banner: "/assets/images/banners/cover.svg"      # 展签头部的作品图
banner_caption: 自定义图注                       # 覆盖默认图注
side_bg_left: "/assets/images/banners/left.svg"  # 阅读页两侧背景画
side_bg_right: "/assets/images/banners/right.svg"
label_minutes: 65               # 覆盖自动计算的阅读时长
permalink: /en/custom-path.html  # 自定义链接
---
```

正文用 `##` 切分分场 —— 文章目录与导览会自动读取这些标题。

## 目录结构

```
_layouts/post.html            # 文章页（展签头部 + 正文）
_layouts/home.html            # 首页指挥台（hero / 图谱 / 传输流 / 终端）
_includes/views/              # header / footer / post-tools 等
assets/css/main.scss          # NHIL-OS 设计系统（token、HUD、卡片、LAB）
assets/js/main.js             # 主题、入场动画、工具组、足迹与彩蛋
assets/js/scifi-engine.js     # 星空画布、光标、音效、命令面板、终端
assets/images/banners/        # 作品图与阅读侧背景画
_posts/                       # 全部文章（37 篇）
serial.html · academy.html · lab.html   # 连载档案 · 学习空间 · 奇趣实验室
assets/images/learn/       # 课程图解 SVG
_config.yml                   # 站点配置（含 future: true、header_pages 导航）
.github/workflows/jekyll.yml  # Pages 部署
```

## 致谢与许可

- 主题源自 [jekyll-theme-yat](https://github.com/jeffreytse/jekyll-theme-yat)，MIT License © [JeffreyTse](https://jeffreytse.net)。
- 本站的 NHIL-OS 定制设计、文章与小说作品 © Jiehong Lin。