# HTML Review Studio v3.0 — 单文件离线双语网页批注与 AI 精修工单引擎

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![零运行依赖](https://img.shields.io/badge/%E8%BF%90%E8%A1%8C%E4%BE%9D%E8%B5%96-%E9%9B%B6%E4%BE%9D%E8%B5%96-22c55e.svg)](#快速上手)
[![Python 3.9+](https://img.shields.io/badge/Python-3.9%2B-3776ab.svg)](#环境要求)

**将任意本地 HTML 网页（或 A/B/C 多版本原型）一键打包成 100% 离线、单文件、中英双语（`EN / 中文`）的可视化评审 HTML；审稿人直接双击标注并一键保存回传，CLI 秒级提取带精确 CSS 选择器、对比度、Before→After 改写与箭头关系的 AI 精修工单（`FIX-BRIEF.md`）。**

[English README](README.md)

---

## 核心特性（v3.0）

- **100% 离线单文件零依赖**：无需服务器、无需登录、无需浏览器插件，直接双击 `file:///` 即可审阅与标注，一键保存为自包含 `.html` 回传。
- **桌面 + 手机 (390px) 双视口并排审阅 (`双屏`)**：左屏桌面、右屏精确 `390px` 手机同屏对比，支持防循环抖动的**同步滚动 (`Sync Scroll`)**，左右两屏均可独立打点/画框/画箭头并自动记录触发侧精确视口像素。
- **☑ 同步应用到全页同类元素 + 边框闪光**：智能识别页面同类业务元素（过滤过宽的无类 `div/span/p`），弹窗一键勾选即可批量同步应用；勾选瞬间与后续“精确定位”均触发 1.2s 边框闪光方便肉眼核验。
- **✏️ 一键带入原文（Before → After 改写）**：选中带文案的元素后一键带入原文，直接修改几个字即可生成零歧义的 Before → After 替换指令。
- **↗ 轻量箭头标注 (`A`) + 参考附图原生 Canvas 红笔圈画**：拖拽箭头自动记录 `起点元素 → 终点元素` 双端精确选择器；参考附图支持零依赖原生 Canvas 红笔、红圈、红箭头涂鸦、多步撤销并自动压缩为紧凑 WebP。
- **悬浮定格 (`F` / `3秒倒计时`)**：锁死 CSS `:hover` 下拉菜单与 JS Mega Menu 方便内部打点画框，点击“精确定位”自动还原整个悬浮链路。
- **真盒交集 + WCAG 2.1 对比度诊断 + 整页总览备注**：画框自动抓取所有相交内容元素及实测色值/WCAG AA 对比度；右侧栏底部常驻全局备注框。

---

## 界面预览

### 1. 桌面 + 390px 手机双视口并排审阅
![双视口并排审阅](docs/screenshots/01-split-viewport.png)

### 2. 全页同类元素同步闪光 + 一键带入原文 Before → After 改写
![同类元素与原文改写](docs/screenshots/02-similar-flash-rewrite.png)

### 3. 参考附图原生 Canvas 红笔 / 红圈 / 红箭头圈画
![参考附图红笔圈画](docs/screenshots/03-attachment-markup.png)

### 4. 轻量箭头标注 (`A`) 与结构化批注侧栏
![箭头标注与侧栏](docs/screenshots/04-arrow-annotation.png)

---

## 环境要求

- **Python 3.9+**（仅使用标准库，**零必选三方依赖**）。
- 可选：`pip install pillow`（打包时自动将本地大图无损压缩为 WebP，保留动图 GIF 并修正 EXIF 方向）。
- 可选：`pip install playwright`（仅在使用 `extract-review-feedback.py --screenshots` 导出高清标注截图时需要）。

---

## 快速上手

### 1. 打包单个网页
```bash
python -u scripts/pack-review-html.py examples/sample-page.html -o Sample-Review.html --title "Page Review" --title-zh "页面批注评审" --lang zh
```

### 2. 打包 A/B/C 多版本对比评审台
```bash
python -u scripts/pack-review-html.py --studio examples/studio-config.example.json -o Multi-Version-Review.html --lang zh
```

### 3. 从回传 HTML / JSON 提取 AI 修改单（可选 Playwright 截图）
```bash
python -u scripts/extract-review-feedback.py Returned-Review.html --status open --format md -o FIX-BRIEF.md
python -u scripts/extract-review-feedback.py Returned-Review.html --status open --screenshots ./issue-shots --format md -o FIX-BRIEF.md
```

### Windows 拖拽快捷方式
- 将一个或多个 `.html` 文件直接拖到 `打包单个网页.cmd` 即可生成离线评审版；
- 将回传的 `.html` / `.json`（或整个文件夹）拖到 `提取回传批注.cmd` 即可导出 `.md` 修改单。

### 安装为 AI Agent 全局 Skill
- **Windows**：双击 `INSTALL-SKILL.cmd`
- **macOS / Linux**：运行 `bash install-skill.sh`

---

## 快捷键速查

| 按键 | 功能 |
| :--- | :--- |
| `V` | 浏览模式 |
| `P` | 打点模式 |
| `B` | 画框模式 |
| `A` | 箭头指向模式 |
| `F` | 定格 / 解除定格当前悬浮菜单（或点击 `3秒倒计时`） |
| `C` | 收起 / 展开右侧批注侧栏 |
| `Ctrl/Cmd + Enter` | 弹窗内快捷保存批注 |
| `Esc` | 逐层关闭圈画弹窗 → 批注弹窗 → 取消倒计时 → 解除定格 → 回到浏览模式 |

---

## 开源协议

MIT License — 详见 [LICENSE](LICENSE)。
