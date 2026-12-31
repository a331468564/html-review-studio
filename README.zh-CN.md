# HTML Review Studio v3.2 — 单文件离线双语网页批注与 AI 精修工单引擎

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![零运行依赖](https://img.shields.io/badge/%E8%BF%90%E8%A1%8C%E4%BE%9D%E8%B5%96-%E9%9B%B6%E4%BE%9D%E8%B5%96-22c55e.svg)](#快速上手)
[![Python 3.9+](https://img.shields.io/badge/Python-3.9%2B-3776ab.svg)](#环境要求)

**将任意本地 HTML 网页（或 A/B/C 多版本原型）一键打包成 100% 离线、单文件、中英双语（`EN / 中文`）的可视化评审 HTML；审稿人直接双击标注并一键保存回传，CLI 秒级提取带精确 CSS 选择器、对比度、Before→After 改写与箭头关系的 AI 精修工单（`FIX-BRIEF.md`）。**

[English README](README.md)

---

## 核心特性（v3.2）

- **100% 离线单文件零依赖**：无需服务器、无需登录、无需浏览器插件，直接双击 `file:///` 即可审阅与标注，一键保存为自包含 `.html` 回传。
- **原地覆盖保存 (`Ctrl+S` · v3.2 新增)**：支持 File System Access API 的 Chrome/Edge 首次选定保存路径后，后续点击保存或按 `Ctrl+S` 直接**原地覆盖写回同一文件**，彻底告别下载目录 `Page-Review (1)(2)(3).html` 堆积；按住 `Shift+点击` 可另存为，不支持的浏览器自动无感回落常规下载。
- **4 级多 DOM 锚点抗漂移定位（v3.2 新增）**：自动记录 `nearestHeading`、`textPrefix` 与稳定 `attrSignature`（`id`/`data-testid`/`aria-label`/`name`/`href`/`src`），支持 **L1 `cssSelector` → L2 `xpath` → L3 稳定属性 → L4 语义文本+标题打分** 4 级容错重定位与 `:nth-of-type` 偏移漂移守卫，改稿增删段落后依旧精准找回原目标。
- **「悬浮 + 动画/视频」双定格 (`F` / `3秒倒计时` · v3.2 新增)**：锁死 CSS `:hover` 下拉菜单与 JS Mega Menu 的同时，自动暂停页面 CSS 动画/过渡与播放中的 `<video>`（自动豁免定位闪光动画），也可直接按 `F` 暂停轮播/跑马灯/视频，解除定格后自动恢复播放。
- **参考附图 Canvas 隐私打码画笔 (`▦ 隐私打码` · v3.2 新增)**：附图涂鸦弹窗新增第 4 个马赛克打码工具，拖拽矩形即时像素化脱敏（支持多步撤销/清空），保存压成 WebP 后不可逆抹除敏感像素。
- **按住 `Alt` 轻量元素尺寸与四向边距标尺（v3.2 新增）**：浏览 (`V`) / 打点 (`P`) 模式下按住 `Alt` 悬停任意元素，无需打开 DevTools 即可实时查看精确 `W × H px` 与到父容器/相邻兄弟的四向像素距离（`↑/↓/←/→ Npx`），松开或切窗瞬间清除零粘滞。
- **滚动同步同类高亮 + 交互式右侧 Minimap（v3.1 新增）**：普通流高亮框锚定文档坐标系（`sticky`/`fixed`/内嵌滚动容器自动回落 `position: fixed` 实时追踪），滚动零脱节；右侧边缘弹出暗金玻璃定位导航条，含 `同类 N 处` 计数、实时视口滑块、主批注/同类元素分色刻度（防重叠间距）、悬停提示、点击跳转脉冲与常亮钉住。
- **可折叠 & 滚动自动收起顶栏（v3.1 新增）**：点击 `▲ 收起` 或按 `H` 即可收起顶部三栏为贴顶凹槽恢复条并释放完整阅读高度（含 `10px` 顶部悬停展开带）；默认开启 **自动收起**（`localStorage` 持久化），仅在 **浏览 (`V`)** 模式向下滚动过 `140px` 时收起，绝不在打点/画框/箭头/弹窗/定格悬浮时误隐藏。
- **多版本横向滚动标签栏**：支持 5–20+ 版本原型无换行溢出，自带 `1 / N` 计数、`‹ / ›` 左右箭头、滚轮横滚、边缘渐变遮罩与当前项自动居中。
- **内联 `<script>` 本地相对资源自动打包（v3.1 新增）**：`pack-review-html.py` 自动扫描内联 `<script>` / JSON 注册表中的本地相对资源路径（跳过 `application/ld+json`、外链与不存在路径）并复用 `AssetRegistry` 去重内嵌。
- **桌面 + 手机 (390px) 双视口并排审阅 (`双屏`)**：左屏桌面、右屏精确 `390px` 手机同屏对比，支持防循环抖动的**同步滚动 (`Sync Scroll`)**，左右两屏均可独立打点/画框/画箭头并自动记录触发侧精确视口像素。
- **☑ 同步应用到全页同类元素 + 边框闪光**：智能识别页面同类业务元素（过滤过宽的无类 `div/span/p`），弹窗一键勾选即可批量同步应用并触发滚动同步高亮与 Minimap。
- **✏️ 一键带入原文（Before → After 改写）**：选中带文案的元素后一键带入原文，直接修改几个字即可生成零歧义的 Before → After 替换指令。
- **↗ 轻量箭头标注 (`A`) + 参考附图原生 Canvas 圈画与隐私打码**：拖拽箭头自动记录 `起点元素 → 终点元素` 双端精确选择器；参考附图支持零依赖原生 Canvas 红笔、红圈、红箭头涂鸦与 `▦ 隐私打码` 马赛克脱敏、多步撤销并自动压缩为紧凑 WebP。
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
| `F` | 定格 / 解除定格当前悬浮菜单与页面 CSS 动画/视频（或点击 `3秒倒计时`） |
| `Alt`（按住） | 浏览 (`V`) / 打点 (`P`) 模式下实时显示元素尺寸 (`W × H px`) 与四向边距标尺 |
| `Ctrl/Cmd + S` | 原地覆盖保存批注 HTML（按住 `Shift+点击` 保存按钮可另存为） |
| `C` | 收起 / 展开右侧批注侧栏 |
| `H` | 收起 / 展开顶部工具栏（支持 `自动收起` 开关） |
| `Ctrl/Cmd + Enter` | 弹窗内快捷保存批注 |
| `Esc` | 逐层关闭圈画弹窗 → 批注弹窗 → 取消倒计时 → 解除定格 → 回到浏览模式 |

---

## 开源协议

MIT License — 详见 [LICENSE](LICENSE)。
