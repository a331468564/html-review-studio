/* ==========================================================================
 * HTML Review Studio Engine v3.2 — Universal Offline & Live Visual Annotation
 * Zero Dependencies · Bilingual (EN / 中文) · Offline file:// + Host Bridge
 * In-Place Save · 4-Tier Anchor Fallback · Motion Freeze · Privacy Mosaic · Alt Ruler
 * ========================================================================== */
'use strict';

{
  const STORAGE_KEY_PREFIX = 'ron_review_kit_v1_';

  const DEFAULT_CATEGORIES = [
    { id: 'copy', label: 'Copy / Text', labelZh: '文案 / 文本', color: '#2563eb' },
    { id: 'visual', label: 'Visual / Style', labelZh: '视觉 / 样式', color: '#c58b46' },
    { id: 'layout', label: 'Layout / Spacing', labelZh: '布局 / 间距', color: '#7c3aed' },
    { id: 'interaction', label: 'Hover / Interaction', labelZh: '悬浮 / 交互', color: '#0d9488' },
    { id: 'bug', label: 'Bug / Fix', labelZh: '缺陷 / 修复', color: '#dc2626' }
  ];

  const DEFAULT_QUICK_PHRASES = [
    { category: 'copy', label: 'Revise copy', labelZh: '修改文案', text: 'Revise this copy to be clearer and more concise.', textZh: '此处文案表达不够清晰，建议精简并优化表述。' },
    { category: 'visual', label: 'Replace image', labelZh: '更换配图', text: 'Replace this visual/image to better match the context.', textZh: '此处配图与上下文不匹配或观感欠佳，建议更换。' },
    { category: 'visual', label: 'Fix contrast', labelZh: '提升对比度', text: 'Increase text/button contrast for better legibility.', textZh: '此处文字或按钮对比度偏低，请调高可读性。' },
    { category: 'layout', label: 'Adjust spacing', labelZh: '调整间距排版', text: 'Tighten/balance spacing and alignment in this block.', textZh: '此处间距或对齐不协调，请调整排版结构。' },
    { category: 'bug', label: 'Fix broken item', labelZh: '修复缺陷', text: 'Fix this broken layout/link/rendering issue.', textZh: '此处存在显示错位、死链或渲染异常，请修复。' }
  ];

  const DEFAULT_OVERALL_CHIPS = [
    {
      label: 'Same across similar blocks',
      labelZh: '+ 其他同类板块同改',
      text: 'Other matching sections/cards across the page have the same issue — please apply this fix consistently to all of them.',
      textZh: '其他对应的同类板块同样存在这种问题，请按上述标注一并排查统一修改。'
    },
    {
      label: 'Check contrast page-wide',
      labelZh: '+ 全页排查对比度',
      text: 'Please audit text/background contrast across all cards and tables on this page to meet WCAG AA (>=4.5:1).',
      textZh: '请全页统一排查所有卡片与表格的文字/背景对比度，确保清晰易读（WCAG AA ≥ 4.5:1）。'
    },
    {
      label: 'Remove extra rounded frames',
      labelZh: '+ 去除多余外框/圆角',
      text: 'Remove unnecessary outer rounded borders/frames on matching cards and tables across the page.',
      textZh: '其他同类板块外围及表格同样不需要额外套圆角框，保持简洁原生样式即可。'
    }
  ];

  const PRIORITIES = [
    { id: 'high', label: 'High', labelZh: '高', color: '#dc2626' },
    { id: 'medium', label: 'Medium', labelZh: '中', color: '#d97706' },
    { id: 'low', label: 'Low', labelZh: '低', color: '#475569' }
  ];

  const DATA_SELECTOR_ATTRS = [
    'data-testid', 'data-mega', 'data-trigger', 'data-vtab', 'data-ctab',
    'data-tab', 'data-pane', 'data-vpane', 'data-cpane', 'data-sn', 'data-sn-tile', 'data-page'
  ];

  const LANDMARK_TAGS = new Set(['header', 'nav', 'section', 'main', 'aside', 'footer']);
  const LANDMARK_ROLES = new Set(['region', 'dialog', 'navigation']);
  const LANDMARK_CLASS_RE = /mega|header|hero|trust|strip|footer|drawer|modal|pane/i;
  const SIMILAR_PARENT_CLASS_RE = /card|item|row|tile|box|grid|list|faq|spec|feature|nav|menu|tab|col|cell|panel|badge|pill|btn/i;
  const GENERIC_BROAD_TAGS = new Set(['div', 'span', 'p', 'section', 'article', 'main', 'header', 'footer', 'body', 'html']);
  const UTILITY_CLASS_RE = /^(?:flex|grid|block|inline|hidden|relative|absolute|fixed|sticky|items-|justify-|gap-|p-|px-|py-|pt-|pb-|pl-|pr-|m-|mx-|my-|mt-|mb-|w-|h-|text-|bg-|border-|rounded|shadow)/;
  const POPUP_SELECTOR = '[role="menu"], [role="dialog"], [role="region"], .mega-dropdown, .dropdown-menu, .submenu, .popover';

  const I18N = {
    en: {
      modeBrowse: 'Browse',
      modePin: 'Pin',
      modeBox: 'Draw Box',
      modeArrow: 'Arrow',
      freezeBtn: 'Freeze Hover',
      unfreezeBtn: 'Unfreeze',
      freeze3s: '3s Timer',
      btnScreenshot: 'Issue Screenshot',
      saveHtml: 'Save HTML',
      vpFull: 'Full',
      vpMobile: 'Mobile',
      vpSplit: 'Split',
      syncScroll: 'Sync Scroll',
      paneDesktop: 'Desktop',
      paneMobile: 'Mobile',
      btnMatrix: 'Compare Matrix',
      btnGuide: '? Guide',
      btnComments: 'Comments',
      autoHideBtn: 'Auto-Hide',
      hideChromeBtn: 'Hide Bar',
      showChromeBtn: 'Show Bar',
      autoHideTipOn: 'Auto-hide toolbar on scroll: ON (click to disable)',
      autoHideTipOff: 'Auto-hide toolbar on scroll: OFF (click to enable)',
      minimapCount: (n) => `${n} similar`,
      minimapPinTip: 'Keep similar highlights visible',
      minimapUnpinTip: 'Unpin highlights',
      minimapCloseTip: 'Close minimap',
      minimapPrimaryTag: 'primary',
      tAutoHideOn: 'Auto-hide top bar ON (scroll down in Browse mode to collapse).',
      tAutoHideOff: 'Auto-hide top bar OFF (use H or ▲ button anytime).',
      hideSidebar: 'Hide',
      edgeTabLabel: 'Comments',
      frozenPrefix: 'HOVER & MOTION FROZEN:',
      frozenAnimLabel: 'Page Animations & Video',
      frozenHint: 'You can now move freely, drop Pins (P), or Draw Boxes (B) on hover-only items!',
      unfreezeFull: 'Unfreeze Hover (F)',
      sidebarTitle: 'Review Comments',
      autoSaved: 'Auto-saved locally',
      namePlaceholder: 'Your name (used for saved filename, e.g. Alex)',
      allVersions: 'All Versions',
      stAll: 'All Status',
      stOpen: 'Open Only',
      stResolved: 'Resolved Only',
      copyBrief: 'Copy AI / Dev Fix Brief (MD)',
      exportJson: 'Export JSON',
      mergeJson: 'Merge JSON',
      lblCategory: 'Category',
      lblPriority: 'Priority',
      lblFeedback: 'Your Feedback Note *',
      feedbackPlaceholder: "Describe what you'd like changed, e.g. 'Increase contrast on CTA button' or 'Tighten hero heading spacing'...",
      btnCancel: 'Cancel',
      btnSaveComment: 'Save Comment',
      helpTitle: 'How to Review & Annotate (4 Easy Steps)',
      btnGotIt: 'Got It',
      matrixTitle: 'Version Comparison Matrix',
      btnCloseMatrix: 'Close Comparison',
      cat_copy: 'Copy / Text',
      cat_visual: 'Visual / Style',
      cat_layout: 'Layout / Spacing',
      cat_interaction: 'Hover / Interaction',
      cat_bug: 'Bug / Fix',
      prio_high: 'High',
      prio_medium: 'Medium',
      prio_low: 'Low',
      kindBox: 'Box',
      kindPin: 'Pin',
      kindArrow: 'Arrow',
      compNewBox: 'New Box Area Annotation',
      compNewPin: 'New Element Pin Annotation',
      compNewArrow: 'New Arrow Pointer Annotation',
      compEdit: 'Edit Comment',
      locTarget: 'Target',
      locStart: 'Arrow Start',
      locEnd: 'Arrow End',
      locSection: 'Section',
      locFrozen: 'Frozen State',
      locText: 'Text',
      locSelector: 'CSS Selector',
      emptyTitle: 'No annotations yet',
      emptyBody: 'Select <b>Pin (P)</b> or <b>Draw Box (B)</b> above, then click or drag on the preview.',
      emptyTip: '<b>Tip for dropdowns:</b> Hover over any menu and press <kbd>F</kbd> (or click <b>3s Timer</b>) to lock it open before annotating!',
      cardFrozen: 'Frozen Hover',
      cardDevSummary: 'Auto-Located DOM & CSS Details',
      cardElement: 'Element',
      cardClass: 'Class',
      cardSelector: 'Selector',
      cardCovers: 'Box Covers',
      cardViewport: 'Viewport',
      cardBy: 'By',
      actLocate: 'Locate',
      actCopySel: 'Copy Selector',
      actEdit: 'Edit',
      actResolve: 'Resolve',
      actReopen: 'Reopen',
      helpSteps: [
        ['01', 'Browse & Compare Versions', 'Use the top tabs (Version A / B / C) and viewport buttons (Full / 1440 / 1280 / Mobile) in <b>Browse (V)</b> mode to test every menu naturally.'],
        ['02', 'Freeze Hover Menus (F or 3s Timer)', 'To annotate text inside a dropdown or Mega Menu: hover over the menu and press <b>F</b> — or click <b>3s Timer</b>, hover the menu, and wait 3 seconds. It locks open!'],
        ['03', 'Pin Elements (P) or Draw Boxes (B)', 'Click <b>Pin (P)</b> to click any single element, or <b>Draw Box (B)</b> to drag a rectangle around any area. The tool automatically records the exact CSS class, section, and hover state.'],
        ['04', 'One-Click Save & Send Back', 'Enter your name in the right sidebar and click <b>Save HTML</b>. Send the downloaded <code>.html</code> file straight back to us — all pins, boxes, and element locators are built right in!']
      ],
      tUnfrozen: 'Hover & animations unfrozen — normal motion restored.',
      tFreezePrompt: 'Hover over a dropdown or menu first, or click "3s Timer" to hover and lock it!',
      tFrozenOk: (l) => `Frozen: ${l} (animations paused) — you can now drop pins or draw boxes freely!`,
      tFrozenAnimOk: 'Paused page CSS animations & video — press F or Esc to resume!',
      tCountdown: (n) => `Move cursor onto any hover menu... Freezing in ${n}s`,
      tDragSmall: 'Drag a larger area to draw a highlight box (or use Pin mode for single clicks).',
      tLinkGuard: (h) => `Preview link target: "${h}" (staying in offline review studio)`,
      tNeedComment: 'Please enter your feedback note before saving.',
      tAdded: 'Annotation added with exact CSS selector & section locator!',
      tUpdated: 'Annotation updated!',
      tLocated: (n, t, s) => `Located #${n} → ${t} (${s})`,
      tLocatedFallback: (n, t, s, lvl) => `Re-anchored #${n} via fallback L${lvl} → ${t} (${s})`,
      tDeleted: (n) => `Deleted annotation #${n}.`,
      tSelCopied: 'CSS selector copied to clipboard!',
      tCopyFailed: 'Clipboard copy failed in this browser context.',
      tSaved: (f, c) => `Saved "${f}" (${c} annotations embedded). Send this HTML file back to the team!`,
      tSavedOverwrite: (f, c) => `Saved in place to "${f}" (${c} annotations). Shift+Click Save to Save As.`,
      tSaveBtnTip: 'Save annotated HTML (Ctrl+S overwrites in place; Shift+Click to Save As)',
      tBriefCopied: 'AI / Developer Markdown brief copied to clipboard!',
      tExportJson: 'Exported structured JSON feedback with exact DOM locators!',
      tInvalidJson: 'Invalid JSON feedback file.',
      tMerged: (n, f) => `Merged ${n} new annotations from ${f}!`,
      tMergedNone: (f) => `No new annotations to merge from ${f} (all already exist).`,
      tLangSwitched: 'Switched interface to English.',
      tCountdownCancelled: 'Hover freeze timer cancelled.',
      tFreezeStartedTimer: 'No menu locked yet — move cursor onto any hover menu within 3s (or hover and press F)!',
      tIframeBlocked: 'Preview document is inaccessible (cross-origin file:// restriction). Pack with pack-review-html.py for offline review.',
      tDiscardConfirm: 'Discard unsaved comment text?',
      tShotBusy: 'Generating annotated screenshot...',
      tShotDone: (f) => `Exported annotated screenshot "${f}"!`,
      tShotNoAnns: 'No annotations on this view yet — add a Pin (P) or Box (B) first, or capture anyway.',
      tShotCrossOrigin: 'External images blocked offline canvas export — use extract-review-feedback.py --screenshots for pixel-perfect Playwright PNGs.',
      attachHint: 'Reference images (optional, max 3 · Ctrl+V paste or upload)',
      btnAddAttach: '+ Add Image',
      tAttachLimit: 'Up to 3 reference images per annotation.',
      tAttachAdded: 'Reference image attached!',
      tAttachFailed: 'Failed to attach image.',
      locStyle: 'Visual Style',
      overallTitle: 'Overall Page Note',
      overallAutoSave: 'Auto-saved',
      overallSaving: 'Saving…',
      overallPlaceholder: "Add page-wide remarks without pinning every section, e.g. 'Other matching blocks have the same issue'...",
      applySimilarLabel: (n) => `Apply to all similar elements on page (${n} more found)`,
      cardSimilarBadge: (n) => `Apply to similar elements (${n} more)`,
      tSimilarFlashed: (n) => `Highlighted ${n} similar element(s) on page for visual check.`,
      btnLoadOriginal: 'Load Original Text',
      rewriteTitle: 'Before → After Copy Rewrite',
      btnClearRewrite: 'Clear',
      rewriteBefore: 'Before:',
      rewriteAfter: 'After:',
      rewritePlaceholder: 'Edit the original text directly here for exact Before → After replacement...',
      rewriteDefaultComment: 'Update copy per Before → After rewrite.',
      tArrowSmall: 'Drag a longer distance to draw a pointer arrow.',
      btnMarkupDraw: 'Draw',
      markupTitle: 'Markup Reference Image',
      mtoolPen: 'Red Pen',
      mtoolCircle: 'Red Circle',
      mtoolArrow: 'Red Arrow',
      mtoolMosaic: 'Privacy Mosaic',
      mtoolUndo: 'Undo',
      mtoolClear: 'Clear',
      markupSave: 'Apply Markup',
      tMarkupSaved: 'Markup applied to reference image!',
      tMarkupFailed: 'Unable to open reference image for markup.'
    },
    zh: {
      modeBrowse: '浏览',
      modePin: '打点',
      modeBox: '画框',
      modeArrow: '箭头',
      freezeBtn: '定格悬浮',
      unfreezeBtn: '解除定格',
      freeze3s: '3秒倒计时',
      btnScreenshot: '导出问题截图',
      saveHtml: '一键保存批注 HTML',
      vpFull: '全宽',
      vpMobile: '移动端',
      vpSplit: '双屏',
      syncScroll: '同步滚动',
      paneDesktop: '桌面端',
      paneMobile: '手机端',
      btnMatrix: '版本对比表',
      btnGuide: '? 使用指南',
      btnComments: '批注栏',
      autoHideBtn: '自动收起',
      hideChromeBtn: '收起',
      showChromeBtn: '展开工具栏',
      autoHideTipOn: '滚动时自动收起顶栏：已开启（点击关闭）',
      autoHideTipOff: '滚动时自动收起顶栏：已关闭（点击开启）',
      minimapCount: (n) => `同类 ${n} 处`,
      minimapPinTip: '常亮保持同类元素高亮',
      minimapUnpinTip: '取消常亮高亮',
      minimapCloseTip: '关闭定位导航条',
      minimapPrimaryTag: '当前批注',
      tAutoHideOn: '已开启自动收起顶栏（浏览模式下滑即收起，上滑或按 H 恢复）。',
      tAutoHideOff: '已关闭自动收起顶栏（可随时按 H 或点击 ▲ 收起）。',
      hideSidebar: '收起',
      edgeTabLabel: '批注栏',
      frozenPrefix: '已定格悬浮与动画：',
      frozenAnimLabel: '页面动画与视频',
      frozenHint: '现在可自由移动鼠标，对悬浮菜单内的内容进行打点 (P) 或画框 (B) 标注！',
      unfreezeFull: '解除定格 (F)',
      sidebarTitle: '批注列表',
      autoSaved: '本地自动暂存',
      namePlaceholder: '你的姓名（用于保存文件名，例如 张三 / Alex）',
      allVersions: '全部版本',
      stAll: '全部状态',
      stOpen: '仅未解决',
      stResolved: '仅已解决',
      copyBrief: '复制 AI / 开发修改单 (MD)',
      exportJson: '导出 JSON',
      mergeJson: '合并 JSON',
      lblCategory: '批注分类',
      lblPriority: '优先级',
      lblFeedback: '修改意见 / 批注内容 *',
      feedbackPlaceholder: '请描述具体修改建议，例如：“提高主按钮对比度”或“收紧首屏标题行距”...',
      btnCancel: '取消',
      btnSaveComment: '保存批注',
      helpTitle: '使用说明（4 步快速上手）',
      btnGotIt: '知道了',
      matrixTitle: '版本核心差异对照表',
      btnCloseMatrix: '关闭对照表',
      cat_copy: '文案 / 文本',
      cat_visual: '视觉 / 样式',
      cat_layout: '布局 / 间距',
      cat_interaction: '悬浮 / 交互',
      cat_bug: '缺陷 / 修复',
      prio_high: '高',
      prio_medium: '中',
      prio_low: '低',
      kindBox: '画框',
      kindPin: '打点',
      kindArrow: '箭头',
      compNewBox: '新建画框区域批注',
      compNewPin: '新建元素打点批注',
      compNewArrow: '新建箭头指向批注',
      compEdit: '编辑批注',
      locTarget: '目标元素',
      locStart: '箭头起点',
      locEnd: '箭头终点',
      locSection: '所属模块',
      locFrozen: '定格悬浮态',
      locText: '元素文案',
      locSelector: 'CSS 选择器',
      emptyTitle: '暂无批注',
      emptyBody: '点击顶部 <b>打点 (P)</b> 或 <b>画框 (B)</b>，然后在左侧页面中点击元素或拖拽框选即可添加批注。',
      emptyTip: '<b>悬浮菜单标注技巧：</b>鼠标移到下拉菜单后按 <kbd>F</kbd> 键，或点击 <b>3秒倒计时</b> 再移上去，即可锁死悬浮层方便画框打点！',
      cardFrozen: '定格悬浮',
      cardDevSummary: '自动定位 DOM 与 CSS 详情',
      cardElement: '元素',
      cardClass: '类名',
      cardSelector: '选择器',
      cardCovers: '框选覆盖',
      cardViewport: '视口',
      cardBy: '批注人',
      actLocate: '精确定位',
      actCopySel: '复制选择器',
      actEdit: '编辑',
      actResolve: '标记已解决',
      actReopen: '重新打开',
      helpSteps: [
        ['01', '自由浏览与切换版本', '在 <b>浏览 (V)</b> 模式下切换顶部版本标签（版本 A / B / C）与视口宽度（全宽 / 1440 / 1280 / 移动端），测试真实交互效果。'],
        ['02', '定格悬浮下拉菜单（按 F 或 3秒倒计时）', '标注 hover 才出现的下拉文字时：鼠标悬停菜单按 <b>F</b> 键，或点击 <b>3秒倒计时</b> 后移到菜单上等 3 秒，菜单会自动锁死不消失！'],
        ['03', '打点 (P) 或直接画框 (B)', '选 <b>打点 (P)</b> 点击单个元素，或选 <b>画框 (B)</b> 拖拽框选区域。工具会自动抓取精确的 CSS 类名、所属 Section 与悬浮状态。'],
        ['04', '一键保存并回传 HTML', '在右侧填上你的名字，点击 <b>一键保存批注 HTML</b>，把下载的单文件 <code>.html</code> 直接发回给我们即可，所有批注和定位全在里面！']
      ],
      tUnfrozen: '已解除悬浮与动画定格，恢复正常交互与播放。',
      tFreezePrompt: '请先将鼠标悬停到下拉菜单上再按 F，或点击「3秒倒计时」后移上去自动定格！',
      tFrozenOk: (l) => `已定格：${l}（页面动画已暂停）— 现在可自由打点或画框标注！`,
      tFrozenAnimOk: '已定格页面 CSS 动画与视频 — 按 F 或 Esc 恢复播放！',
      tCountdown: (n) => `请将鼠标移到任意悬浮菜单上… ${n} 秒后自动定格`,
      tDragSmall: '拖拽区域过小，请拉大框选范围（单点请使用打点模式 P）。',
      tLinkGuard: (h) => `预览链接目标：“${h}”（离线评审模式保持在当前页）`,
      tNeedComment: '请先填写批注内容再保存。',
      tAdded: '已添加批注，并自动记录精确 CSS 选择器与模块位置！',
      tUpdated: '批注已更新！',
      tLocated: (n, t, s) => `已定位 #${n} → ${t} (${s})`,
      tLocatedFallback: (n, t, s, lvl) => `已通过容错锚点 (L${lvl}) 重新定位 #${n} → ${t} (${s})`,
      tDeleted: (n) => `已删除批注 #${n}。`,
      tSelCopied: '已复制 CSS 选择器到剪贴板！',
      tCopyFailed: '当前浏览器环境未能访问剪贴板，请手动复制。',
      tSaved: (f, c) => `已保存「${f}」（内嵌 ${c} 条批注）。直接把此 HTML 发回给我们即可！`,
      tSavedOverwrite: (f, c) => `已原地覆盖保存至「${f}」（内嵌 ${c} 条批注）。按住 Shift+点击可另存为。`,
      tSaveBtnTip: '保存批注 HTML（Ctrl+S 原地覆盖写回；按住 Shift+点击可另存为）',
      tBriefCopied: '已复制 AI / 开发修改单（Markdown）到剪贴板！',
      tExportJson: '已导出含精确 DOM 定位的结构化 JSON！',
      tInvalidJson: 'JSON 文件格式无效。',
      tMerged: (n, f) => `已从 ${f} 合并 ${n} 条新批注！`,
      tMergedNone: (f) => `${f} 中没有新的批注需要合并（均已存在）。`,
      tLangSwitched: '已切换为简体中文界面。',
      tCountdownCancelled: '已取消 3 秒悬浮定格倒计时。',
      tFreezeStartedTimer: '请把鼠标移到需要定格的悬浮菜单上，3 秒后自动锁死（也可悬停后直接按 F 键）！',
      tIframeBlocked: '无法访问预览页 DOM（file:// 跨域限制），请使用 pack-review-html.py 打包为离线评审版。',
      tDiscardConfirm: '当前有未保存的批注内容，确定要放弃吗？',
      tShotBusy: '正在生成带批注标记的页面截图…',
      tShotDone: (f) => `已导出问题截图「${f}」！`,
      tShotNoAnns: '当前视图暂无批注，已为您导出当前预览视口截图。',
      tShotCrossOrigin: '页面包含外链图片导致离线画布受跨域限制，请使用 extract-review-feedback.py --screenshots 导出高清 Playwright 截图。',
      attachHint: '参考附图（可选，最多 3 张 · 支持 Ctrl+V 直接粘贴或上传）',
      btnAddAttach: '+ 添加附图',
      tAttachLimit: '每条批注最多添加 3 张参考附图。',
      tAttachAdded: '已添加参考附图！',
      tAttachFailed: '添加附图失败，请检查图片格式。',
      locStyle: '渲染样式',
      overallTitle: '整页总览备注（简易批注）',
      overallAutoSave: '自动同步',
      overallSaving: '保存中…',
      overallPlaceholder: '写整页通用说明，无需逐块打点。例如：“其他对应的板块同样存在这种问题，请按 #1/#2 统一调整”…',
      applySimilarLabel: (n) => `同步应用到全页同类元素（共 ${n} 处）`,
      cardSimilarBadge: (n) => `同步应用全页同类（共 ${n} 处）`,
      tSimilarFlashed: (n) => `已闪光高亮全页 ${n} 处同类元素，请肉眼确认是否符合预期。`,
      btnLoadOriginal: '带入原文',
      rewriteTitle: '原文对照改写（Before → After）',
      btnClearRewrite: '清空改写',
      rewriteBefore: '原文：',
      rewriteAfter: '改为：',
      rewritePlaceholder: '已自动带入原文，可直接在此修改几个字生成精确 Before → After 替换单…',
      rewriteDefaultComment: '按下方 Before → After 建议改写更新文案。',
      tArrowSmall: '箭头拖拽距离过短，请从起点拉向终点目标元素。',
      btnMarkupDraw: '圈画',
      markupTitle: '参考附图红笔圈画',
      mtoolPen: '红笔',
      mtoolCircle: '红圈',
      mtoolArrow: '红箭头',
      mtoolMosaic: '隐私打码',
      mtoolUndo: '撤销',
      mtoolClear: '清空',
      markupSave: '完成圈画',
      tMarkupSaved: '已将红笔圈画合成保存到参考附图！',
      tMarkupFailed: '加载参考附图失败，无法打开圈画。'
    }
  };

  const IFRAME_OVERLAY_CSS = `
    html.rr-freeze-anim *:not(.rr-locate-flash):not(.rr-similar-flash),
    html.rr-freeze-anim *::before,
    html.rr-freeze-anim *::after {
      animation-play-state: paused !important;
      transition: none !important;
    }
    [data-rr-frozen-panel="1"] {
      opacity: 1 !important;
      visibility: visible !important;
      pointer-events: auto !important;
      transition: none !important;
    }
    body.rr-mode-pin, body.rr-mode-pin * { cursor: crosshair !important; }
    body.rr-mode-box, body.rr-mode-box *, body.rr-mode-arrow, body.rr-mode-arrow * { cursor: crosshair !important; user-select: none !important; -webkit-user-select: none !important; }
    body.rr-mode-pin .rr-marker-box, body.rr-mode-box .rr-marker-box, body.rr-mode-arrow .rr-marker-box { pointer-events: none !important; }
    body.rr-mode-pin .rr-marker-box-badge, body.rr-mode-box .rr-marker-box-badge, body.rr-mode-arrow .rr-marker-box-badge,
    body.rr-mode-pin .rr-marker-arrow-badge, body.rr-mode-box .rr-marker-arrow-badge, body.rr-mode-arrow .rr-marker-arrow-badge { pointer-events: auto !important; }
    #rr-iframe-overlay, #rr-ruler-layer,
    .rr-hover-box, .rr-hover-tag, .rr-drag-rect, #rr-drag-svg,
    .rr-ruler-box, .rr-ruler-size, .rr-ruler-line, .rr-ruler-pill,
    .rr-marker-pin, .rr-marker-pin *,
    .rr-marker-box, .rr-marker-box-badge, .rr-marker-arrow-badge, .rr-locate-flash, .rr-similar-flash {
      box-sizing: border-box !important;
      letter-spacing: normal !important;
    }
    #rr-ruler-layer { position: fixed; inset: 0; z-index: 2147483646; pointer-events: none; display: none; }
    .rr-ruler-box {
      position: fixed; border: 1.5px solid #0284c7; background: rgba(14, 165, 233, 0.09);
      box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.6); pointer-events: none; border-radius: 2px;
    }
    .rr-ruler-size {
      position: fixed; background: #081d2e; color: #f6e2b3;
      font: 700 11px/1.25 ui-monospace, SFMono-Regular, Menlo, monospace;
      padding: 3px 7px; border-radius: 4px; border: 1px solid #0284c7;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.34); white-space: nowrap; pointer-events: none;
    }
    .rr-ruler-line { position: fixed; pointer-events: none; }
    .rr-ruler-line.is-v { border-left: 1.5px dashed #e11d48; width: 0; }
    .rr-ruler-line.is-h { border-top: 1.5px dashed #e11d48; height: 0; }
    .rr-ruler-pill {
      position: fixed; transform: translate(-50%, -50%);
      background: #e11d48; color: #fff;
      font: 700 10px/1.15 ui-monospace, SFMono-Regular, Menlo, monospace;
      padding: 2px 5px; border-radius: 999px; border: 1px solid #fff;
      box-shadow: 0 2px 6px rgba(0, 0, 0, 0.28); white-space: nowrap; pointer-events: none;
    }
    #rr-iframe-overlay { position: fixed; inset: 0; z-index: 2147483640; pointer-events: none; }
    #rr-drag-svg, .rr-marker-arrows-svg { position: fixed; inset: 0; width: 100%; height: 100%; pointer-events: none; overflow: visible; z-index: 2147483644; }
    #rr-drag-svg { display: none; z-index: 2147483645; }
    .rr-marker-arrow-badge {
      position: fixed; transform: translate(-50%, -50%); background: #e11d48; color: #fff;
      font: 700 11px/1 Inter, system-ui, sans-serif; padding: 3px 8px; border-radius: 999px;
      border: 1.5px solid #fff; box-shadow: 0 3px 10px rgba(0,0,0,0.34); white-space: nowrap;
      pointer-events: auto; cursor: pointer; z-index: 2147483646;
    }
    .rr-marker-arrow-badge.is-resolved { background: #16a34a; opacity: 0.85; }
    .rr-marker-arrow-badge.is-selected { background: #081d2e; color: #f6e2b3; border-color: #c58b46; transform: translate(-50%, -50%) scale(1.1); }
    .rr-hover-box {
      position: fixed; border: 2px solid #c58b46; background: rgba(197, 139, 70, 0.13);
      box-shadow: 0 0 0 1px rgba(8, 29, 46, 0.35); pointer-events: none;
      z-index: 2147483642; display: none; border-radius: 3px;
    }
    .rr-hover-tag {
      position: fixed; background: #081d2e; color: #f6e2b3;
      font: 600 11px/1.3 Inter, system-ui, sans-serif; padding: 4px 8px;
      border-radius: 4px; border: 1px solid #c58b46; white-space: nowrap;
      max-width: min(340px, calc(100vw - 16px)); overflow: hidden; text-overflow: ellipsis;
      box-shadow: 0 6px 18px rgba(0,0,0,0.32); pointer-events: none; z-index: 2147483643; display: none;
    }
    .rr-drag-rect {
      position: fixed; border: 2px dashed #e11d48; background: rgba(225, 29, 72, 0.14);
      pointer-events: none; z-index: 2147483644; display: none; border-radius: 4px;
    }
    .rr-marker-pin {
      position: fixed; width: 26px; height: 26px; margin: -13px 0 0 -13px; padding: 0;
      border-radius: 50% 50% 50% 0; transform: rotate(-45deg);
      background: #e11d48; border: 2px solid #fff; box-shadow: 0 4px 14px rgba(8,29,46,0.45);
      pointer-events: auto; cursor: pointer; z-index: 2147483645;
      display: flex; align-items: center; justify-content: center;
      transition: transform .16s ease, box-shadow .16s ease;
    }
    .rr-marker-pin:hover, .rr-marker-pin.is-selected {
      transform: rotate(-45deg) scale(1.18); z-index: 2147483646;
      box-shadow: 0 0 0 4px rgba(197, 139, 70, 0.55), 0 6px 18px rgba(8,29,46,0.5);
    }
    .rr-marker-pin span { transform: rotate(45deg); color: #fff; font: 700 11px/1 Inter, system-ui, sans-serif; }
    .rr-marker-pin.is-resolved { background: #16a34a; opacity: 0.75; }
    .rr-marker-box {
      position: fixed; border: 2.5px solid #e11d48; background: rgba(225, 29, 72, 0.10);
      border-radius: 4px; pointer-events: auto; cursor: pointer; z-index: 2147483644;
      transition: box-shadow .16s ease;
    }
    .rr-marker-box:hover, .rr-marker-box.is-selected {
      background: rgba(197, 139, 70, 0.18); border-color: #c58b46;
      box-shadow: 0 0 0 4px rgba(197, 139, 70, 0.4);
    }
    .rr-marker-box.is-resolved { border-color: #16a34a; background: rgba(22, 163, 74, 0.08); }
    .rr-marker-box-badge {
      position: absolute; top: -12px; left: -2px; background: #e11d48; color: #fff;
      font: 700 11px/1 Inter, system-ui, sans-serif; padding: 3px 7px; border-radius: 999px;
      border: 1.5px solid #fff; box-shadow: 0 3px 10px rgba(0,0,0,0.3); white-space: nowrap;
    }
    .rr-marker-box.is-resolved .rr-marker-box-badge { background: #16a34a; }
    .rr-marker-box.is-selected .rr-marker-box-badge { background: #081d2e; color: #f6e2b3; border-color: #c58b46; }
    @keyframes rrPulseRing {
      0% { box-shadow: 0 0 0 0 rgba(197, 139, 70, 0.9), inset 0 0 0 3px #c58b46; }
      70% { box-shadow: 0 0 0 14px rgba(197, 139, 70, 0), inset 0 0 0 3px #e11d48; }
      100% { box-shadow: 0 0 0 0 rgba(197, 139, 70, 0), inset 0 0 0 2px #c58b46; }
    }
    .rr-locate-flash { position: fixed; pointer-events: none; z-index: 2147483647; border-radius: 5px; animation: rrPulseRing 0.9s ease-out 3; }
    @keyframes rrSimilarFlash {
      0% { box-shadow: 0 0 0 0 rgba(2, 132, 199, 0.85), inset 0 0 0 2.5px #0284c7; background: rgba(56, 189, 248, 0.22); opacity: 1; }
      45% { box-shadow: 0 0 0 8px rgba(2, 132, 199, 0), inset 0 0 0 2.5px #0284c7; background: rgba(56, 189, 248, 0.14); opacity: 1; }
      88% { box-shadow: 0 0 0 0 rgba(197, 139, 70, 0), inset 0 0 0 2.5px #c58b46; background: rgba(197, 139, 70, 0.12); opacity: 1; }
      100% { box-shadow: 0 0 0 0 rgba(197, 139, 70, 0), inset 0 0 0 2px #c58b46; background: rgba(197, 139, 70, 0); opacity: 0; }
    }
    @keyframes rrSimilarFlashPrimary {
      0% { box-shadow: 0 0 0 0 rgba(225, 29, 72, 0.9), inset 0 0 0 3px #e11d48; background: rgba(225, 29, 72, 0.18); opacity: 1; }
      50% { box-shadow: 0 0 0 10px rgba(225, 29, 72, 0), inset 0 0 0 3px #c58b46; background: rgba(230, 191, 124, 0.16); opacity: 1; }
      88% { box-shadow: 0 0 0 0 rgba(225, 29, 72, 0), inset 0 0 0 3px #e11d48; background: rgba(225, 29, 72, 0.12); opacity: 1; }
      100% { box-shadow: 0 0 0 0 rgba(225, 29, 72, 0), inset 0 0 0 2px #e11d48; background: rgba(225, 29, 72, 0); opacity: 0; }
    }
    #rr-similar-layer { position: absolute; top: 0; left: 0; width: 0; height: 0; overflow: visible; pointer-events: none; z-index: 2147483646; }
    #rr-similar-fixed-layer { position: fixed; inset: 0; pointer-events: none; z-index: 2147483646; }
    .rr-similar-flash { position: absolute; pointer-events: none; z-index: 2147483646; border-radius: 5px; border: 2px dashed #0284c7; animation: rrSimilarFlash 2.6s ease-out forwards; }
    .rr-similar-flash.is-fixed-anchor { position: fixed; }
    .rr-similar-flash.is-primary { border: 2.5px solid #e11d48; box-shadow: inset 0 0 0 1px #f6e2b3; animation: rrSimilarFlashPrimary 2.6s ease-out forwards; }
    .rr-similar-flash.is-focus { border: 2.5px solid #e6bf7c; box-shadow: 0 0 0 3px rgba(230, 191, 124, 0.55), inset 0 0 0 2px #081d2e; }
    .rr-similar-flash.is-pinned { animation: none !important; opacity: 1 !important; background: rgba(56, 189, 248, 0.13); box-shadow: inset 0 0 0 2px #0284c7; }
    .rr-similar-flash.is-primary.is-pinned { background: rgba(225, 29, 72, 0.14); box-shadow: inset 0 0 0 2.5px #e11d48, 0 0 0 2px rgba(246, 226, 179, 0.85); }
  `;

  /* ------------------------------------------------------------------------
   * Pure Utility Helpers
   * ------------------------------------------------------------------------ */
  function esc(v) {
    return String(v == null ? '' : v)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function safeJsonParse(text, fallback) {
    try { return JSON.parse(text); } catch (_) { return fallback; }
  }

  function safeQuerySelector(root, sel) {
    if (!root || !sel || typeof sel !== 'string') return null;
    try { return root.querySelector(sel); } catch (_) { return null; }
  }

  function safeQuerySelectorAll(root, sel) {
    if (!root || !sel || typeof sel !== 'string') return [];
    try { return Array.from(root.querySelectorAll(sel)); } catch (_) { return []; }
  }

  function escapeRegExp(s) {
    return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function sanitizeFilenamePart(raw, fallback) {
    const cleaned = String(raw || '')
      .trim()
      .replace(/[<>:"/\\|?*\x00-\x1f]+/g, '-')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 64);
    return cleaned || fallback;
  }

  function simpleHash(str) {
    let h = 2166136261;
    const s = String(str || '');
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0).toString(36);
  }

  function isRrOverlayElement(el) {
    if (!el || el.nodeType !== 1) return false;
    if (el.closest && el.closest('#rr-iframe-overlay')) return true;
    if (el.id && el.id.startsWith('rr-')) return true;
    return Boolean(el.classList && Array.from(el.classList).some(c => c.startsWith('rr-')));
  }

  function readScriptJson(id, fallback) {
    const el = document.getElementById(id);
    return el ? safeJsonParse(el.textContent || '', fallback) : fallback;
  }

  function decodeBase64Utf8(b64) {
    try {
      const bin = atob(b64);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      return new TextDecoder('utf-8').decode(bytes);
    } catch (err) {
      return `<!doctype html><html><body style="font-family:sans-serif;padding:24px;"><h2>Failed to decode embedded page</h2><pre>${esc(err && err.message)}</pre></body></html>`;
    }
  }

  function hydrateHtmlWithAssets(rawHtml, assetMap) {
    if (!assetMap) return rawHtml;
    const keys = Object.keys(assetMap);
    if (!keys.length) return rawHtml;
    const allTokens = keys.every(k => /^__RR_ASSET_[a-f0-9]+__$/.test(k));
    const re = allTokens
      ? /__RR_ASSET_[a-f0-9]+__/g
      : new RegExp(keys.sort((a, b) => b.length - a.length).map(escapeRegExp).join('|'), 'g');
    return rawHtml.replace(re, (m) => (Object.prototype.hasOwnProperty.call(assetMap, m) ? assetMap[m] : m));
  }

  function triggerDownload(content, mime, fileName) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  }

  /* ------------------------------------------------------------------------
   * DOM Locator Engine (CSS Selector, Classes, Section Landmark, XPath)
   * ------------------------------------------------------------------------ */
  function cleanClasses(el) {
    if (!el || !el.classList) return [];
    return Array.from(el.classList).filter(c =>
      c && !c.startsWith('rr-') && c !== 'is-open' && c !== 'is-active' && c !== 'on' && c !== 'is-hl'
    );
  }

  function pickDistinctiveClasses(el) {
    const all = cleanClasses(el);
    if (all.length <= 2) return all;
    const semantic = all.filter(c => c.length > 4 && !UTILITY_CLASS_RE.test(c));
    return (semantic.length ? semantic : all).slice(0, 2);
  }

  function findDataAttrSelector(el) {
    for (const attr of DATA_SELECTOR_ATTRS) {
      const val = el.getAttribute(attr);
      if (val !== null && val !== '') return `[${attr}="${CSS.escape(val)}"]`;
    }
    return '';
  }

  function appendSiblingIndexIfNeeded(cur, part, hasAttrSel) {
    const parent = cur.parentElement;
    if (!parent) return part;
    const sameTag = Array.from(parent.children).filter(s => s.tagName === cur.tagName);
    if (sameTag.length <= 1) return part;
    if (hasAttrSel) {
      try {
        if (sameTag.filter(s => s.matches(part)).length === 1) return part;
      } catch (_) { /* fall through to nth-of-type */ }
    }
    return `${part}:nth-of-type(${sameTag.indexOf(cur) + 1})`;
  }

  function buildSelectorSegment(cur, doc) {
    if (cur.id && !cur.id.startsWith('rr-')) {
      const idSel = '#' + CSS.escape(cur.id);
      if (safeQuerySelectorAll(doc, idSel).length === 1) return { segment: idSel, uniqueId: true };
    }
    const attrSel = findDataAttrSelector(cur);
    const cls = pickDistinctiveClasses(cur);
    let part = cur.tagName.toLowerCase();
    if (cur.id && !cur.id.startsWith('rr-')) part += '#' + CSS.escape(cur.id);
    if (attrSel) part += attrSel;
    if (cls.length) part += '.' + cls.map(c => CSS.escape(c)).join('.');
    return { segment: appendSiblingIndexIfNeeded(cur, part, Boolean(attrSel)), uniqueId: false };
  }

  function buildUniqueSelector(el, doc) {
    if (!el || el.nodeType !== 1) return '';
    const parts = [];
    let cur = el;
    for (let depth = 0; cur && cur.nodeType === 1 && cur !== doc.documentElement && depth < 16; depth++) {
      const { segment, uniqueId } = buildSelectorSegment(cur, doc);
      parts.unshift(segment);
      const candidate = parts.join(' > ');
      if (uniqueId || safeQuerySelectorAll(doc, candidate).length === 1) return candidate;
      cur = cur.parentElement;
    }
    return parts.join(' > ');
  }

  function buildXPath(el, doc) {
    if (!el || el.nodeType !== 1) return '';
    if (el.id && !el.id.startsWith('rr-') && !el.id.includes('"')) return `//*[@id="${el.id}"]`;
    const segs = [];
    for (let cur = el; cur && cur.nodeType === 1 && cur !== doc.documentElement; cur = cur.parentElement) {
      let idx = 1;
      for (let sib = cur.previousElementSibling; sib; sib = sib.previousElementSibling) {
        if (sib.tagName === cur.tagName) idx++;
      }
      segs.unshift(`${cur.tagName.toLowerCase()}[${idx}]`);
    }
    return '/' + segs.join('/');
  }

  function isLandmarkElement(el, cls) {
    const tag = el.tagName.toLowerCase();
    return LANDMARK_TAGS.has(tag)
      || LANDMARK_ROLES.has(el.getAttribute('role') || '')
      || Boolean(el.getAttribute('data-mega'))
      || cls.some(c => LANDMARK_CLASS_RE.test(c));
  }

  function formatLandmarkLabel(el, cls) {
    let label = el.tagName.toLowerCase();
    if (el.id && !el.id.startsWith('rr-')) label += `#${el.id}`;
    else if (cls.length) label += `.${cls[0]}`;
    const dataMega = el.getAttribute('data-mega');
    const aria = el.getAttribute('aria-label');
    if (dataMega) label += `[data-mega="${dataMega}"]`;
    if (aria) label += ` (${aria})`;
    return label;
  }

  function detectSectionLandmark(el) {
    if (!el) return 'Document';
    const landmarks = [];
    for (let cur = el; cur && cur.nodeType === 1 && cur.tagName !== 'HTML'; cur = cur.parentElement) {
      const cls = cleanClasses(cur);
      if (!isLandmarkElement(cur, cls)) continue;
      const label = formatLandmarkLabel(cur, cls);
      if (!landmarks.includes(label)) landmarks.unshift(label);
      if (landmarks.length >= 3) break;
    }
    return landmarks.length ? landmarks.join(' › ') : 'body';
  }

  function extractElementText(el) {
    const formVal = (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') ? (el.value || '') : '';
    const raw = formVal || el.innerText || el.textContent
      || el.getAttribute('aria-label') || el.getAttribute('alt') || el.getAttribute('placeholder') || '';
    return raw.replace(/\s+/g, ' ').trim().slice(0, 140);
  }

  function parseRgbaColor(raw) {
    const m = String(raw || '').match(/rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)/i);
    if (!m) return null;
    return { r: Number(m[1]), g: Number(m[2]), b: Number(m[3]), a: m[4] === undefined ? 1 : Number(m[4]) };
  }

  function resolveEffectiveBgColor(el, win) {
    for (let cur = el; cur && cur.nodeType === 1; cur = cur.parentElement) {
      const parsed = parseRgbaColor(win.getComputedStyle(cur).backgroundColor);
      if (parsed && parsed.a >= 0.12) return parsed;
    }
    return { r: 255, g: 255, b: 255, a: 1 };
  }

  function channelLuminance(v) {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  }

  function computeContrastRatio(fg, bg) {
    const l1 = 0.2126 * channelLuminance(fg.r) + 0.7152 * channelLuminance(fg.g) + 0.0722 * channelLuminance(fg.b);
    const l2 = 0.2126 * channelLuminance(bg.r) + 0.7152 * channelLuminance(bg.g) + 0.0722 * channelLuminance(bg.b);
    return Number(((Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)).toFixed(2));
  }

  function rgbToHex(c) {
    const hex = (n) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
    return `#${hex(c.r)}${hex(c.g)}${hex(c.b)}`;
  }

  function extractVisualStyle(el, win) {
    if (!el || !win || el.nodeType !== 1) return undefined;
    try {
      const st = win.getComputedStyle(el);
      const fg = parseRgbaColor(st.color);
      const bg = resolveEffectiveBgColor(el, win);
      if (!fg) return undefined;
      const ratio = computeContrastRatio(fg, bg);
      return {
        color: rgbToHex(fg),
        backgroundColor: rgbToHex(bg),
        fontSize: st.fontSize || '',
        fontWeight: st.fontWeight || '',
        contrastRatio: ratio,
        wcagPassAA: ratio >= 4.5
      };
    } catch (_) {
      return undefined;
    }
  }

  function findNearestHeading(el, doc) {
    if (!el || !doc) return '';
    const headings = Array.from(doc.querySelectorAll('h1, h2, h3, h4'));
    let nearest = null;
    for (const h of headings) {
      if (isRrOverlayElement(h)) continue;
      if (h === el) return extractElementText(h).slice(0, 80);
      const pos = h.compareDocumentPosition(el);
      if ((pos & 4) || (pos & 16)) nearest = h;
      else if (pos & 2) break;
    }
    return nearest ? extractElementText(nearest).slice(0, 80) : '';
  }

  function normalizeHrefSignature(rawHref) {
    const raw = String(rawHref || '').trim();
    if (!raw || raw.startsWith('#') || /^(?:javascript:|mailto:|tel:)/i.test(raw)) return '';
    try {
      const u = new URL(raw, 'https://example.invalid');
      const path = (u.pathname || '').replace(/\/+$/, '');
      return path && path !== '/' ? path.slice(0, 120) : '';
    } catch (_) {
      return raw.split(/[?#]/)[0].slice(0, 120);
    }
  }

  function normalizeSrcSignature(rawSrc) {
    const raw = String(rawSrc || '').trim();
    if (!raw || /^(?:data:|blob:)/i.test(raw)) return '';
    const clean = raw.split(/[?#]/)[0];
    const parts = clean.split('/').filter(Boolean);
    return (parts[parts.length - 1] || '').slice(0, 80);
  }

  function extractAttrSignature(el) {
    if (el.id && !el.id.startsWith('rr-')) return `id=${el.id.slice(0, 120)}`;
    for (const attr of ['data-testid', 'aria-label', 'name']) {
      const val = (el.getAttribute(attr) || '').trim();
      if (val) return `${attr}=${val.slice(0, 120)}`;
    }
    const hrefPath = normalizeHrefSignature(el.getAttribute('href'));
    if (hrefPath) return `href=${hrefPath}`;
    const srcName = normalizeSrcSignature(el.getAttribute('src'));
    if (srcName) return `src=${srcName}`;
    return '';
  }

  function extractAnchorHints(el, doc) {
    const nearestHeading = findNearestHeading(el, doc);
    const textPrefix = extractElementText(el).slice(0, 48);
    const attrSignature = extractAttrSignature(el);
    if (!nearestHeading && !textPrefix && !attrSignature) return undefined;
    return { nearestHeading, textPrefix, attrSignature };
  }

  function evaluateXPathSingle(doc, xpath) {
    if (!doc || !xpath || typeof doc.evaluate !== 'function') return null;
    try {
      const res = doc.evaluate(xpath, doc, null, 9, null);
      const node = res?.singleNodeValue;
      return node && node.nodeType === 1 && !isRrOverlayElement(node) ? node : null;
    } catch (_) {
      return null;
    }
  }

  function pickTagPreferred(list, tag) {
    const clean = list.filter(el => el && !isRrOverlayElement(el));
    if (!clean.length) return null;
    if (tag) {
      const exact = clean.find(el => el.tagName.toLowerCase() === tag);
      if (exact) return exact;
    }
    return clean[0];
  }

  function matchByParsedAttrSig(doc, sig, tag) {
    const eqIdx = sig.indexOf('=');
    if (eqIdx <= 0) return null;
    const key = sig.slice(0, eqIdx);
    const val = sig.slice(eqIdx + 1);
    if (!val) return null;
    if (key === 'id') {
      const byId = doc.getElementById(val);
      return byId && !isRrOverlayElement(byId) ? byId : null;
    }
    if (key === 'data-testid' || key === 'aria-label' || key === 'name') {
      return pickTagPreferred(safeQuerySelectorAll(doc, `[${key}="${CSS.escape(val)}"]`), tag);
    }
    if (key === 'href') {
      const hits = Array.from(doc.querySelectorAll('a[href]')).filter(a => normalizeHrefSignature(a.getAttribute('href')) === val);
      return pickTagPreferred(hits, tag);
    }
    if (key === 'src') {
      const hits = Array.from(doc.querySelectorAll('[src]')).filter(n => normalizeSrcSignature(n.getAttribute('src')) === val);
      return pickTagPreferred(hits, tag);
    }
    return null;
  }

  function resolveByAttrSignature(doc, meta) {
    const tag = String(meta?.tag || '').toLowerCase();
    const rawId = String(meta?.id || '');
    if (rawId && !rawId.startsWith('nearest:') && !rawId.startsWith('rr-')) {
      const byId = doc.getElementById(rawId);
      if (byId && !isRrOverlayElement(byId)) return byId;
    }
    const sig = String(meta?.anchorHints?.attrSignature || '');
    return sig ? matchByParsedAttrSig(doc, sig, tag) : null;
  }

  function scoreTextMatch(candLow, prefixLow) {
    if (!candLow) return 0;
    if (candLow.startsWith(prefixLow)) return 60;
    if (candLow.length >= 4 && prefixLow.startsWith(candLow)) return 60;
    if (candLow.includes(prefixLow)) return 42;
    if (candLow.length >= 6 && prefixLow.includes(candLow)) return 42;
    return 0;
  }

  function scoreHeadingMatch(cand, doc, headingLow) {
    if (!headingLow) return 0;
    const candHead = findNearestHeading(cand, doc).toLowerCase();
    if (!candHead) return 0;
    if (candHead === headingLow) return 30;
    return (candHead.includes(headingLow) || headingLow.includes(candHead)) ? 15 : 0;
  }

  function scoreSemanticCandidate(cand, doc, meta, prefixLow, headingLow) {
    const candText = extractElementText(cand);
    const base = scoreTextMatch(candText.toLowerCase(), prefixLow);
    if (!base) return 0;
    let score = base + scoreHeadingMatch(cand, doc, headingLow);
    const metaClasses = Array.isArray(meta?.classes) ? meta.classes : [];
    if (metaClasses.length && cleanClasses(cand).some(c => metaClasses.includes(c))) score += 15;
    const origLen = String(meta?.textSnippet || '').length;
    if (origLen > 0 && candText.length >= origLen * 0.7 && candText.length <= origLen * 1.35) score += 10;
    return score;
  }

  function isSemanticTagEligible(tag) {
    return Boolean(tag) && tag !== 'unknown' && tag !== 'html' && tag !== 'body';
  }

  function resolveBySemanticHints(doc, meta) {
    const tag = String(meta?.tag || '').toLowerCase();
    if (!isSemanticTagEligible(tag)) return null;
    const rawPrefix = meta?.anchorHints?.textPrefix || meta?.textSnippet || '';
    const prefix = String(rawPrefix).trim().slice(0, 48);
    if (prefix.length < 3) return null;
    const prefixLow = prefix.toLowerCase();
    const headingLow = String(meta?.anchorHints?.nearestHeading || '').trim().toLowerCase();
    const win = doc.defaultView;
    let bestEl = null;
    let bestScore = 0;
    for (const cand of safeQuerySelectorAll(doc, tag)) {
      if (isRrOverlayElement(cand)) continue;
      if (win && !isElementVisible(cand, win)) continue;
      const sc = scoreSemanticCandidate(cand, doc, meta, prefixLow, headingLow);
      if (sc > bestScore) { bestScore = sc; bestEl = cand; }
    }
    return bestScore >= 60 ? bestEl : null;
  }

  function isTextDrifted(el, meta) {
    const prefix = String(meta?.anchorHints?.textPrefix || '').trim().toLowerCase();
    if (prefix.length < 8) return false;
    const actual = extractElementText(el).toLowerCase();
    return Boolean(actual) && scoreTextMatch(actual, prefix) === 0;
  }

  function resolveFallbackAfterDrift(doc, meta) {
    const l3 = resolveByAttrSignature(doc, meta);
    if (l3) return { el: l3, level: 3 };
    const l4 = resolveBySemanticHints(doc, meta);
    return l4 ? { el: l4, level: 4 } : null;
  }

  function resolveElementWithFallback(doc, meta) {
    if (!doc || !meta) return { el: null, level: 0 };
    const l1 = meta.cssSelector ? safeQuerySelector(doc, meta.cssSelector) : null;
    if (l1 && !isRrOverlayElement(l1)) {
      if (!isTextDrifted(l1, meta)) return { el: l1, level: 1 };
      return resolveFallbackAfterDrift(doc, meta) || { el: l1, level: 1 };
    }
    const l2 = evaluateXPathSingle(doc, meta.xpath);
    if (l2) {
      if (!isTextDrifted(l2, meta)) return { el: l2, level: 2 };
      return resolveFallbackAfterDrift(doc, meta) || { el: l2, level: 2 };
    }
    return resolveFallbackAfterDrift(doc, meta) || { el: null, level: 0 };
  }

  function extractDomMeta(el, doc, win) {
    if (!el || el.nodeType !== 1) {
      return { tag: 'unknown', id: '', classes: [], section: 'Document', cssSelector: '', xpath: '', textSnippet: '' };
    }
    const nearestIdEl = el.closest ? el.closest('[id]:not([id^="rr-"])') : null;
    const ownId = el.id && !el.id.startsWith('rr-') ? el.id : '';
    return {
      tag: el.tagName.toLowerCase(),
      id: ownId || (nearestIdEl ? `nearest:#${nearestIdEl.id}` : ''),
      classes: cleanClasses(el),
      section: detectSectionLandmark(el),
      cssSelector: buildUniqueSelector(el, doc),
      xpath: buildXPath(el, doc),
      textSnippet: extractElementText(el),
      visualStyle: extractVisualStyle(el, win || doc.defaultView),
      anchorHints: extractAnchorHints(el, doc)
    };
  }

  function isElementVisible(el, win) {
    if (!el || el.nodeType !== 1) return false;
    const st = win.getComputedStyle(el);
    if (st.display === 'none' || st.visibility === 'hidden' || parseFloat(st.opacity) < 0.05) return false;
    const r = el.getBoundingClientRect();
    return r.width > 1 && r.height > 1;
  }

  function getSemanticClasses(el) {
    return cleanClasses(el).filter(c => c.length >= 3 && !UTILITY_CLASS_RE.test(c));
  }

  function buildTableColumnSimilarQuery(el, tag) {
    const row = el.parentElement;
    if (!row || row.tagName !== 'TR') return '';
    const idx = Array.from(row.children).indexOf(el) + 1;
    return idx > 0 ? `table tr > ${tag}:nth-child(${idx})` : '';
  }

  function buildSimilarQuery(el) {
    if (!el || el.nodeType !== 1) return '';
    const tag = el.tagName.toLowerCase();
    const semCls = getSemanticClasses(el);
    if (semCls.length) {
      return `${tag}.${semCls.slice(0, 2).map(c => CSS.escape(c)).join('.')}`;
    }
    if (tag === 'th' || tag === 'td') return buildTableColumnSimilarQuery(el, tag);
    const parent = el.parentElement;
    if (!parent || parent === el.ownerDocument?.body) return '';
    const parentCls = getSemanticClasses(parent);
    const strongParent = parentCls.find(c => SIMILAR_PARENT_CLASS_RE.test(c)) || (!GENERIC_BROAD_TAGS.has(tag) ? parentCls[0] : '');
    return strongParent ? `.${CSS.escape(strongParent)} > ${tag}` : '';
  }

  function findSimilarElements(el, doc, win) {
    if (!el || !doc || !win) return [];
    const query = buildSimilarQuery(el);
    if (!query) return [];
    const out = [];
    const seen = new Set();
    for (const cand of safeQuerySelectorAll(doc, query)) {
      if (cand === el || isRrOverlayElement(cand) || !isElementVisible(cand, win)) continue;
      const selector = buildUniqueSelector(cand, doc);
      if (!selector || seen.has(selector)) continue;
      seen.add(selector);
      out.push({ selector, tag: cand.tagName.toLowerCase(), text: extractElementText(cand).slice(0, 80) });
      if (out.length >= 20) break;
    }
    return out;
  }

  const SIMILAR_FLASH_DURATION_MS = 2650;
  const MINIMAP_IDLE_HIDE_MS = 12000;
  const similarDocSessions = new WeakMap();

  function formatMatchChipLabel(entry, idx, ctx) {
    const tag = entry.tag || entry.el?.tagName?.toLowerCase() || 'el';
    const cls = entry.el ? cleanClasses(entry.el).slice(0, 1) : [];
    const tagStr = cls.length ? `${tag}.${cls[0]}` : tag;
    const prefix = entry.isPrimary ? `★ ${ctx ? tr(ctx, 'minimapPrimaryTag') : 'primary'}` : `#${idx + 1}`;
    const snippet = (entry.text || '').trim().slice(0, 28);
    return `${prefix} · ${tagStr}${snippet ? ' — ' + snippet : ''}`;
  }

  function collectSimilarEntries(doc, win, similarList, primarySelector, primaryMeta) {
    const entries = [];
    const seen = new Set();
    if (primarySelector) {
      const pEl = safeQuerySelector(doc, primarySelector);
      if (pEl && isElementVisible(pEl, win)) {
        seen.add(pEl);
        entries.push({
          el: pEl,
          selector: primarySelector,
          tag: primaryMeta?.tag || pEl.tagName.toLowerCase(),
          text: primaryMeta?.textSnippet || extractElementText(pEl).slice(0, 60),
          isPrimary: true
        });
      }
    }
    for (const item of similarList || []) {
      const el = item?.selector ? safeQuerySelector(doc, item.selector) : null;
      if (!el || seen.has(el) || !isElementVisible(el, win)) continue;
      seen.add(el);
      entries.push({
        el,
        selector: item.selector,
        tag: item.tag || el.tagName.toLowerCase(),
        text: item.text || extractElementText(el).slice(0, 60),
        isPrimary: false
      });
    }
    return entries;
  }

  function needsFixedSimilarAnchor(el, win) {
    for (let cur = el; cur && cur.nodeType === 1 && cur !== el.ownerDocument?.body && cur !== el.ownerDocument?.documentElement; cur = cur.parentElement) {
      const st = win.getComputedStyle(cur);
      if (st.position === 'fixed' || st.position === 'sticky') return true;
      if (cur !== el && /(auto|scroll)/.test(st.overflowY + ' ' + st.overflowX) && (cur.scrollHeight > cur.clientHeight + 2 || cur.scrollWidth > cur.clientWidth + 2)) {
        return true;
      }
    }
    return false;
  }

  function positionSimilarFlashBoxes(session) {
    if (!session) return;
    const { entries, win, layer } = session;
    const layerRect = layer ? layer.getBoundingClientRect() : { left: 0, top: 0 };
    for (const entry of entries) {
      const box = entry.box;
      if (!box) continue;
      if (!entry.el?.isConnected || !isElementVisible(entry.el, win)) {
        box.style.display = 'none';
        continue;
      }
      const r = entry.el.getBoundingClientRect();
      box.style.display = 'block';
      if (entry.useFixed) {
        box.style.left = `${(r.left - 2).toFixed(1)}px`;
        box.style.top = `${(r.top - 2).toFixed(1)}px`;
      } else {
        box.style.left = `${(r.left - layerRect.left - 2).toFixed(1)}px`;
        box.style.top = `${(r.top - layerRect.top - 2).toFixed(1)}px`;
      }
      box.style.width = `${(r.width + 4).toFixed(1)}px`;
      box.style.height = `${(r.height + 4).toFixed(1)}px`;
    }
  }

  function spreadTickPositions(placed, trackH) {
    const minGap = 6.5;
    placed.sort((a, b) => a.yPx - b.yPx);
    for (let i = 1; i < placed.length; i++) {
      if (placed[i].yPx - placed[i - 1].yPx < minGap) placed[i].yPx = placed[i - 1].yPx + minGap;
    }
    const maxPx = Math.max(4, trackH - 4);
    if (placed[placed.length - 1].yPx <= maxPx) return;
    placed[placed.length - 1].yPx = maxPx;
    for (let i = placed.length - 2; i >= 0; i--) {
      if (placed[i + 1].yPx - placed[i].yPx < minGap) placed[i].yPx = Math.max(4, placed[i + 1].yPx - minGap);
    }
  }

  function layoutMinimapTicks(ctx, entries, win, docH) {
    const ticks = Array.from(ctx.ui.minimapTicksEl?.querySelectorAll('.rr-minimap-tick') || []);
    const trackH = ctx.ui.minimapTrackEl?.clientHeight || 0;
    const placed = [];
    ticks.forEach((btn, i) => {
      const ent = entries[i];
      if (!ent?.el?.isConnected) return;
      const absY = ent.el.getBoundingClientRect().top + win.scrollY;
      const ratio = Math.max(0.005, Math.min(0.995, absY / docH));
      placed.push({ btn, ratio, yPx: trackH > 0 ? ratio * trackH : 0 });
    });
    if (trackH > 0 && placed.length) {
      spreadTickPositions(placed, trackH);
      placed.forEach(({ btn, yPx }) => { btn.style.top = `${yPx.toFixed(1)}px`; });
      return;
    }
    placed.forEach(({ btn, ratio }) => { btn.style.top = `${(ratio * 100).toFixed(2)}%`; });
  }

  function updateMinimapMetrics(ctx, session) {
    const mm = ctx?.ui?.minimapEl;
    if (!mm || mm.hidden || !session?.doc || !session?.win) return;
    const { doc, win, entries } = session;
    const docH = Math.max(doc.documentElement?.scrollHeight || 0, doc.body?.scrollHeight || 0, win.innerHeight || 1);
    const vpH = Math.max(1, win.innerHeight || 1);
    if (ctx.ui.minimapVpEl) {
      const topPct = Math.max(0, Math.min(100, (win.scrollY / docH) * 100));
      const hPct = Math.max(4, Math.min(100 - topPct, (vpH / docH) * 100));
      ctx.ui.minimapVpEl.style.top = `${topPct.toFixed(2)}%`;
      ctx.ui.minimapVpEl.style.height = `${hPct.toFixed(2)}%`;
    }
    layoutMinimapTicks(ctx, entries, win, docH);
  }

  function clearSimilarBoxesOnly(session) {
    if (!session) return;
    clearTimeout(session.flashTimer);
    session.flashTimer = null;
    if (session.layer?.parentNode) session.layer.remove();
    if (session.fixedLayer?.parentNode) session.fixedLayer.remove();
    session.layer = null;
    session.fixedLayer = null;
    session.entries.forEach(e => { e.box = null; });
  }

  function clearSimilarFlash(doc, ctx) {
    if (!doc) return;
    const session = similarDocSessions.get(doc);
    if (session) {
      clearTimeout(session.flashTimer);
      clearTimeout(session.minimapTimer);
      if (session.win) {
        session.win.removeEventListener('scroll', session.onSync);
        session.win.removeEventListener('resize', session.onSync);
      }
      doc.removeEventListener('scroll', session.onSync, true);
      if (session.layer?.parentNode) session.layer.remove();
      if (session.fixedLayer?.parentNode) session.fixedLayer.remove();
      similarDocSessions.delete(doc);
    }
    doc.querySelectorAll('#rr-similar-layer, #rr-similar-fixed-layer, .rr-similar-flash').forEach(n => n.remove());
    if (ctx?.ui?.minimapEl) {
      if (!ctx.activeMinimapSession || ctx.activeMinimapSession.doc === doc) {
        ctx.ui.minimapEl.hidden = true;
        if (ctx.ui.minimapTipEl) ctx.ui.minimapTipEl.hidden = true;
        ctx.activeMinimapSession = null;
      }
    }
  }

  function spawnSimilarBoxes(doc, win, session, focusIdx) {
    clearSimilarBoxesOnly(session);
    const layer = doc.createElement('div');
    layer.id = 'rr-similar-layer';
    doc.body.appendChild(layer);
    session.layer = layer;
    let fixedLayer = null;
    session.entries.forEach((ent, i) => {
      ent.useFixed = needsFixedSimilarAnchor(ent.el, win);
      const box = doc.createElement('div');
      box.className = 'rr-similar-flash'
        + (ent.useFixed ? ' is-fixed-anchor' : '')
        + (ent.isPrimary ? ' is-primary' : '')
        + (focusIdx === i ? ' is-focus' : '')
        + (session.pinned ? ' is-pinned' : '');
      box.dataset.rrSimIdx = String(i);
      if (ent.useFixed) {
        if (!fixedLayer) {
          fixedLayer = doc.createElement('div');
          fixedLayer.id = 'rr-similar-fixed-layer';
          doc.body.appendChild(fixedLayer);
          session.fixedLayer = fixedLayer;
        }
        fixedLayer.appendChild(box);
      } else {
        layer.appendChild(box);
      }
      ent.box = box;
    });
    positionSimilarFlashBoxes(session);
    if (!session.pinned) {
      session.flashTimer = setTimeout(() => {
        if (!session.pinned) clearSimilarBoxesOnly(session);
      }, SIMILAR_FLASH_DURATION_MS);
    }
  }

  function scheduleMinimapIdleHide(ctx, session) {
    clearTimeout(session.minimapTimer);
    if (session.pinned) return;
    session.minimapTimer = setTimeout(() => {
      if (!session.pinned) clearSimilarFlash(session.doc, ctx);
    }, MINIMAP_IDLE_HIDE_MS);
  }

  function updateMinimapPinUI(ctx, pinned) {
    const pinBtn = ctx?.ui?.minimapPinBtn;
    if (!pinBtn) return;
    pinBtn.classList.toggle('is-pinned', Boolean(pinned));
    pinBtn.setAttribute('aria-pressed', pinned ? 'true' : 'false');
    pinBtn.title = tr(ctx, pinned ? 'minimapUnpinTip' : 'minimapPinTip');
  }

  function renderMinimap(ctx, session) {
    const mm = ctx?.ui?.minimapEl;
    const ticksEl = ctx?.ui?.minimapTicksEl;
    if (!mm || !ticksEl) return;
    ctx.activeMinimapSession = session;
    if (ctx.ui.minimapLabelEl) ctx.ui.minimapLabelEl.textContent = tr(ctx, 'minimapCount', session.entries.length);
    if (ctx.ui.minimapCloseBtn) ctx.ui.minimapCloseBtn.title = tr(ctx, 'minimapCloseTip');
    updateMinimapPinUI(ctx, session.pinned);
    ticksEl.innerHTML = '';
    const tipEl = ctx.ui.minimapTipEl;
    if (tipEl) tipEl.hidden = true;

    session.entries.forEach((ent, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'rr-minimap-tick' + (ent.isPrimary ? ' is-primary' : '');
      const label = formatMatchChipLabel(ent, idx, ctx);
      btn.title = label;
      btn.setAttribute('aria-label', label);
      btn.dataset.mmIdx = String(idx);
      btn.addEventListener('mouseenter', () => {
        if (!tipEl) return;
        tipEl.textContent = label;
        tipEl.style.top = `${btn.offsetTop + (ctx.ui.minimapTrackEl?.offsetTop || 0) + 5}px`;
        tipEl.hidden = false;
      });
      btn.addEventListener('mouseleave', () => { if (tipEl) tipEl.hidden = true; });
      btn.addEventListener('click', () => {
        if (!ent.el?.isConnected) return;
        ticksEl.querySelectorAll('.rr-minimap-tick').forEach((t, ti) => t.classList.toggle('is-focus', ti === idx));
        ent.el.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
        spawnSimilarBoxes(session.doc, session.win, session, idx);
        scheduleMinimapIdleHide(ctx, session);
        setTimeout(() => {
          positionSimilarFlashBoxes(session);
          updateMinimapMetrics(ctx, session);
        }, 160);
      });
      ticksEl.appendChild(btn);
    });
    mm.hidden = false;
    updateMinimapMetrics(ctx, session);
    scheduleMinimapIdleHide(ctx, session);
  }

  function flashSimilarElements(doc, similarList, opts) {
    if (!doc || !Array.isArray(similarList) || !similarList.length) return 0;
    const ctx = opts?.ctx || null;
    clearSimilarFlash(doc, ctx);
    const win = doc.defaultView || window;
    const entries = collectSimilarEntries(doc, win, similarList, opts?.primarySelector, opts?.primaryMeta);
    if (!entries.length) return 0;

    const session = {
      doc,
      win,
      entries,
      layer: null,
      fixedLayer: null,
      pinned: Boolean(opts?.pinned),
      flashTimer: null,
      minimapTimer: null,
      onSync: () => {
        positionSimilarFlashBoxes(session);
        if (ctx) updateMinimapMetrics(ctx, session);
      }
    };
    similarDocSessions.set(doc, session);
    spawnSimilarBoxes(doc, win, session, -1);
    win.addEventListener('scroll', session.onSync, { passive: true });
    doc.addEventListener('scroll', session.onSync, { passive: true, capture: true });
    win.addEventListener('resize', session.onSync, { passive: true });
    if (ctx) renderMinimap(ctx, session);
    return entries.length;
  }

  /* ------------------------------------------------------------------------
   * Annotation Sanitization (Hardens Imported / Stored JSON)
   * ------------------------------------------------------------------------ */
  function optNum(val, fallback) {
    return typeof val === 'number' && Number.isFinite(val) ? val : fallback;
  }

  function sanitizeVisualStyle(vs) {
    if (!vs || typeof vs !== 'object') return undefined;
    const ratio = optNum(vs.contrastRatio, undefined);
    return {
      color: String(vs.color || ''),
      backgroundColor: String(vs.backgroundColor || ''),
      fontSize: String(vs.fontSize || ''),
      fontWeight: String(vs.fontWeight || ''),
      contrastRatio: ratio,
      wcagPassAA: typeof vs.wcagPassAA === 'boolean' ? vs.wcagPassAA : (ratio !== undefined ? ratio >= 4.5 : undefined)
    };
  }

  function sanitizeOverlapped(list) {
    if (!Array.isArray(list)) return undefined;
    return list.filter(o => o && typeof o === 'object').map(o => ({
      tag: String(o.tag || ''),
      classes: Array.isArray(o.classes) ? o.classes.map(String) : [],
      selector: String(o.selector || ''),
      text: String(o.text || ''),
      visualStyle: sanitizeVisualStyle(o.visualStyle)
    }));
  }

  function sanitizeAttachments(list) {
    if (!Array.isArray(list)) return undefined;
    const clean = list
      .filter(it => it && typeof it === 'object' && (it.url || it.dataUrl))
      .slice(0, 3)
      .map((it, i) => ({
        id: String(it.id || `att_${i + 1}`),
        name: String(it.name || 'reference.webp'),
        url: it.url ? String(it.url) : undefined,
        dataUrl: it.dataUrl ? String(it.dataUrl) : undefined,
        file: it.file ? String(it.file) : undefined,
        rel_path: it.rel_path ? String(it.rel_path) : undefined,
        width: optNum(it.width, undefined),
        height: optNum(it.height, undefined)
      }));
    return clean.length ? clean : undefined;
  }

  function sanitizeSimilarElements(list) {
    if (!Array.isArray(list)) return undefined;
    const clean = list
      .filter(o => o && typeof o === 'object' && o.selector)
      .slice(0, 20)
      .map(o => ({
        selector: String(o.selector || ''),
        tag: String(o.tag || ''),
        text: String(o.text || '').slice(0, 100)
      }));
    return clean.length ? clean : undefined;
  }

  function sanitizeAnchorHints(raw) {
    if (!raw || typeof raw !== 'object') return undefined;
    const nearestHeading = String(raw.nearestHeading || '').trim().slice(0, 120);
    const textPrefix = String(raw.textPrefix || '').trim().slice(0, 80);
    const attrSignature = String(raw.attrSignature || '').trim().slice(0, 200);
    if (!nearestHeading && !textPrefix && !attrSignature) return undefined;
    return { nearestHeading, textPrefix, attrSignature };
  }

  function sanitizeMeta(rawMeta) {
    const m = (rawMeta && typeof rawMeta === 'object') ? rawMeta : {};
    return {
      tag: String(m.tag || 'unknown'),
      id: String(m.id || ''),
      classes: Array.isArray(m.classes) ? m.classes.map(String) : [],
      section: String(m.section || 'Document'),
      cssSelector: String(m.cssSelector || ''),
      xpath: String(m.xpath || ''),
      textSnippet: String(m.textSnippet || ''),
      visualStyle: sanitizeVisualStyle(m.visualStyle),
      anchorHints: sanitizeAnchorHints(m.anchorHints),
      overlappedElements: sanitizeOverlapped(m.overlappedElements),
      similarElements: sanitizeSimilarElements(m.similarElements)
    };
  }

  function sanitizeAnchor(rawAnchor) {
    const a = (rawAnchor && typeof rawAnchor === 'object') ? rawAnchor : {};
    return {
      relX: optNum(a.relX, undefined),
      relY: optNum(a.relY, undefined),
      offX: optNum(a.offX, undefined),
      offY: optNum(a.offY, undefined),
      width: optNum(a.width, 80),
      height: optNum(a.height, 40),
      pageX: optNum(a.pageX, 0),
      pageY: optNum(a.pageY, 0)
    };
  }

  function sanitizeHoverState(rawHover) {
    if (!rawHover || typeof rawHover !== 'object' || !rawHover.frozen) return null;
    return {
      frozen: true,
      label: String(rawHover.label || 'Frozen Hover'),
      panelSelector: String(rawHover.panelSelector || ''),
      triggerSelector: String(rawHover.triggerSelector || ''),
      chainSelectors: Array.isArray(rawHover.chainSelectors) ? rawHover.chainSelectors.map(String) : [],
      activeTabs: Array.isArray(rawHover.activeTabs) ? rawHover.activeTabs.map(String) : []
    };
  }

  function parsePositiveInt(val, fallback) {
    const n = Number(val);
    return Number.isFinite(n) && n > 0 ? Math.floor(n) : fallback;
  }

  function pickValidId(list, val, fallback) {
    return list.some(item => item.id === val) ? val : fallback;
  }

  function resolveCategories(config) {
    const raw = Array.isArray(config?.categories) ? config.categories : [];
    const clean = raw
      .filter(c => c && typeof c === 'object' && c.id)
      .map(c => ({
        id: String(c.id),
        label: String(c.label || c.id),
        labelZh: String(c.labelZh || c.label || c.id),
        color: String(c.color || '#c58b46')
      }));
    return clean.length ? clean : DEFAULT_CATEGORIES;
  }

  function resolveQuickPhrases(config) {
    if (Array.isArray(config?.quickPhrases)) return config.quickPhrases;
    return DEFAULT_QUICK_PHRASES;
  }

  function findCategory(ctx, id) {
    const cats = ctx.categories || DEFAULT_CATEGORIES;
    return cats.find(c => c.id === id) || cats[0];
  }

  function pickFallbackCategory(cats) {
    return cats.some(c => c.id === 'visual') ? 'visual' : cats[0].id;
  }

  function pickOptionalResolution(raw) {
    return (raw.agentResolution && typeof raw.agentResolution === 'object') ? raw.agentResolution : undefined;
  }

  function resolveAnnType(rawType) {
    if (rawType === 'box') return 'box';
    if (rawType === 'arrow') return 'arrow';
    return 'pin';
  }

  function sanitizeArrowFields(raw) {
    return {
      targetMeta: raw.targetMeta && typeof raw.targetMeta === 'object' ? sanitizeMeta(raw.targetMeta) : undefined,
      startAnchor: raw.startAnchor && typeof raw.startAnchor === 'object' ? sanitizeAnchor(raw.startAnchor) : undefined,
      endAnchor: raw.endAnchor && typeof raw.endAnchor === 'object' ? sanitizeAnchor(raw.endAnchor) : undefined
    };
  }

  function sanitizeAnnotation(raw, fallbackNum, categories) {
    if (!raw || typeof raw !== 'object') return null;
    const cats = (Array.isArray(categories) && categories.length) ? categories : DEFAULT_CATEGORIES;
    const version = String(raw.version || 'MAIN');
    return {
      id: String(raw.id || ('ann_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6))),
      num: parsePositiveInt(raw.num, fallbackNum),
      type: resolveAnnType(raw.type),
      version,
      versionLabel: String(raw.versionLabel || version),
      viewport: String(raw.viewport || '100%'),
      viewportWidth: optNum(raw.viewportWidth, undefined),
      viewportHeight: optNum(raw.viewportHeight, undefined),
      category: pickValidId(cats, raw.category, pickFallbackCategory(cats)),
      priority: pickValidId(PRIORITIES, raw.priority, 'medium'),
      comment: String(raw.comment || ''),
      author: String(raw.author || 'Reviewer'),
      status: raw.status === 'resolved' ? 'resolved' : 'open',
      createdAt: raw.createdAt ? String(raw.createdAt) : new Date().toISOString(),
      updatedAt: raw.updatedAt ? String(raw.updatedAt) : undefined,
      meta: sanitizeMeta(raw.meta),
      anchor: sanitizeAnchor(raw.anchor),
      ...sanitizeArrowFields(raw),
      hoverState: sanitizeHoverState(raw.hoverState),
      applyToSimilar: Boolean(raw.applyToSimilar),
      suggestedText: raw.suggestedText ? String(raw.suggestedText).trim() : undefined,
      attachments: sanitizeAttachments(raw.attachments),
      agentResolution: pickOptionalResolution(raw),
      ownerVerified: typeof raw.ownerVerified === 'boolean' ? raw.ownerVerified : undefined
    };
  }

  /* ------------------------------------------------------------------------
   * CSS Hover Mirroring Engine
   * ------------------------------------------------------------------------ */
  function mirrorHoverStyleRule(rule) {
    const sel = rule.selectorText || '';
    if (!sel.includes(':hover') && !sel.includes(':focus-within')) return null;
    const mirrored = sel.replace(/:hover/g, '.rr-force-hover').replace(/:focus-within/g, '.rr-force-hover');
    return `${mirrored} { ${rule.style.cssText} }`;
  }

  function wrapGroupedRule(rule, win, innerRules) {
    const body = innerRules.join('\n');
    if (win.CSSMediaRule && rule instanceof win.CSSMediaRule) return `@media ${rule.conditionText} { ${body} }`;
    if (win.CSSSupportsRule && rule instanceof win.CSSSupportsRule) return `@supports ${rule.conditionText} { ${body} }`;
    if (win.CSSContainerRule && rule instanceof win.CSSContainerRule) return `@container ${rule.conditionText} { ${body} }`;
    if (win.CSSLayerBlockRule && rule instanceof win.CSSLayerBlockRule) {
      return rule.name ? `@layer ${rule.name} { ${body} }` : `@layer { ${body} }`;
    }
    return null;
  }

  function collectMirroredRules(ruleList, win) {
    const out = [];
    for (const rule of Array.from(ruleList)) {
      if (rule.type === 1) {
        const mirrored = mirrorHoverStyleRule(rule);
        if (mirrored) out.push(mirrored);
      } else if (rule.cssRules && rule.cssRules.length) {
        const inner = collectMirroredRules(rule.cssRules, win);
        const wrapped = inner.length ? wrapGroupedRule(rule, win, inner) : null;
        if (wrapped) out.push(wrapped);
      }
    }
    return out;
  }

  function injectHoverMirrorCss(doc) {
    if (doc.getElementById('rr-injected-style')) return;
    const win = doc.defaultView || window;
    const mirrored = [];
    for (const sheet of Array.from(doc.styleSheets)) {
      try {
        if (sheet.cssRules) mirrored.push(...collectMirroredRules(sheet.cssRules, win));
      } catch (_) { /* skip cross-origin stylesheet */ }
    }
    const style = doc.createElement('style');
    style.id = 'rr-injected-style';
    style.textContent = `${mirrored.join('\n')}\n${IFRAME_OVERLAY_CSS}`;
    doc.head.appendChild(style);
  }

  /* ------------------------------------------------------------------------
   * Hover Freeze & Replay Engine
   * ------------------------------------------------------------------------ */
  function detectJsMegaContext(doc) {
    const panel = doc.querySelector('.rh-mega.is-open, .rgc-mega.is-open');
    if (!panel) return null;
    const key = panel.getAttribute('data-mega') || '';
    const trigger = doc.querySelector(`[data-trigger="${key}"]`);
    const activeTabs = Array.from(panel.querySelectorAll('.is-active[data-vtab], .is-active[data-ctab], .on[data-vtab], .on[data-ctab]'))
      .map(t => buildUniqueSelector(t, doc));
    return {
      label: (panel.getAttribute('aria-label') || key || 'Dropdown Menu').replace(/\bmenu\b/i, 'Mega Menu'),
      panelEl: panel,
      panelSelector: buildUniqueSelector(panel, doc),
      triggerEl: trigger,
      triggerSelector: trigger ? buildUniqueSelector(trigger, doc) : '',
      activeTabs
    };
  }

  function detectHoverNavAContext(doc) {
    const item = doc.querySelector('.rga-nav-item:hover, .rga-nav-item.rr-force-hover, .rga-nav-item.is-open');
    if (!item) return null;
    const mega = item.querySelector('.rga-mega');
    const link = item.querySelector('.rga-nav-link');
    const activeTabs = mega ? Array.from(mega.querySelectorAll('[data-tab].is-active')).map(t => buildUniqueSelector(t, doc)) : [];
    return {
      label: ((link && link.textContent.trim()) || 'Dropdown') + ' Mega Menu',
      panelEl: mega,
      panelSelector: mega ? buildUniqueSelector(mega, doc) : '',
      triggerEl: item,
      triggerSelector: buildUniqueSelector(item, doc),
      activeTabs
    };
  }

  function detectSearchPopoverContext(doc) {
    const wrap = doc.querySelector('.rgc-search-wrap.is-open, .rh-search.rh-sopen');
    if (!wrap) return null;
    return {
      label: 'Search Dropdown',
      panelEl: wrap.querySelector('.rgc-search-pop, .rh-sug') || wrap,
      panelSelector: buildUniqueSelector(wrap, doc),
      triggerEl: wrap,
      triggerSelector: buildUniqueSelector(wrap, doc),
      activeTabs: []
    };
  }

  function findVisiblePopupPanel(rawHovered, deepest, win) {
    const direct = deepest.closest(POPUP_SELECTOR);
    if (direct) return direct;
    for (let i = rawHovered.length - 1; i >= 0; i--) {
      const match = rawHovered[i].querySelector(POPUP_SELECTOR);
      if (match && isElementVisible(match, win)) return match;
    }
    for (let i = rawHovered.length - 1; i >= 0; i--) {
      const popup = Array.from(rawHovered[i].children).find(c => {
        if (c === deepest || isRrOverlayElement(c)) return false;
        const pos = win.getComputedStyle(c).position;
        return (pos === 'absolute' || pos === 'fixed') && isElementVisible(c, win);
      });
      if (popup) return popup;
    }
    return null;
  }

  function detectGenericHoverContext(doc, win) {
    const rawHovered = Array.from(doc.querySelectorAll(':hover')).filter(el =>
      el && el !== doc.documentElement && el !== doc.body && !isRrOverlayElement(el)
    );
    const deepest = rawHovered.length ? rawHovered[rawHovered.length - 1] : null;
    if (!deepest) return null;
    const panelEl = findVisiblePopupPanel(rawHovered, deepest, win);
    const region = panelEl || deepest.closest('nav, header') || deepest;
    const label = (region.getAttribute('aria-label') || cleanClasses(region)[0] || region.tagName.toLowerCase()) + ' (Pinned Hover)';
    return {
      label,
      panelEl: panelEl || region,
      panelSelector: buildUniqueSelector(panelEl || region, doc),
      triggerEl: deepest,
      triggerSelector: buildUniqueSelector(deepest, doc),
      activeTabs: [],
      hoveredChain: rawHovered
    };
  }

  function detectOpenHoverContext(doc, win) {
    return detectJsMegaContext(doc)
      || detectHoverNavAContext(doc)
      || detectSearchPopoverContext(doc)
      || detectGenericHoverContext(doc, win);
  }

  function applyFrozenTriggerClasses(triggerEl) {
    if (!triggerEl) return;
    const cls = triggerEl.classList;
    cls.add('rr-force-hover');
    if (cls.contains('rga-nav-item') || cls.contains('rgc-search-wrap')) cls.add('is-open');
    if (cls.contains('rh-li') || cls.contains('rgc-li')) cls.add('is-active');
    if (cls.contains('rh-search')) cls.add('rh-sopen');
  }

  function applyFrozenPanelClasses(doc, panelEl) {
    if (!panelEl) return;
    panelEl.setAttribute('data-rr-frozen-panel', '1');
    const cls = panelEl.classList;
    if (cls.contains('rh-mega') || cls.contains('rgc-mega')) cls.add('is-open');
    if (cls.contains('rh-mega')) doc.getElementById('rh-header')?.classList.add('rh-has-open');
  }

  function applyFrozenClasses(doc, triggerEl, panelEl) {
    applyFrozenTriggerClasses(triggerEl);
    applyFrozenPanelClasses(doc, panelEl);
  }

  function collectFrozenChainSelectors(doc, rawChain) {
    const selectors = [];
    const seen = new Set();
    for (const el of rawChain) {
      if (!el || el.nodeType !== 1 || el === doc.documentElement || el === doc.body || isRrOverlayElement(el)) continue;
      if (el.classList) el.classList.add('rr-force-hover');
      const sel = buildUniqueSelector(el, doc);
      if (sel && !seen.has(sel)) {
        seen.add(sel);
        selectors.push(sel);
      }
    }
    return selectors;
  }

  function applyLegacyAncestorHover(doc, triggerEl) {
    let anc = triggerEl.parentElement;
    for (let steps = 0; anc && anc !== doc.body && anc !== doc.documentElement && steps < 5; steps++) {
      anc.classList.add('rr-force-hover');
      if (anc.tagName === 'NAV' || anc.tagName === 'HEADER') break;
      anc = anc.parentElement;
    }
  }

  /* ------------------------------------------------------------------------
   * Studio Context Helpers (UI, Toast, Clipboard, I18N, Persistence)
   * ------------------------------------------------------------------------ */
  function tr(ctx, key, ...args) {
    const pack = I18N[ctx.state.lang] || I18N.en;
    const val = pack[key] !== undefined ? pack[key] : I18N.en[key];
    return typeof val === 'function' ? val(...args) : val;
  }

  function pickField(ctx, obj, enKey, zhKey) {
    if (!obj) return '';
    return (ctx.state.lang === 'zh' && obj[zhKey]) ? obj[zhKey] : (obj[enKey] || '');
  }

  function showToast(ctx, msg, tone) {
    const toastEl = ctx.ui.toastEl;
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.dataset.tone = tone || 'info';
    toastEl.classList.add('is-show');
    clearTimeout(ctx.toastTimer);
    ctx.toastTimer = setTimeout(() => toastEl.classList.remove('is-show'), 3600);
  }

  function persistLocal(ctx) {
    if (ctx.config?.ui?.disableLocalStorage) return;
    try {
      localStorage.setItem(ctx.projectKey + '_annotations', JSON.stringify(ctx.state.annotations));
      localStorage.setItem(ctx.projectKey + '_overall_note', ctx.state.overallNote || '');
      localStorage.setItem(ctx.projectKey + '_lang', ctx.state.lang);
      if (ctx.state.reviewerName) localStorage.setItem(ctx.projectKey + '_reviewer', ctx.state.reviewerName);
    } catch (_) { /* ignore storage quota in private file:// */ }
  }

  function buildPayloadObject(ctx) {
    return {
      schema: 'ron-review-kit/v1',
      projectTitle: ctx.config.projectTitle,
      savedAt: new Date().toISOString(),
      lang: ctx.state.lang,
      reviewerName: ctx.state.reviewerName || 'Reviewer',
      lastVersion: ctx.state.version,
      lastViewport: ctx.state.viewport,
      overallNote: (ctx.state.overallNote || '').trim(),
      annotationCount: ctx.state.annotations.length,
      annotations: ctx.state.annotations
    };
  }

  function setSyncStatus(ctx, text, tone) {
    const el = ctx.ui.syncStatusEl;
    if (!el) return;
    if (!text) {
      el.classList.remove('is-visible');
      el.textContent = '';
      return;
    }
    el.textContent = String(text);
    el.dataset.tone = tone || 'ok';
    el.classList.add('is-visible');
  }

  function notifyBridgeChange(ctx, reason) {
    const bridge = window.RON_REVIEW_BRIDGE;
    if (!bridge || typeof bridge.onAnnotationsChange !== 'function') return;
    try {
      bridge.onAnnotationsChange(buildPayloadObject(ctx), reason);
    } catch (_) { /* keep studio resilient if bridge fails */ }
  }

  function markDirty(ctx, dirty) {
    ctx.state.isDirty = Boolean(dirty);
    ctx.ui.saveBtn?.classList.toggle('is-dirty', ctx.state.isDirty);
  }

  function copyText(ctx, text, okMsg) {
    const fallback = () => {
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.cssText = 'position:fixed;opacity:0;left:-9999px;';
        document.body.appendChild(ta);
        ta.focus();
        ta.select();
        const ok = document.execCommand('copy');
        ta.remove();
        showToast(ctx, ok ? okMsg : tr(ctx, 'tCopyFailed'), ok ? 'ok' : 'warn');
      } catch (_) {
        showToast(ctx, tr(ctx, 'tCopyFailed'), 'warn');
      }
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => showToast(ctx, okMsg, 'ok')).catch(fallback);
    } else {
      fallback();
    }
  }

  function getVersionObj(ctx, id) {
    const versions = ctx.config.versions || [];
    const found = versions.find(v => v.id === id);
    if (found) return found;
    if (id) return { id, label: id, short: id, desc: '', chips: [] };
    return versions[0] || { id: 'SINGLE', label: 'Page', short: 'Page', desc: '', chips: [] };
  }

  function renderVersionDescription(ctx, ver) {
    const el = ctx.ui.versionDescEl;
    if (!el) return;
    const vLabel = pickField(ctx, ver, 'label', 'labelZh');
    const vBadge = pickField(ctx, ver, 'badge', 'badgeZh');
    const vDesc = pickField(ctx, ver, 'desc', 'descZh');
    const vChips = (ctx.state.lang === 'zh' && ver.chipsZh) ? ver.chipsZh : (ver.chips || []);
    const fullTip = [vLabel, vBadge, vDesc].filter(Boolean).join(' · ');
    el.innerHTML = `
      <div class="rr-desc-main" title="${esc(fullTip)}">
        <strong class="rr-desc-title">${esc(vLabel)}</strong>
        ${vBadge ? `<span class="rr-sub-badge">${esc(vBadge)}</span>` : ''}
        ${vDesc ? `<span class="rr-desc-note">· ${esc(vDesc)}</span>` : ''}
      </div>
      <div class="rr-desc-chips">${vChips.map(c => `<span class="rr-dchip">${esc(c)}</span>`).join('')}</div>
    `;
  }

  function setSidebarCollapsed(ctx, collapsed, savePref) {
    ctx.state.sidebarCollapsed = Boolean(collapsed);
    ctx.ui.sidebarEl?.classList.toggle('is-collapsed', ctx.state.sidebarCollapsed);
    ctx.ui.edgeTabEl?.classList.toggle('is-visible', ctx.state.sidebarCollapsed);
    ctx.ui.stageEl?.classList.toggle('is-sb-collapsed', ctx.state.sidebarCollapsed);
    ctx.ui.toggleSidebarBtn?.classList.toggle('is-active', !ctx.state.sidebarCollapsed);
    if (savePref) {
      try { localStorage.setItem(ctx.projectKey + '_sb_collapsed', ctx.state.sidebarCollapsed ? '1' : '0'); } catch (_) {}
    }
    setTimeout(() => renderMarkers(ctx), 270);
  }

  /* ------------------------------------------------------------------------
   * Collapsible & Auto-Shrinking Top Studio Chrome
   * ------------------------------------------------------------------------ */
  const MODE_ICONS = { browse: '▶', pin: '⌖', box: '▢', arrow: '↗' };

  function isAnyStudioModalOpen(ctx) {
    return Boolean(
      ctx.ui.composerModal?.classList.contains('is-open')
      || ctx.ui.markupModal?.classList.contains('is-open')
      || ctx.ui.helpModal?.classList.contains('is-open')
      || ctx.ui.matrixModal?.classList.contains('is-open')
    );
  }

  function updateAutoHideBtnUI(ctx) {
    const btn = ctx.ui.autoHideBtn;
    if (!btn) return;
    const on = Boolean(ctx.state.chromeAutoHide);
    btn.classList.toggle('is-active', on);
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    btn.title = tr(ctx, on ? 'autoHideTipOn' : 'autoHideTipOff');
  }

  function updateChromeRestorePill(ctx) {
    if (!ctx.ui.chromePillEl) return;
    const ver = getVersionObj(ctx, ctx.state.version);
    const verShort = pickField(ctx, ver, 'short', 'shortZh') || ver.id || '';
    if (ctx.ui.pillVerEl) ctx.ui.pillVerEl.textContent = verShort;
    if (ctx.ui.pillToolEl) ctx.ui.pillToolEl.textContent = MODE_ICONS[ctx.state.mode] || '▶';
    if (ctx.ui.pillCountEl) {
      const openCnt = ctx.state.annotations.filter(a => a.status !== 'resolved').length;
      ctx.ui.pillCountEl.textContent = String(openCnt);
    }
  }

  function setChromeCollapsed(ctx, collapsed, reason) {
    const next = Boolean(collapsed);
    if (next === ctx.state.chromeCollapsed) {
      if (next && reason === 'manual') ctx.state.chromeCollapsedByAuto = false;
      return;
    }
    ctx.state.chromeCollapsed = next;
    ctx.state.chromeCollapsedByAuto = next && reason === 'auto';
    ctx.chromeTransitionUntil = Date.now() + 360;
    ctx.ui.chromeWrapEl?.classList.toggle('is-collapsed', next);
    ctx.ui.chromePillEl?.classList.toggle('is-visible', next);
    ctx.ui.topRevealStripEl?.classList.toggle('is-active', next);
    updateChromeRestorePill(ctx);
    if (!next) {
      for (const pane of [ctx.panes?.primary, ctx.panes?.mobile]) {
        if (pane) pane.downScrollAccum = 0;
      }
      requestAnimationFrame(() => updateVersionTabsOverflow(ctx));
      setTimeout(() => updateVersionTabsOverflow(ctx), 280);
    }
    setTimeout(() => renderMarkers(ctx), 260);
  }

  function setChromeAutoHide(ctx, enabled, announce) {
    ctx.state.chromeAutoHide = Boolean(enabled);
    if (!ctx.config?.ui?.disableLocalStorage) {
      try { localStorage.setItem(ctx.projectKey + '_chrome_autohide', ctx.state.chromeAutoHide ? '1' : '0'); } catch (_) {}
    }
    updateAutoHideBtnUI(ctx);
    if (!ctx.state.chromeAutoHide && ctx.state.chromeCollapsed && ctx.state.chromeCollapsedByAuto) {
      setChromeCollapsed(ctx, false, 'manual');
    }
    if (announce) showToast(ctx, tr(ctx, ctx.state.chromeAutoHide ? 'tAutoHideOn' : 'tAutoHideOff'), 'info');
  }

  function canAutoHideChromeNow(ctx, y) {
    return ctx.state.chromeAutoHide
      && !ctx.state.chromeCollapsed
      && ctx.state.mode === 'browse'
      && !ctx.state.frozen
      && !isAnyStudioModalOpen(ctx)
      && y > 140;
  }

  function handlePaneAutoHideScroll(ctx, pane) {
    if (!pane?.win || Date.now() < (ctx.chromeTransitionUntil || 0)) return;
    const y = Math.max(0, pane.win.scrollY || 0);
    const delta = y - (typeof pane.lastScrollY === 'number' ? pane.lastScrollY : y);
    pane.lastScrollY = y;

    if (y < 48) {
      pane.downScrollAccum = 0;
      if (ctx.state.chromeCollapsed && ctx.state.chromeCollapsedByAuto) setChromeCollapsed(ctx, false, 'auto');
      return;
    }
    if (!canAutoHideChromeNow(ctx, y)) {
      pane.downScrollAccum = 0;
      return;
    }
    if (delta > 0) {
      pane.downScrollAccum = (pane.downScrollAccum || 0) + delta;
      if (pane.downScrollAccum > 40) {
        pane.downScrollAccum = 0;
        setChromeCollapsed(ctx, true, 'auto');
      }
    } else if (delta < -10) {
      pane.downScrollAccum = 0;
    }
  }

  /* ------------------------------------------------------------------------
   * Multi-Viewport Pane Abstraction (Primary Desktop + Optional 390px Mobile)
   * ------------------------------------------------------------------------ */
  function createPaneState(id, kind, frameName, frame, wrap) {
    return {
      id,
      kind,
      frameName,
      frame: frame || null,
      wrap: wrap || null,
      doc: null,
      win: null,
      overlayLayer: null,
      hoverBox: null,
      hoverTag: null,
      dragRect: null,
      dragSvg: null,
      rulerLayer: null,
      dragState: null,
      lastMouseTarget: null,
      loadSeq: 0,
      activeLoadHandler: null,
      expectSrcdoc: false,
      loadedVersion: null,
      nestRecoverTimes: [],
      recoveringSeq: 0,
      recoverStartedAt: 0,
      pendingRecoverHash: '',
      lastScrollY: 0,
      downScrollAccum: 0
    };
  }

  function getPane(ctx, paneId) {
    if (paneId === 'mobile' && ctx.panes?.mobile?.frame) return ctx.panes.mobile;
    return ctx.panes.primary;
  }

  function getActivePane(ctx) {
    if (ctx.state.viewport !== 'split') return ctx.panes.primary;
    return getPane(ctx, ctx.state.activePaneId);
  }

  function getLivePanes(ctx) {
    if (ctx.state.viewport === 'split' && ctx.panes?.mobile?.frame) {
      return [ctx.panes.primary, ctx.panes.mobile];
    }
    return [ctx.panes.primary];
  }

  function syncLegacyPaneMirror(ctx, pane) {
    if (!pane) return;
    ctx.state.iframeDoc = pane.doc;
    ctx.state.iframeWin = pane.win;
    ctx.state.overlayLayer = pane.overlayLayer;
    ctx.state.hoverBox = pane.hoverBox;
    ctx.state.hoverTag = pane.hoverTag;
    ctx.state.dragRect = pane.dragRect;
  }

  function setActivePane(ctx, pane) {
    if (!pane) return;
    if (ctx.state.activePaneId && ctx.state.activePaneId !== pane.id) {
      const prevPane = getPane(ctx, ctx.state.activePaneId);
      if (prevPane?.hoverBox) prevPane.hoverBox.style.display = 'none';
      if (prevPane?.hoverTag) prevPane.hoverTag.style.display = 'none';
      hidePaneRuler(prevPane);
    }
    ctx.state.activePaneId = pane.id;
    syncLegacyPaneMirror(ctx, pane);
  }

  function isMobileViewportAnnotation(ann) {
    const vp = String(ann?.viewport || '').trim().toLowerCase();
    if (vp === '390px' || vp === 'mobile') return true;
    return typeof ann?.viewportWidth === 'number' && ann.viewportWidth <= 480;
  }

  function annotationVisibleOnPane(ctx, pane, ann) {
    if (ann.version !== ctx.state.version) return false;
    if (ctx.state.viewport !== 'split') return true;
    const isMob = isMobileViewportAnnotation(ann);
    return pane.kind === 'mobile' ? isMob : !isMob;
  }

  function resolveTargetPaneForAnnotation(ctx, ann) {
    if (ctx.state.viewport === 'split' && isMobileViewportAnnotation(ann) && ctx.panes?.mobile?.frame) {
      return ctx.panes.mobile;
    }
    return ctx.panes.primary;
  }

  function updatePrimaryPaneDimLabel(ctx) {
    const el = ctx.ui.paneDimPrimary;
    if (!el) return;
    const w = ctx.panes?.primary?.win?.innerWidth || ctx.ui.frameWrap?.clientWidth || 0;
    el.textContent = w > 0 ? `${Math.round(w)}px` : 'Desktop';
  }

  function syncScrollBetweenPanes(ctx, sourcePane) {
    if (ctx.state.viewport !== 'split' || !ctx.state.syncScroll) return;
    const otherPane = sourcePane.id === 'mobile' ? ctx.panes.primary : ctx.panes.mobile;
    if (!sourcePane.win || !sourcePane.doc || !otherPane?.win || !otherPane?.doc) return;
    const lock = ctx.scrollSyncLock;
    if (lock.sourceId && lock.sourceId !== sourcePane.id) return;

    const srcEl = sourcePane.doc.scrollingElement || sourcePane.doc.documentElement;
    const dstEl = otherPane.doc.scrollingElement || otherPane.doc.documentElement;
    const srcMax = Math.max(1, srcEl.scrollHeight - sourcePane.win.innerHeight);
    const dstMax = Math.max(0, dstEl.scrollHeight - otherPane.win.innerHeight);
    const ratio = Math.max(0, Math.min(1, sourcePane.win.scrollY / srcMax));

    lock.sourceId = sourcePane.id;
    clearTimeout(lock.timer);
    otherPane.win.scrollTo({ top: Math.round(ratio * dstMax), behavior: 'auto' });
    lock.timer = setTimeout(() => { lock.sourceId = null; }, 90);
  }

  function setViewport(ctx, vp) {
    const prevVp = ctx.state.viewport;
    ctx.state.viewport = vp || '100%';
    const isSplit = ctx.state.viewport === 'split';
    document.querySelectorAll('[data-rr-vp]').forEach(b => {
      b.classList.toggle('is-active', b.dataset.rrVp === ctx.state.viewport);
    });
    ctx.ui.stagePanes?.classList.toggle('is-split', isSplit);
    ctx.ui.syncScrollWrap?.classList.toggle('is-show', isSplit);

    if (ctx.ui.frameWrap) {
      if (isSplit) {
        ctx.ui.frameWrap.style.removeProperty('width');
        ctx.ui.frameWrap.classList.remove('is-sized');
      } else {
        ctx.ui.frameWrap.style.width = ctx.state.viewport;
        ctx.ui.frameWrap.classList.toggle('is-sized', ctx.state.viewport !== '100%');
      }
    }
    if (!isSplit) setActivePane(ctx, ctx.panes.primary);

    const primaryDoc = ensurePaneWired(ctx, ctx.panes.primary);
    // Auto-dismiss any open mobile drawer when switching from Mobile (390px) back to a desktop viewport
    if (prevVp === '390px' && ctx.state.viewport !== '390px' && !ctx.state.frozen && primaryDoc) {
      try {
        const escEv = new (primaryDoc.defaultView || window).KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
        escEv.__rrSyntheticVpReset = true;
        primaryDoc.dispatchEvent(escEv);
      } catch (_) {}
    }

    if (isSplit && ctx.panes.mobile.frame && ctx.panes.mobile.loadedVersion !== ctx.state.version) {
      loadPaneVersion(ctx, ctx.panes.mobile, ctx.state.version);
    }
    setTimeout(() => {
      updatePrimaryPaneDimLabel(ctx);
      renderMarkers(ctx);
    }, 300);
  }

  function setMode(ctx, newMode) {
    ctx.state.mode = newMode;
    document.querySelectorAll('[data-rr-mode]').forEach(btn => {
      btn.classList.toggle('is-active', btn.dataset.rrMode === newMode);
    });
    if (newMode !== 'browse' && ctx.state.chromeCollapsed) {
      setChromeCollapsed(ctx, false, 'tool');
    }
    updateChromeRestorePill(ctx);
    for (const pane of getLivePanes(ctx)) {
      const doc = ensurePaneWired(ctx, pane) || pane.doc;
      if (doc && doc.body) {
        doc.body.classList.toggle('rr-mode-pin', newMode === 'pin');
        doc.body.classList.toggle('rr-mode-box', newMode === 'box');
        doc.body.classList.toggle('rr-mode-arrow', newMode === 'arrow');
      }
      if (pane.hoverBox) pane.hoverBox.style.display = 'none';
      if (pane.hoverTag) pane.hoverTag.style.display = 'none';
    }
    if (newMode !== 'browse' && newMode !== 'pin') hideAllRulers(ctx);
  }

  function updateFreezeBtnUI(ctx) {
    const btn = document.getElementById('rrBtnFreeze');
    if (!btn) return;
    btn.classList.toggle('is-frozen', Boolean(ctx.state.frozen));
    const lbl = ctx.state.frozen ? tr(ctx, 'unfreezeBtn') : tr(ctx, 'freezeBtn');
    btn.innerHTML = `<span>&#10052; ${esc(lbl)}</span><kbd>F</kbd>`;
  }

  function cancelDelayedFreeze(ctx, announce) {
    if (!ctx.state.countdownTimer) return false;
    clearInterval(ctx.state.countdownTimer);
    ctx.state.countdownTimer = null;
    ctx.ui.countdownOverlay?.classList.remove('is-show');
    if (announce) showToast(ctx, tr(ctx, 'tCountdownCancelled'), 'info');
    return true;
  }

  function clearFrozenDomClasses(doc) {
    if (!doc) return;
    doc.querySelectorAll('.rr-force-hover').forEach(el => el.classList.remove('rr-force-hover'));
    doc.querySelectorAll('[data-rr-frozen-panel="1"]').forEach(el => el.removeAttribute('data-rr-frozen-panel'));
    doc.querySelectorAll('.rga-nav-item.is-open, .rh-mega.is-open, .rgc-mega.is-open, .rgc-search-wrap.is-open')
      .forEach(el => el.classList.remove('is-open'));
    doc.querySelectorAll('.rh-li.is-active, .rgc-li.is-active').forEach(el => el.classList.remove('is-active'));
    doc.querySelectorAll('.rh-search.rh-sopen').forEach(el => el.classList.remove('rh-sopen'));
    doc.getElementById('rh-header')?.classList.remove('rh-has-open');
  }

  function freezePaneAnimations(doc) {
    if (!doc?.documentElement) return 0;
    doc.documentElement.classList.add('rr-freeze-anim');
    let pausedCount = 0;
    doc.querySelectorAll('video').forEach(v => {
      if (!v.paused && !v.ended) {
        try {
          v.pause();
          v.setAttribute('data-rr-paused-video', '1');
          pausedCount++;
        } catch (_) {}
      }
    });
    return pausedCount;
  }

  function unfreezePaneAnimations(doc) {
    if (!doc?.documentElement) return;
    doc.documentElement.classList.remove('rr-freeze-anim');
    doc.querySelectorAll('video[data-rr-paused-video="1"]').forEach(v => {
      v.removeAttribute('data-rr-paused-video');
      try { v.play()?.catch?.(() => {}); } catch (_) {}
    });
  }

  function isRunningPageAnimation(anim) {
    if (!anim || anim.playState !== 'running') return false;
    const target = anim.effect?.target;
    if (!target || target.nodeType !== 1) return true;
    return !isRrOverlayElement(target);
  }

  function hasRunningAnimationsOrVideo(doc, win) {
    if (!doc || !win) return false;
    if (Array.from(doc.querySelectorAll('video')).some(v => !v.paused && !v.ended)) return true;
    if (typeof doc.getAnimations === 'function') {
      try {
        if (doc.getAnimations().some(isRunningPageAnimation)) return true;
      } catch (_) {}
    }
    for (const el of Array.from(doc.querySelectorAll('*')).slice(0, 400)) {
      if (isRrOverlayElement(el)) continue;
      const st = win.getComputedStyle(el);
      if (st.animationName && st.animationName !== 'none' && st.animationPlayState === 'running') return true;
    }
    return false;
  }

  function applyFrozenSessionUi(ctx, frozenObj, autoSwitchToPin, toastMsg) {
    ctx.state.frozen = frozenObj;
    if (ctx.ui.frozenLabelEl) ctx.ui.frozenLabelEl.textContent = frozenObj.label;
    ctx.ui.frozenBannerEl?.classList.add('is-show');
    updateFreezeBtnUI(ctx);
    if (autoSwitchToPin && ctx.state.mode === 'browse') setMode(ctx, 'pin');
    renderMarkers(ctx);
    showToast(ctx, toastMsg, 'ok');
  }

  function unfreezeHover(ctx, silent) {
    for (const pane of [ctx.panes.primary, ctx.panes.mobile]) {
      clearFrozenDomClasses(pane?.doc);
      unfreezePaneAnimations(pane?.doc);
    }
    ctx.state.frozen = null;
    ctx.ui.frozenBannerEl?.classList.remove('is-show');
    updateFreezeBtnUI(ctx);
    renderMarkers(ctx);
    if (!silent) showToast(ctx, tr(ctx, 'tUnfrozen'), 'info');
  }

  function startDelayedFreeze(ctx, seconds) {
    if (ctx.state.countdownTimer) {
      cancelDelayedFreeze(ctx, true);
      return;
    }
    if (ctx.state.frozen) unfreezeHover(ctx, true);
    setMode(ctx, 'browse');
    let remain = seconds || 3;
    const pill = ctx.ui.countdownOverlay;
    if (pill) {
      pill.textContent = tr(ctx, 'tCountdown', remain);
      pill.classList.add('is-show');
    }
    ctx.state.countdownTimer = setInterval(() => {
      remain--;
      if (remain > 0) {
        if (pill) pill.textContent = tr(ctx, 'tCountdown', remain);
        return;
      }
      cancelDelayedFreeze(ctx, false);
      freezeCurrentHover(ctx, true, false);
    }, 1000);
  }

  function freezeCurrentHover(ctx, autoSwitchToPin, fromButtonClick) {
    if (ctx.state.chromeCollapsed) setChromeCollapsed(ctx, false, 'tool');
    const pane = getActivePane(ctx);
    ensurePaneWired(ctx, pane);
    const { doc, win } = pane;
    if (!doc || !win) return false;
    if (ctx.state.frozen) {
      unfreezeHover(ctx, false);
      return false;
    }
    const found = detectOpenHoverContext(doc, win);
    if (!found) {
      if (fromButtonClick) {
        startDelayedFreeze(ctx, 3);
        showToast(ctx, tr(ctx, 'tFreezeStartedTimer'), 'info');
        return false;
      }
      if (hasRunningAnimationsOrVideo(doc, win)) {
        freezePaneAnimations(doc);
        const animFrozen = {
          paneId: pane.id,
          label: tr(ctx, 'frozenAnimLabel'),
          panelSelector: '',
          triggerSelector: '',
          chainSelectors: [],
          activeTabs: [],
          animationsFrozen: true,
          animOnly: true
        };
        applyFrozenSessionUi(ctx, animFrozen, autoSwitchToPin, tr(ctx, 'tFrozenAnimOk'));
        return true;
      }
      showToast(ctx, tr(ctx, 'tFreezePrompt'), 'warn');
      return false;
    }

    const rawChain = found.hoveredChain || Array.from(doc.querySelectorAll(':hover'));
    const chainSelectors = collectFrozenChainSelectors(doc, rawChain);
    applyFrozenClasses(doc, found.triggerEl, found.panelEl);
    freezePaneAnimations(doc);
    const frozenObj = {
      paneId: pane.id,
      label: found.label,
      panelSelector: found.panelSelector,
      triggerSelector: found.triggerSelector,
      chainSelectors,
      activeTabs: found.activeTabs || [],
      animationsFrozen: true
    };
    applyFrozenSessionUi(ctx, frozenObj, autoSwitchToPin, tr(ctx, 'tFrozenOk', found.label));
    return true;
  }

  function restoreHoverStateFromAnnotation(ctx, hoverState, pane) {
    const targetPane = pane || getActivePane(ctx);
    const doc = targetPane?.doc;
    if (!doc) return;
    unfreezeHover(ctx, true);
    if (!hoverState || !hoverState.frozen) return;

    const chain = Array.isArray(hoverState.chainSelectors) ? hoverState.chainSelectors : [];
    chain.forEach(sel => safeQuerySelector(doc, sel)?.classList?.add('rr-force-hover'));

    const triggerEl = safeQuerySelector(doc, hoverState.triggerSelector);
    const panelEl = safeQuerySelector(doc, hoverState.panelSelector);
    applyFrozenClasses(doc, triggerEl, panelEl);
    if (triggerEl && !chain.length) applyLegacyAncestorHover(doc, triggerEl);
    freezePaneAnimations(doc);

    (hoverState.activeTabs || []).forEach(tabSel => {
      safeQuerySelector(doc, tabSel)?.dispatchEvent(new MouseEvent('mouseenter', { bubbles: true }));
    });

    ctx.state.frozen = { ...hoverState, paneId: targetPane.id, animationsFrozen: true };
    if (ctx.ui.frozenLabelEl) ctx.ui.frozenLabelEl.textContent = hoverState.label || 'Frozen Hover State';
    ctx.ui.frozenBannerEl?.classList.add('is-show');
    updateFreezeBtnUI(ctx);
  }

  /* ------------------------------------------------------------------------
   * Pane Event Wiring & Overlay Helpers
   * ------------------------------------------------------------------------ */
  function cancelPaneDrag(pane) {
    if (!pane) return;
    pane.dragState = null;
    if (pane.dragRect) pane.dragRect.style.display = 'none';
    if (pane.dragSvg) {
      pane.dragSvg.style.display = 'none';
      pane.dragSvg.innerHTML = '';
    }
  }

  function cancelAllDrags(ctx) {
    cancelPaneDrag(ctx.panes?.primary);
    cancelPaneDrag(ctx.panes?.mobile);
  }

  function elementFromPointIgnoringOverlay(pane, x, y) {
    const ov = pane.overlayLayer;
    const prevVis = ov ? ov.style.visibility : '';
    if (ov) ov.style.visibility = 'hidden';
    let hit = null;
    try { hit = pane.doc.elementFromPoint(x, y); } finally { if (ov) ov.style.visibility = prevVis; }
    return (hit && !isRrOverlayElement(hit)) ? hit : null;
  }

  function ensureOverlayChild(doc, id, cls) {
    let el = doc.getElementById(id);
    if (!el) {
      el = doc.createElement('div');
      el.id = id;
      el.className = cls;
      doc.body.appendChild(el);
    }
    return el;
  }

  function updatePinInspector(ctx, pane, target) {
    const { hoverBox, hoverTag, win } = pane;
    if (!target || ctx.state.mode !== 'pin') {
      if (hoverBox) hoverBox.style.display = 'none';
      if (hoverTag) hoverTag.style.display = 'none';
      return;
    }
    const r = target.getBoundingClientRect();
    hoverBox.style.cssText = `display:block;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;`;
    const cls = cleanClasses(target).slice(0, 2);
    hoverTag.textContent = `<${target.tagName.toLowerCase()}${cls.length ? '.' + cls.join('.') : ''}> · ${detectSectionLandmark(target).split(' › ')[0]}`;
    hoverTag.style.display = 'block';
    const tagW = hoverTag.offsetWidth || 220;
    const tagH = hoverTag.offsetHeight || 24;
    const clampedLeft = Math.max(8, Math.min(win.innerWidth - tagW - 8, r.left));
    const prefTop = r.top > tagH + 10 ? r.top - tagH - 6 : r.bottom + 6;
    hoverTag.style.left = clampedLeft + 'px';
    hoverTag.style.top = Math.max(8, Math.min(win.innerHeight - tagH - 8, prefTop)) + 'px';
  }

  function ensureDragSvg(doc) {
    let svg = doc.getElementById('rr-drag-svg');
    if (!svg) {
      svg = doc.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.id = 'rr-drag-svg';
      doc.body.appendChild(svg);
    }
    return svg;
  }

  function renderDragArrowPreview(pane, x1, y1, x2, y2) {
    const svg = pane.dragSvg || (pane.doc ? ensureDragSvg(pane.doc) : null);
    if (!svg) return;
    pane.dragSvg = svg;
    svg.style.display = 'block';
    svg.innerHTML = `<defs><marker id="rr-drag-ah" viewBox="0 0 12 12" refX="10" refY="6" markerWidth="9" markerHeight="9" orient="auto-start-reverse"><path d="M 1 1 L 11 6 L 1 11 z" fill="#e11d48"/></marker></defs>`
      + `<circle cx="${x1}" cy="${y1}" r="4.5" fill="#e11d48" stroke="#fff" stroke-width="1.5"/>`
      + `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#ffffff" stroke-width="5" stroke-linecap="round" opacity="0.7"/>`
      + `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#e11d48" stroke-width="2.5" stroke-dasharray="6 4" stroke-linecap="round" marker-end="url(#rr-drag-ah)"/>`;
  }

  /* ------------------------------------------------------------------------
   * Alt-Key Lightweight Element Dimension & Spacing Ruler
   * ------------------------------------------------------------------------ */
  function hidePaneRuler(pane) {
    if (!pane?.rulerLayer) return;
    pane.rulerLayer.style.display = 'none';
    pane.rulerLayer.innerHTML = '';
  }

  function hideAllRulers(ctx) {
    hidePaneRuler(ctx.panes?.primary);
    hidePaneRuler(ctx.panes?.mobile);
  }

  function setAltPressed(ctx, pressed) {
    const next = Boolean(pressed);
    if (ctx.state.altPressed === next) return;
    ctx.state.altPressed = next;
    if (!next) {
      hideAllRulers(ctx);
      return;
    }
    if (ctx.state.mode !== 'browse' && ctx.state.mode !== 'pin') return;
    const pane = getActivePane(ctx);
    if (pane?.lastMouseTarget) renderPaneRuler(ctx, pane, pane.lastMouseTarget);
  }

  function refineBoundsWithSibling(bounds, r, sr) {
    const overlapX = sr.right > r.left + 2 && sr.left < r.right - 2;
    const overlapY = sr.bottom > r.top + 2 && sr.top < r.bottom - 2;
    if (overlapX && sr.bottom <= r.top + 0.5 && sr.bottom > bounds.top) bounds.top = sr.bottom;
    if (overlapX && sr.top >= r.bottom - 0.5 && sr.top < bounds.bottom) bounds.bottom = sr.top;
    if (overlapY && sr.right <= r.left + 0.5 && sr.right > bounds.left) bounds.left = sr.right;
    if (overlapY && sr.left >= r.right - 0.5 && sr.left < bounds.right) bounds.right = sr.left;
  }

  function resolveRulerRefBounds(target, r, win) {
    const parent = target.parentElement;
    const useParent = parent && parent !== target.ownerDocument?.documentElement;
    const ref = useParent
      ? parent.getBoundingClientRect()
      : { left: 0, top: 0, right: win.innerWidth, bottom: win.innerHeight };
    const bounds = {
      left: Math.min(ref.left, r.left),
      top: Math.min(ref.top, r.top),
      right: Math.max(ref.right, r.right),
      bottom: Math.max(ref.bottom, r.bottom)
    };
    if (!useParent) return bounds;
    for (const sib of Array.from(parent.children)) {
      if (sib === target || isRrOverlayElement(sib) || !isElementVisible(sib, win)) continue;
      refineBoundsWithSibling(bounds, r, sib.getBoundingClientRect());
    }
    return bounds;
  }

  function buildVerticalRulerHtml(arrow, topY, height, midX, dist) {
    if (dist < 1) return '';
    return `<div class="rr-ruler-line is-v" style="left:${midX.toFixed(1)}px;top:${topY.toFixed(1)}px;height:${height.toFixed(1)}px;"></div>`
      + `<div class="rr-ruler-pill" style="left:${midX.toFixed(1)}px;top:${(topY + height / 2).toFixed(1)}px;">${arrow} ${dist}px</div>`;
  }

  function buildHorizontalRulerHtml(arrow, leftX, width, midY, dist) {
    if (dist < 1) return '';
    return `<div class="rr-ruler-line is-h" style="left:${leftX.toFixed(1)}px;top:${midY.toFixed(1)}px;width:${width.toFixed(1)}px;"></div>`
      + `<div class="rr-ruler-pill" style="left:${(leftX + width / 2).toFixed(1)}px;top:${midY.toFixed(1)}px;">${arrow} ${dist}px</div>`;
  }

  function renderPaneRuler(ctx, pane, target) {
    const modeOk = ctx.state.mode === 'browse' || ctx.state.mode === 'pin';
    if (!pane?.rulerLayer || !pane.win || !ctx.state.altPressed || !modeOk || !target?.isConnected || isRrOverlayElement(target)) {
      hidePaneRuler(pane);
      return;
    }
    const r = target.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) { hidePaneRuler(pane); return; }
    const win = pane.win;
    const b = resolveRulerRefBounds(target, r, win);
    const dTop = Math.round(r.top - b.top);
    const dBottom = Math.round(b.bottom - r.bottom);
    const dLeft = Math.round(r.left - b.left);
    const dRight = Math.round(b.right - r.right);
    const midX = r.left + r.width / 2;
    const midY = r.top + r.height / 2;
    const topClearance = dTop > 0 && dTop < 38 ? b.top - 24 : r.top - 24;
    const lblTop = topClearance >= 6 ? topClearance : Math.min(win.innerHeight - 24, r.bottom + (dBottom > 0 && dBottom < 38 ? dBottom + 6 : 6));
    const lblLeft = Math.max(6, Math.min(win.innerWidth - 110, r.left));

    pane.rulerLayer.innerHTML = `<div class="rr-ruler-box" style="left:${r.left.toFixed(1)}px;top:${r.top.toFixed(1)}px;width:${r.width.toFixed(1)}px;height:${r.height.toFixed(1)}px;"></div>`
      + `<div class="rr-ruler-size" style="left:${lblLeft.toFixed(1)}px;top:${lblTop.toFixed(1)}px;">${Math.round(r.width)} × ${Math.round(r.height)} px</div>`
      + buildVerticalRulerHtml('↑', b.top, r.top - b.top, midX, dTop)
      + buildVerticalRulerHtml('↓', r.bottom, b.bottom - r.bottom, midX, dBottom)
      + buildHorizontalRulerHtml('←', b.left, r.left - b.left, midY, dLeft)
      + buildHorizontalRulerHtml('→', r.right, b.right - r.right, midY, dRight);
    pane.rulerLayer.style.display = 'block';
  }

  function handlePaneMouseMove(ctx, pane, e) {
    setActivePane(ctx, pane);
    if (ctx.state.altPressed !== Boolean(e.altKey)) setAltPressed(ctx, Boolean(e.altKey));
    if (pane.dragState) {
      const ds = pane.dragState;
      if (ds.mode === 'arrow') {
        renderDragArrowPreview(pane, ds.startX, ds.startY, e.clientX, e.clientY);
        return;
      }
      const x = Math.min(ds.startX, e.clientX);
      const y = Math.min(ds.startY, e.clientY);
      const w = Math.abs(e.clientX - ds.startX);
      const h = Math.abs(e.clientY - ds.startY);
      pane.dragRect.style.cssText = `display:block;left:${x}px;top:${y}px;width:${w}px;height:${h}px;`;
      return;
    }
    if (ctx.state.mode === 'browse') {
      if (e.target && e.target.nodeType === 1 && !isRrOverlayElement(e.target)) pane.lastMouseTarget = e.target;
      if (ctx.state.altPressed) renderPaneRuler(ctx, pane, pane.lastMouseTarget);
      return;
    }
    const target = elementFromPointIgnoringOverlay(pane, e.clientX, e.clientY);
    if (target) pane.lastMouseTarget = target;
    updatePinInspector(ctx, pane, target);
    if (ctx.state.altPressed) renderPaneRuler(ctx, pane, target);
  }

  function scrollIframeToHash(doc, rawHref) {
    if (!doc) return false;
    const clean = String(rawHref || '').trim();
    const id = clean.startsWith('#') ? clean.slice(1) : clean;
    let el = null;
    if (id) {
      let decoded = id;
      try { decoded = decodeURIComponent(id); } catch (_) {}
      el = doc.getElementById(decoded) || doc.getElementById(id);
      if (!el) el = safeQuerySelector(doc, `[name="${CSS.escape(decoded)}"]`);
    }
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return true;
    }
    if (!id || id.toLowerCase() === 'top') {
      (doc.scrollingElement || doc.documentElement).scrollTo({ top: 0, behavior: 'smooth' });
      return true;
    }
    return false;
  }

  function handleBrowseLinkClick(ctx, doc, e) {
    if (e.__rrNavHandled) return;
    const targetEl = e.target && (e.target.nodeType === 1 ? e.target : e.target.parentElement);
    const link = targetEl?.closest?.('a[href], area[href]');
    if (!link) return;
    const href = (link.getAttribute('href') || '').trim();
    // Prevent srcdoc "#anchor" or empty links from loading the studio URL inside itself!
    if (href === '' || href.startsWith('#')) {
      e.preventDefault();
      e.__rrNavHandled = true;
      scrollIframeToHash(doc, href);
      return;
    }
    if (/^(?:mailto:|tel:)/i.test(href)) return;
    if (/^https?:\/\//i.test(href) && (e.ctrlKey || e.metaKey || e.shiftKey)) return;
    e.preventDefault();
    e.__rrNavHandled = true;
    showToast(ctx, tr(ctx, 'tLinkGuard', href), 'info');
  }

  function handlePaneClick(ctx, pane, e) {
    setActivePane(ctx, pane);
    const { doc, win } = pane;
    if (e.target?.closest?.('.rr-marker-pin, .rr-marker-box-badge, .rr-marker-arrow-badge')) return;
    if (ctx.state.mode === 'browse') {
      if (!e.target?.closest?.('.rr-marker-box')) handleBrowseLinkClick(ctx, doc, e);
      return;
    }
    e.preventDefault();
    e.stopPropagation();
    e.stopImmediatePropagation();
    if (ctx.state.mode !== 'pin') return;

    const target = elementFromPointIgnoringOverlay(pane, e.clientX, e.clientY);
    if (!target) return;
    const rect = target.getBoundingClientRect();
    openComposer(ctx, {
      type: 'pin',
      paneId: pane.id,
      meta: extractDomMeta(target, doc, win),
      similarCandidates: findSimilarElements(target, doc, win),
      anchor: {
        relX: rect.width > 0 ? (e.clientX - rect.left) / rect.width : 0.5,
        relY: rect.height > 0 ? (e.clientY - rect.top) / rect.height : 0.5,
        pageX: e.clientX + win.scrollX,
        pageY: e.clientY + win.scrollY
      }
    });
  }

  const BOX_CONTENT_SELECTOR = 'h1,h2,h3,h4,h5,h6,p,li,blockquote,table,tr,img,figure,figcaption,a,button,input,textarea,pre';

  function rectIntersectionRatio(r, x, y, w, h) {
    const iw = Math.min(r.right, x + w) - Math.max(r.left, x);
    const ih = Math.min(r.bottom, y + h) - Math.max(r.top, y);
    if (iw <= 4 || ih <= 4) return 0;
    const inter = iw * ih;
    const elemArea = Math.max(1, r.width * r.height);
    const boxArea = Math.max(1, w * h);
    return Math.max(inter / elemArea, inter / boxArea);
  }

  function findIntersectingElements(doc, win, x, y, w, h) {
    const raw = Array.from(doc.querySelectorAll(BOX_CONTENT_SELECTOR)).filter(el => {
      if (isRrOverlayElement(el) || !isElementVisible(el, win)) return false;
      const r = el.getBoundingClientRect();
      if (r.width > w * 2.2 && r.height > h * 2.2) return false;
      return rectIntersectionRatio(r, x, y, w, h) >= 0.15;
    });
    const matchedSet = new Set(raw);
    const leafish = raw.filter(el => {
      if (el.tagName === 'A' || el.tagName === 'BUTTON' || el.tagName === 'IMG') return true;
      for (const other of matchedSet) {
        if (other !== el && el.contains(other)) return false;
      }
      return true;
    });
    leafish.sort((a, b) => {
      const ra = a.getBoundingClientRect();
      const rb = b.getBoundingClientRect();
      return Math.abs(ra.top - rb.top) > 6 ? ra.top - rb.top : ra.left - rb.left;
    });
    return leafish.slice(0, 15);
  }

  function collectOverlappedElements(pane, x, y, w, h) {
    const { doc, win } = pane;
    const hits = findIntersectingElements(doc, win, x, y, w, h);
    if (hits.length) {
      return hits.map(el => ({
        tag: el.tagName.toLowerCase(),
        classes: cleanClasses(el).slice(0, 2),
        selector: buildUniqueSelector(el, doc),
        text: extractElementText(el).slice(0, 100),
        visualStyle: extractVisualStyle(el, win)
      }));
    }
    const center = elementFromPointIgnoringOverlay(pane, x + w / 2, y + h / 2);
    if (!center || center === doc.body || center === doc.documentElement) return [];
    return [{
      tag: center.tagName.toLowerCase(),
      classes: cleanClasses(center).slice(0, 2),
      selector: buildUniqueSelector(center, doc),
      text: extractElementText(center).slice(0, 100),
      visualStyle: extractVisualStyle(center, win)
    }];
  }

  function pickBoxPrimaryElement(pane, x, y, w, h, overlapped) {
    const center = elementFromPointIgnoringOverlay(pane, x + w / 2, y + h / 2);
    if (overlapped.length) {
      const firstEl = safeQuerySelector(pane.doc, overlapped[0].selector);
      if (firstEl && (!center || center.tagName === 'DIV' || center.tagName === 'SECTION')) return firstEl;
    }
    return center || pane.doc.body;
  }

  function buildElementPointAnchor(el, win, clientX, clientY) {
    const r = el.getBoundingClientRect();
    return {
      relX: r.width > 0 ? (clientX - r.left) / r.width : 0.5,
      relY: r.height > 0 ? (clientY - r.top) / r.height : 0.5,
      pageX: clientX + win.scrollX,
      pageY: clientY + win.scrollY
    };
  }

  function finishArrowDrag(ctx, pane, ds, e) {
    const { doc, win } = pane;
    const dist = Math.hypot(e.clientX - ds.startX, e.clientY - ds.startY);
    if (dist < 16) {
      showToast(ctx, tr(ctx, 'tArrowSmall'), 'warn');
      return;
    }
    const startEl = ds.startEl || elementFromPointIgnoringOverlay(pane, ds.startX, ds.startY) || doc.body;
    const endEl = elementFromPointIgnoringOverlay(pane, e.clientX, e.clientY) || doc.body;
    const startAnchor = buildElementPointAnchor(startEl, win, ds.startX, ds.startY);
    const endAnchor = buildElementPointAnchor(endEl, win, e.clientX, e.clientY);
    openComposer(ctx, {
      type: 'arrow',
      paneId: pane.id,
      meta: extractDomMeta(startEl, doc, win),
      targetMeta: extractDomMeta(endEl, doc, win),
      anchor: startAnchor,
      startAnchor,
      endAnchor
    });
  }

  function handlePaneMouseUp(ctx, pane, e) {
    const ds = pane.dragState;
    if (!ds) return;
    cancelPaneDrag(pane);
    if (ds.mode === 'arrow') {
      finishArrowDrag(ctx, pane, ds, e);
      return;
    }
    const { doc, win } = pane;
    const x = Math.min(ds.startX, e.clientX);
    const y = Math.min(ds.startY, e.clientY);
    const w = Math.abs(e.clientX - ds.startX);
    const h = Math.abs(e.clientY - ds.startY);
    if (w < 12 || h < 12) {
      showToast(ctx, tr(ctx, 'tDragSmall'), 'warn');
      return;
    }
    const overlapped = collectOverlappedElements(pane, x, y, w, h);
    const primaryEl = pickBoxPrimaryElement(pane, x, y, w, h, overlapped);
    const meta = extractDomMeta(primaryEl, doc, win);
    meta.overlappedElements = overlapped;
    const r = primaryEl.getBoundingClientRect();
    openComposer(ctx, {
      type: 'box',
      paneId: pane.id,
      meta,
      similarCandidates: findSimilarElements(primaryEl, doc, win),
      anchor: { offX: x - r.left, offY: y - r.top, width: w, height: h, pageX: x + win.scrollX, pageY: y + win.scrollY }
    });
  }

  function ensurePaneWired(ctx, pane) {
    const frame = pane?.frame;
    if (!frame) return null;
    try {
      const liveDoc = frame.contentDocument;
      const liveWin = frame.contentWindow;
      if (!liveDoc || !liveWin || !liveDoc.body) return null;
      if (
        liveDoc !== pane.doc
        || liveDoc.documentElement.dataset.rrWired !== '1'
        || !liveDoc.getElementById('rr-iframe-overlay')
        || !liveDoc.getElementById('rr-injected-style')
      ) {
        wirePaneDocument(ctx, pane);
      }
      return pane.doc;
    } catch (_) {
      return null;
    }
  }

  function bindPaneHoverGuards(ctx, doc) {
    const blockExit = (e) => { if (ctx.state.frozen) { e.stopImmediatePropagation(); e.stopPropagation(); } };
    const blockSiblingEnter = (e) => {
      if (!ctx.state.frozen || ctx.state.mode === 'browse') return;
      const t = e.target;
      if (!t || t.nodeType !== 1 || isRrOverlayElement(t)) return;
      if (t.closest?.('[data-rr-frozen-panel="1"], .rr-force-hover')) return;
      e.stopImmediatePropagation();
      e.stopPropagation();
    };
    ['mouseleave', 'mouseout', 'pointerleave', 'pointerout'].forEach(ev => doc.addEventListener(ev, blockExit, true));
    ['mouseenter', 'mouseover', 'pointerenter', 'pointerover'].forEach(ev => doc.addEventListener(ev, blockSiblingEnter, true));
  }

  function bindPaneDomListeners(ctx, pane, doc, win) {
    bindPaneHoverGuards(ctx, doc);
    doc.addEventListener('mousemove', (e) => handlePaneMouseMove(ctx, pane, e), true);
    doc.addEventListener('click', (e) => handlePaneClick(ctx, pane, e), true);
    doc.addEventListener('mousedown', (e) => {
      setActivePane(ctx, pane);
      if (ctx.ui.reviewerInput && document.activeElement === ctx.ui.reviewerInput) ctx.ui.reviewerInput.blur();
      const dragMode = ctx.state.mode;
      if ((dragMode !== 'box' && dragMode !== 'arrow') || e.button !== 0) return;
      if (e.target?.closest?.('.rr-marker-pin, .rr-marker-box-badge, .rr-marker-arrow-badge')) return;
      e.preventDefault();
      e.stopPropagation();
      const startEl = dragMode === 'arrow' ? elementFromPointIgnoringOverlay(pane, e.clientX, e.clientY) : null;
      pane.dragState = { mode: dragMode, startX: e.clientX, startY: e.clientY, startEl };
    }, true);
    doc.addEventListener('mouseup', (e) => handlePaneMouseUp(ctx, pane, e), true);
    doc.addEventListener('keydown', (e) => handleGlobalKeydown(ctx, e), true);
    doc.addEventListener('keyup', (e) => { if (e.key === 'Alt') setAltPressed(ctx, false); }, true);

    let rafId = null;
    const syncOverlay = () => {
      if (rafId) return;
      rafId = win.requestAnimationFrame(() => {
        rafId = null;
        renderPaneMarkers(ctx, pane);
        if (ctx.state.altPressed && pane.lastMouseTarget) renderPaneRuler(ctx, pane, pane.lastMouseTarget);
      });
    };
    win.addEventListener('scroll', () => {
      syncOverlay();
      syncScrollBetweenPanes(ctx, pane);
      handlePaneAutoHideScroll(ctx, pane);
    }, { passive: true });
    doc.addEventListener('scroll', syncOverlay, { passive: true, capture: true });
    win.addEventListener('resize', () => {
      syncOverlay();
      if (pane.id === 'primary') updatePrimaryPaneDimLabel(ctx);
    }, { passive: true });
    win.addEventListener('blur', () => {
      if (pane.dragState) cancelPaneDrag(pane);
      setAltPressed(ctx, false);
    });
  }

  function wirePaneDocument(ctx, pane) {
    let doc, win;
    try {
      doc = pane.frame.contentDocument;
      win = pane.frame.contentWindow;
    } catch (_) {
      showToast(ctx, tr(ctx, 'tIframeBlocked'), 'warn');
      return;
    }
    if (!doc || !win || !doc.body) {
      showToast(ctx, tr(ctx, 'tIframeBlocked'), 'warn');
      return;
    }
    const alreadyBound = doc.documentElement.dataset.rrWired === '1';
    if (
      alreadyBound
      && pane.doc === doc
      && doc.getElementById('rr-iframe-overlay')
      && doc.getElementById('rr-injected-style')
    ) return;

    pane.doc = doc;
    pane.win = win;

    injectHoverMirrorCss(doc);
    pane.overlayLayer = ensureOverlayChild(doc, 'rr-iframe-overlay', '');
    pane.hoverBox = ensureOverlayChild(doc, 'rr-hover-box', 'rr-hover-box');
    pane.hoverTag = ensureOverlayChild(doc, 'rr-hover-tag', 'rr-hover-tag');
    pane.dragRect = ensureOverlayChild(doc, 'rr-drag-rect', 'rr-drag-rect');
    pane.dragSvg = ensureDragSvg(doc);
    pane.rulerLayer = ensureOverlayChild(doc, 'rr-ruler-layer', '');
    if (pane.id === ctx.state.activePaneId || pane.id === 'primary') syncLegacyPaneMirror(ctx, pane);

    if (!alreadyBound) {
      doc.documentElement.dataset.rrWired = '1';
      bindPaneDomListeners(ctx, pane, doc, win);
    }

    doc.body.classList.toggle('rr-mode-pin', ctx.state.mode === 'pin');
    doc.body.classList.toggle('rr-mode-box', ctx.state.mode === 'box');
    doc.body.classList.toggle('rr-mode-arrow', ctx.state.mode === 'arrow');
    if (pane.id === 'primary') updatePrimaryPaneDimLabel(ctx);
    renderPaneMarkers(ctx, pane);
  }

  /* ------------------------------------------------------------------------
   * Overlay Marker Rendering & Locate Replay
   * ------------------------------------------------------------------------ */
  function shouldHideFrozenMarker(ctx, ann, targetEl, win) {
    if (!ann.hoverState || !ann.hoverState.frozen) return false;
    if (targetEl && !isElementVisible(targetEl, win)) return true;
    return !targetEl && !ctx.state.frozen;
  }

  function createBoxMarker(ctx, doc, win, ann, targetEl, catText) {
    const anchored = targetEl && isElementVisible(targetEl, win) && typeof ann.anchor.offX === 'number';
    const r = anchored ? targetEl.getBoundingClientRect() : null;
    const left = anchored ? r.left + ann.anchor.offX : ann.anchor.pageX - win.scrollX;
    const top = anchored ? r.top + ann.anchor.offY : ann.anchor.pageY - win.scrollY;
    const box = doc.createElement('div');
    box.className = 'rr-marker-box'
      + (ann.status === 'resolved' ? ' is-resolved' : '')
      + (ctx.state.selectedId === ann.id ? ' is-selected' : '');
    box.style.cssText = `left:${left}px;top:${top}px;width:${ann.anchor.width}px;height:${ann.anchor.height}px;`;
    box.title = `#${ann.num}: ${ann.comment}`;
    box.innerHTML = `<span class="rr-marker-box-badge">#${esc(ann.num)} · ${esc(catText)}</span>`;
    box.addEventListener('click', (e) => { e.stopPropagation(); selectAndScrollSidebar(ctx, ann.id); });
    return box;
  }

  function createPinMarker(ctx, doc, win, ann, targetEl) {
    const anchored = targetEl && isElementVisible(targetEl, win) && typeof ann.anchor.relX === 'number';
    const r = anchored ? targetEl.getBoundingClientRect() : null;
    const x = anchored ? r.left + r.width * ann.anchor.relX : ann.anchor.pageX - win.scrollX;
    const y = anchored ? r.top + r.height * ann.anchor.relY : ann.anchor.pageY - win.scrollY;
    const pin = doc.createElement('div');
    pin.className = 'rr-marker-pin'
      + (ann.status === 'resolved' ? ' is-resolved' : '')
      + (ctx.state.selectedId === ann.id ? ' is-selected' : '');
    pin.style.cssText = `left:${x}px;top:${y}px;`;
    pin.title = `#${ann.num}: ${ann.comment}`;
    pin.innerHTML = `<span>${esc(ann.num)}</span>`;
    pin.addEventListener('click', (e) => { e.stopPropagation(); selectAndScrollSidebar(ctx, ann.id); });
    return pin;
  }

  function resolvePointAnchor(doc, win, meta, anchor) {
    const targetEl = resolveElementWithFallback(doc, meta).el;
    const anchored = targetEl && isElementVisible(targetEl, win) && typeof anchor?.relX === 'number';
    if (anchored) {
      const r = targetEl.getBoundingClientRect();
      return { x: r.left + r.width * anchor.relX, y: r.top + r.height * anchor.relY };
    }
    return { x: (anchor?.pageX || 0) - win.scrollX, y: (anchor?.pageY || 0) - win.scrollY };
  }

  function resolveArrowVisualStyle(ctx, ann) {
    const isRes = ann.status === 'resolved';
    const isSel = ctx.state.selectedId === ann.id;
    if (isSel) return { isRes, isSel, stroke: '#c58b46', markerRef: 'url(#rr-ah-selected)' };
    if (isRes) return { isRes, isSel, stroke: '#16a34a', markerRef: 'url(#rr-ah-resolved)' };
    return { isRes, isSel, stroke: '#e11d48', markerRef: 'url(#rr-ah-open)' };
  }

  function createArrowBadgeEl(ctx, doc, ann, catText, midX, midY, style) {
    const badge = doc.createElement('div');
    badge.className = 'rr-marker-arrow-badge' + (style.isRes ? ' is-resolved' : '') + (style.isSel ? ' is-selected' : '');
    badge.style.cssText = `left:${midX}px;top:${midY}px;`;
    badge.title = `#${ann.num}: ${ann.comment}`;
    badge.textContent = `#${ann.num} · ${catText}`;
    badge.addEventListener('click', (e) => { e.stopPropagation(); selectAndScrollSidebar(ctx, ann.id); });
    return badge;
  }

  function appendArrowMarkers(ctx, pane, arrowItems) {
    if (!arrowItems.length) return;
    const { overlayLayer: overlay, doc, win } = pane;
    const svg = doc.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', 'rr-marker-arrows-svg');
    const parts = [
      '<defs>',
      '<marker id="rr-ah-open" viewBox="0 0 12 12" refX="10" refY="6" markerWidth="9" markerHeight="9" orient="auto-start-reverse"><path d="M 1 1 L 11 6 L 1 11 z" fill="#e11d48"/></marker>',
      '<marker id="rr-ah-resolved" viewBox="0 0 12 12" refX="10" refY="6" markerWidth="9" markerHeight="9" orient="auto-start-reverse"><path d="M 1 1 L 11 6 L 1 11 z" fill="#16a34a"/></marker>',
      '<marker id="rr-ah-selected" viewBox="0 0 12 12" refX="10" refY="6" markerWidth="9" markerHeight="9" orient="auto-start-reverse"><path d="M 1 1 L 11 6 L 1 11 z" fill="#c58b46"/></marker>',
      '</defs>'
    ];
    for (const { ann, catText } of arrowItems) {
      const p1 = resolvePointAnchor(doc, win, ann.meta, ann.startAnchor || ann.anchor);
      const p2 = resolvePointAnchor(doc, win, ann.targetMeta, ann.endAnchor || ann.anchor);
      const style = resolveArrowVisualStyle(ctx, ann);
      parts.push(`<line x1="${p1.x}" y1="${p1.y}" x2="${p2.x}" y2="${p2.y}" stroke="#ffffff" stroke-width="5.5" stroke-linecap="round" opacity="0.78"/>`);
      parts.push(`<line x1="${p1.x}" y1="${p1.y}" x2="${p2.x}" y2="${p2.y}" stroke="${style.stroke}" stroke-width="2.8" stroke-linecap="round" marker-end="${style.markerRef}"/>`);
      parts.push(`<circle cx="${p1.x}" cy="${p1.y}" r="4.5" fill="${style.stroke}" stroke="#ffffff" stroke-width="1.5"/>`);
      overlay.appendChild(createArrowBadgeEl(ctx, doc, ann, catText, (p1.x + p2.x) / 2, (p1.y + p2.y) / 2, style));
    }
    svg.innerHTML = parts.join('');
    overlay.insertBefore(svg, overlay.firstChild);
  }

  function renderPaneMarkers(ctx, pane) {
    if (!pane) return;
    const { overlayLayer: overlay, doc, win } = pane;
    if (!overlay || !doc || !win) return;
    overlay.innerHTML = '';
    const list = ctx.state.annotations.filter(a => annotationVisibleOnPane(ctx, pane, a));
    const arrowItems = [];
    for (const ann of list) {
      const targetEl = resolveElementWithFallback(doc, ann.meta).el;
      if (shouldHideFrozenMarker(ctx, ann, targetEl, win)) continue;
      const catObj = findCategory(ctx, ann.category);
      const catText = ctx.state.lang === 'zh' ? catObj.labelZh.split('/')[0].trim() : catObj.id.toUpperCase();
      if (ann.type === 'arrow') {
        arrowItems.push({ ann, catText });
        continue;
      }
      const node = ann.type === 'box'
        ? createBoxMarker(ctx, doc, win, ann, targetEl, catText)
        : createPinMarker(ctx, doc, win, ann, targetEl);
      overlay.appendChild(node);
    }
    appendArrowMarkers(ctx, pane, arrowItems);
  }

  function renderMarkers(ctx) {
    for (const pane of getLivePanes(ctx)) {
      renderPaneMarkers(ctx, pane);
    }
  }

  function selectAndScrollSidebar(ctx, id) {
    ctx.state.selectedId = id;
    if (ctx.state.sidebarCollapsed) setSidebarCollapsed(ctx, false, false);
    renderSidebar(ctx);
    renderMarkers(ctx);
    const card = safeQuerySelector(ctx.ui.sidebarListEl, `[data-ann-id="${CSS.escape(String(id))}"]`);
    card?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function isInsidePinnedHeader(el, win) {
    for (let cur = el; cur && cur.nodeType === 1 && cur.tagName !== 'BODY'; cur = cur.parentElement) {
      const pos = win.getComputedStyle(cur).position;
      if (pos === 'fixed' || pos === 'sticky') return true;
    }
    return false;
  }

  function scrollToAnnotationTarget(win, ann, targetEl) {
    if (targetEl) {
      if (isInsidePinnedHeader(targetEl, win) || targetEl.closest('.rgc-shell-wrap, .rgc-mega, .rh-mega, .rga-mega, #rh-header')) {
        win.scrollTo({ top: 0, behavior: 'auto' });
      } else {
        targetEl.scrollIntoView({ behavior: 'auto', block: 'center', inline: 'nearest' });
      }
      return;
    }
    if (ann.anchor && typeof ann.anchor.pageY === 'number') {
      win.scrollTo({ top: Math.max(0, ann.anchor.pageY - 220), behavior: 'auto' });
    }
  }

  function flashLocatedTarget(pane, ann, targetEl) {
    const doc = pane.doc;
    doc.querySelectorAll('.rr-locate-flash').forEach(f => f.remove());
    let rect = null;
    if (ann.type === 'box') {
      const marker = pane.overlayLayer?.querySelector('.rr-marker-box.is-selected');
      rect = marker ? marker.getBoundingClientRect() : (targetEl ? targetEl.getBoundingClientRect() : null);
    } else if (targetEl) {
      rect = targetEl.getBoundingClientRect();
    }
    if (!rect || rect.width <= 1 || rect.height <= 1) return;
    const flash = doc.createElement('div');
    flash.className = 'rr-locate-flash';
    flash.style.cssText = `left:${rect.left - 3}px;top:${rect.top - 3}px;width:${rect.width + 6}px;height:${rect.height + 6}px;`;
    doc.body.appendChild(flash);
    setTimeout(() => flash.remove(), 2800);
  }

  function locateAnnotation(ctx, id) {
    const ann = ctx.state.annotations.find(a => a.id === id);
    if (!ann) return;
    ctx.state.selectedId = id;
    renderSidebar(ctx);

    const runLocate = () => {
      const pane = resolveTargetPaneForAnnotation(ctx, ann);
      ensurePaneWired(ctx, pane);
      const { doc, win } = pane;
      if (!doc || !win) return;
      setActivePane(ctx, pane);
      if (ann.hoverState?.frozen) restoreHoverStateFromAnnotation(ctx, ann.hoverState, pane);
      else unfreezeHover(ctx, true);

      setTimeout(() => {
        const resolved = resolveElementWithFallback(doc, ann.meta);
        const targetEl = resolved.el;
        scrollToAnnotationTarget(win, ann, targetEl);
        setTimeout(() => {
          renderPaneMarkers(ctx, pane);
          flashLocatedTarget(pane, ann, targetEl);
          if (ann.applyToSimilar && ann.meta?.similarElements?.length) {
            flashSimilarElements(doc, ann.meta.similarElements, {
              ctx,
              primarySelector: ann.meta.cssSelector,
              primaryMeta: ann.meta
            });
          }
          const tagLbl = `${ann.meta.tag}${ann.meta.classes.length ? '.' + ann.meta.classes[0] : ''}`;
          const msg = targetEl && resolved.level > 1
            ? tr(ctx, 'tLocatedFallback', ann.num, tagLbl, ann.meta.section, resolved.level)
            : tr(ctx, 'tLocated', ann.num, tagLbl, ann.meta.section);
          showToast(ctx, msg, 'ok');
        }, 120);
      }, 100);
    };

    if (ann.version !== ctx.state.version) loadVersion(ctx, ann.version, runLocate);
    else runLocate();
  }

  /* ------------------------------------------------------------------------
   * Composer Modal (Create & Edit)
   * ------------------------------------------------------------------------ */
  function populateCategorySelect(ctx) {
    const sel = ctx.ui.compCat;
    if (!sel) return;
    const prev = sel.value;
    const cats = ctx.categories || DEFAULT_CATEGORIES;
    sel.innerHTML = cats.map(c => `<option value="${esc(c.id)}">${esc(pickField(ctx, c, 'label', 'labelZh'))}</option>`).join('');
    if (prev && cats.some(c => c.id === prev)) sel.value = prev;
  }

  function renderQuickPhrases(ctx) {
    const wrap = ctx.ui.quickPhrasesEl;
    if (!wrap) return;
    const phrases = ctx.quickPhrases || [];
    if (!phrases.length) {
      wrap.innerHTML = '';
      return;
    }
    wrap.innerHTML = phrases.map((p, idx) => {
      const lbl = pickField(ctx, p, 'label', 'labelZh') || pickField(ctx, p, 'text', 'textZh').slice(0, 24);
      return `<button type="button" class="rr-qchip" data-qp-idx="${idx}">${esc(lbl)}</button>`;
    }).join('');
    wrap.querySelectorAll('[data-qp-idx]').forEach(btn => {
      btn.addEventListener('click', () => {
        const item = phrases[Number(btn.dataset.qpIdx)];
        if (!item) return;
        const phraseText = pickField(ctx, item, 'text', 'textZh');
        if (item.category && (ctx.categories || DEFAULT_CATEGORIES).some(c => c.id === item.category)) {
          ctx.ui.compCat.value = item.category;
        }
        const cur = ctx.ui.compText.value.trim();
        ctx.ui.compText.value = cur ? `${cur}\n${phraseText}` : phraseText;
        ctx.ui.compText.focus();
      });
    });
  }

  function formatStyleBadgeHtml(vs) {
    if (!vs || vs.contrastRatio === undefined) return '';
    const cls = vs.wcagPassAA ? 'rr-contrast-ok' : 'rr-contrast-bad';
    const flag = vs.wcagPassAA ? 'AA ✓' : 'AA FAIL';
    return `<code>${esc(vs.color)}</code> / <code>${esc(vs.backgroundColor)}</code> · <span class="${cls}">${esc(vs.contrastRatio)}:1 (${flag})</span>`;
  }

  function buildComposerLocatorHtml(ctx, meta, hoverInfo, targetMeta) {
    const clsSuffix = meta.classes.length ? '.' + esc(meta.classes.join('.')) : '';
    const targetLabelKey = targetMeta ? 'locStart' : 'locTarget';
    const endCls = targetMeta?.classes?.length ? '.' + esc(targetMeta.classes.join('.')) : '';
    const endRow = targetMeta
      ? `<div><strong>${esc(tr(ctx, 'locEnd'))}:</strong> <code>&lt;${esc(targetMeta.tag)}${endCls}&gt;</code> · <code>${esc(targetMeta.section)}</code> (${esc(targetMeta.cssSelector)})</div>`
      : '';
    const hoverRow = hoverInfo?.frozen
      ? `<div><strong>${esc(tr(ctx, 'locFrozen'))}:</strong> <span class="rr-chip-ice">&#10052; ${esc(hoverInfo.label)}</span></div>`
      : '';
    const textRow = meta.textSnippet
      ? `<div><strong>${esc(tr(ctx, 'locText'))}:</strong> "${esc(meta.textSnippet)}"</div>`
      : '';
    const styleBadge = formatStyleBadgeHtml(meta.visualStyle);
    const styleRow = styleBadge ? `<div><strong>${esc(tr(ctx, 'locStyle'))}:</strong> ${styleBadge}</div>` : '';
    const covCount = meta.overlappedElements?.length || 0;
    const covRow = covCount > 1
      ? `<div><strong>${esc(tr(ctx, 'cardCovers'))} (${covCount}):</strong> ${meta.overlappedElements.slice(0, 6).map(o => `<code>&lt;${esc(o.tag)}&gt;</code>`).join(' ')}</div>`
      : '';
    return `
      <div><strong>${esc(tr(ctx, targetLabelKey))}:</strong> <code>&lt;${esc(meta.tag)}${clsSuffix}&gt;</code></div>
      ${endRow}
      <div><strong>${esc(tr(ctx, 'locSection'))}:</strong> <code>${esc(meta.section)}</code></div>
      ${styleRow}
      ${covRow}
      ${hoverRow}
      ${textRow}
      <div class="rr-sel-line"><strong>${esc(tr(ctx, 'locSelector'))}:</strong> <code>${esc(meta.cssSelector)}</code></div>
    `;
  }

  function resolveComposerTitle(ctx, existingAnn, type) {
    if (existingAnn) return `${tr(ctx, 'compEdit')} #${existingAnn.num}`;
    if (type === 'box') return tr(ctx, 'compNewBox');
    if (type === 'arrow') return tr(ctx, 'compNewArrow');
    return tr(ctx, 'compNewPin');
  }

  function renderComposerAttachments(ctx) {
    const wrap = ctx.ui.attachThumbsEl;
    if (!wrap) return;
    const list = ctx.pendingAttachments || [];
    const drawLbl = tr(ctx, 'btnMarkupDraw');
    wrap.innerHTML = list.map((att, idx) => {
      const src = att.url || att.dataUrl || '';
      return `<div class="rr-attach-item"><img src="${esc(src)}" alt="${esc(att.name)}" data-att-img="${idx}"><button type="button" class="rr-attach-draw" data-att-draw="${idx}" title="${esc(drawLbl)}">&#9998; ${esc(drawLbl)}</button><button type="button" class="rr-attach-del" data-att-del="${idx}">&times;</button></div>`;
    }).join('');
    wrap.querySelectorAll('[data-att-del]').forEach(btn => {
      btn.addEventListener('click', () => {
        ctx.pendingAttachments.splice(Number(btn.dataset.attDel), 1);
        renderComposerAttachments(ctx);
      });
    });
    wrap.querySelectorAll('[data-att-draw], [data-att-img]').forEach(el => {
      el.addEventListener('click', () => {
        const idx = Number(el.dataset.attDraw ?? el.dataset.attImg);
        openAttachmentMarkup(ctx, idx);
      });
    });
  }

  /* ------------------------------------------------------------------------
   * Native Canvas Attachment Markup (Red Pen / Red Circle / Red Arrow / Undo)
   * ------------------------------------------------------------------------ */
  function drawMarkupArrowHead(c2d, x1, y1, x2, y2, size) {
    const angle = Math.atan2(y2 - y1, x2 - x1);
    c2d.beginPath();
    c2d.moveTo(x2, y2);
    c2d.lineTo(x2 - size * Math.cos(angle - Math.PI / 6), y2 - size * Math.sin(angle - Math.PI / 6));
    c2d.lineTo(x2 - size * Math.cos(angle + Math.PI / 6), y2 - size * Math.sin(angle + Math.PI / 6));
    c2d.closePath();
    c2d.fillStyle = '#e11d48';
    c2d.fill();
  }

  function drawMarkupMosaic(c2d, st, canvas, isPreview) {
    if (!canvas) return;
    const x = Math.max(0, Math.floor(Math.min(st.x1, st.x2)));
    const y = Math.max(0, Math.floor(Math.min(st.y1, st.y2)));
    const w = Math.min(canvas.width - x, Math.ceil(Math.abs(st.x2 - st.x1)));
    const h = Math.min(canvas.height - y, Math.ceil(Math.abs(st.y2 - st.y1)));
    if (w < 2 || h < 2) return;

    const block = Math.max(8, Math.round(Math.min(w, h) / 14));
    const sw = Math.max(1, Math.round(w / block));
    const sh = Math.max(1, Math.round(h / block));
    const tmp = document.createElement('canvas');
    tmp.width = sw;
    tmp.height = sh;
    const t2d = tmp.getContext('2d');
    t2d.imageSmoothingEnabled = true;
    t2d.drawImage(canvas, x, y, w, h, 0, 0, sw, sh);

    c2d.save();
    c2d.imageSmoothingEnabled = false;
    c2d.drawImage(tmp, 0, 0, sw, sh, x, y, w, h);
    if (isPreview) {
      c2d.strokeStyle = '#f59e0b';
      c2d.lineWidth = 2;
      c2d.setLineDash([6, 4]);
      c2d.strokeRect(x + 1, y + 1, Math.max(1, w - 2), Math.max(1, h - 2));
    }
    c2d.restore();
  }

  function drawMarkupStroke(c2d, st, canvas, isPreview) {
    if (!st) return;
    if (st.tool === 'mosaic') {
      drawMarkupMosaic(c2d, st, canvas, isPreview);
      return;
    }
    c2d.save();
    c2d.strokeStyle = '#e11d48';
    c2d.lineWidth = st.width || 4;
    c2d.lineCap = 'round';
    c2d.lineJoin = 'round';
    if (st.tool === 'pen' && st.points?.length > 1) {
      c2d.beginPath();
      c2d.moveTo(st.points[0].x, st.points[0].y);
      for (let i = 1; i < st.points.length; i++) c2d.lineTo(st.points[i].x, st.points[i].y);
      c2d.stroke();
    } else if (st.tool === 'circle') {
      const cx = (st.x1 + st.x2) / 2;
      const cy = (st.y1 + st.y2) / 2;
      const rx = Math.max(2, Math.abs(st.x2 - st.x1) / 2);
      const ry = Math.max(2, Math.abs(st.y2 - st.y1) / 2);
      c2d.beginPath();
      c2d.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      c2d.stroke();
    } else if (st.tool === 'arrow') {
      c2d.beginPath();
      c2d.moveTo(st.x1, st.y1);
      c2d.lineTo(st.x2, st.y2);
      c2d.stroke();
      if (Math.hypot(st.x2 - st.x1, st.y2 - st.y1) > 8) {
        drawMarkupArrowHead(c2d, st.x1, st.y1, st.x2, st.y2, Math.max(12, (st.width || 4) * 3.4));
      }
    }
    c2d.restore();
  }

  function redrawMarkupCanvas(ctx) {
    const ms = ctx.markupState;
    const canvas = ctx.ui.markupCanvas;
    if (!ms?.img || !canvas) return;
    const c2d = canvas.getContext('2d');
    c2d.clearRect(0, 0, canvas.width, canvas.height);
    c2d.drawImage(ms.img, 0, 0, canvas.width, canvas.height);
    for (const st of ms.strokes) drawMarkupStroke(c2d, st, canvas, false);
    if (ms.activeStroke) drawMarkupStroke(c2d, ms.activeStroke, canvas, true);
  }

  function setMarkupTool(ctx, tool) {
    if (!ctx.markupState) return;
    ctx.markupState.tool = tool;
    document.querySelectorAll('[data-rr-mtool]').forEach(btn => {
      btn.classList.toggle('is-active', btn.dataset.rrMtool === tool);
    });
  }

  function getMarkupCanvasPoint(canvas, e) {
    const r = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - r.left) * (canvas.width / Math.max(1, r.width)),
      y: (e.clientY - r.top) * (canvas.height / Math.max(1, r.height))
    };
  }

  function closeAttachmentMarkup(ctx) {
    ctx.ui.markupModal?.classList.remove('is-open');
    ctx.markupState = null;
  }

  function openAttachmentMarkup(ctx, idx) {
    const att = ctx.pendingAttachments?.[idx];
    const canvas = ctx.ui.markupCanvas;
    if (!att || !canvas) return;
    const src = att.dataUrl || att.url || '';
    if (!src) return;
    const img = new Image();
    if (!src.startsWith('data:')) img.crossOrigin = 'anonymous';
    img.onerror = () => showToast(ctx, tr(ctx, 'tMarkupFailed'), 'warn');
    img.onload = () => {
      const maxDim = 1280;
      const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
      canvas.width = Math.max(1, Math.round(img.width * scale));
      canvas.height = Math.max(1, Math.round(img.height * scale));
      ctx.markupState = { attachIdx: idx, img, tool: 'pen', strokes: [], activeStroke: null };
      setMarkupTool(ctx, 'pen');
      redrawMarkupCanvas(ctx);
      ctx.ui.markupModal?.classList.add('is-open');
    };
    img.src = src;
  }

  async function saveAttachmentMarkup(ctx) {
    const ms = ctx.markupState;
    const canvas = ctx.ui.markupCanvas;
    if (!ms || !canvas) return;
    const idx = ms.attachIdx;
    const prev = ctx.pendingAttachments?.[idx];
    if (!prev) { closeAttachmentMarkup(ctx); return; }
    try {
      let dataUrl = canvas.toDataURL('image/webp', 0.84);
      if (!dataUrl.startsWith('data:image/webp')) dataUrl = canvas.toDataURL('image/jpeg', 0.86);
      let updated = {
        ...prev,
        id: 'att_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
        name: prev.name || 'marked-ref.webp',
        dataUrl,
        width: canvas.width,
        height: canvas.height
      };
      const bridge = window.RON_REVIEW_BRIDGE;
      if (bridge && typeof bridge.uploadAttachment === 'function') {
        updated = await bridge.uploadAttachment(updated);
      }
      ctx.pendingAttachments[idx] = updated;
      renderComposerAttachments(ctx);
      closeAttachmentMarkup(ctx);
      showToast(ctx, tr(ctx, 'tMarkupSaved'), 'ok');
    } catch (_) {
      showToast(ctx, tr(ctx, 'tMarkupFailed'), 'warn');
    }
  }

  function bindMarkupControls(ctx) {
    const canvas = ctx.ui.markupCanvas;
    document.querySelectorAll('[data-rr-mtool]').forEach(btn => {
      btn.addEventListener('click', () => setMarkupTool(ctx, btn.dataset.rrMtool));
    });
    onClickId('rrMarkupUndo', () => {
      if (!ctx.markupState?.strokes?.length) return;
      ctx.markupState.strokes.pop();
      redrawMarkupCanvas(ctx);
    });
    onClickId('rrMarkupClear', () => {
      if (!ctx.markupState) return;
      ctx.markupState.strokes = [];
      redrawMarkupCanvas(ctx);
    });
    onClickId('rrMarkupCancel', () => closeAttachmentMarkup(ctx));
    onClickId('rrMarkupSave', () => { void saveAttachmentMarkup(ctx); });
    ctx.ui.markupModal?.addEventListener('click', (e) => {
      if (e.target === ctx.ui.markupModal) closeAttachmentMarkup(ctx);
    });
    if (!canvas) return;
    canvas.addEventListener('pointerdown', (e) => {
      const ms = ctx.markupState;
      if (!ms || e.button !== 0) return;
      canvas.setPointerCapture?.(e.pointerId);
      const pt = getMarkupCanvasPoint(canvas, e);
      const strokeW = Math.max(3, Math.round(Math.min(canvas.width, canvas.height) / 140));
      ms.activeStroke = ms.tool === 'pen'
        ? { tool: 'pen', width: strokeW, points: [pt] }
        : { tool: ms.tool, width: strokeW, x1: pt.x, y1: pt.y, x2: pt.x, y2: pt.y };
      redrawMarkupCanvas(ctx);
    });
    canvas.addEventListener('pointermove', (e) => {
      const st = ctx.markupState?.activeStroke;
      if (!st) return;
      const pt = getMarkupCanvasPoint(canvas, e);
      if (st.tool === 'pen') st.points.push(pt);
      else { st.x2 = pt.x; st.y2 = pt.y; }
      redrawMarkupCanvas(ctx);
    });
    const finishStroke = () => {
      const ms = ctx.markupState;
      if (!ms?.activeStroke) return;
      const st = ms.activeStroke;
      const tinyMosaic = st.tool === 'mosaic' && Math.abs(st.x2 - st.x1) < 3 && Math.abs(st.y2 - st.y1) < 3;
      if (!tinyMosaic) ms.strokes.push(st);
      ms.activeStroke = null;
      redrawMarkupCanvas(ctx);
    };
    canvas.addEventListener('pointerup', finishStroke);
    canvas.addEventListener('pointercancel', finishStroke);
  }

  function compressImageFile(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('read_failed'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('decode_failed'));
        img.onload = () => {
          const maxDim = 1280;
          const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
          const w = Math.max(1, Math.round(img.width * scale));
          const h = Math.max(1, Math.round(img.height * scale));
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          canvas.getContext('2d').drawImage(img, 0, 0, w, h);
          let dataUrl = canvas.toDataURL('image/webp', 0.82);
          if (!dataUrl.startsWith('data:image/webp')) dataUrl = canvas.toDataURL('image/jpeg', 0.84);
          resolve({
            id: 'att_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
            name: file.name || 'pasted-ref.webp',
            dataUrl,
            width: w,
            height: h
          });
        };
        img.src = String(reader.result || '');
      };
      reader.readAsDataURL(file);
    });
  }

  async function addAttachmentFiles(ctx, files) {
    const imgFiles = Array.from(files || []).filter(f => f && /^image\//i.test(f.type || ''));
    if (!imgFiles.length) return;
    if (!Array.isArray(ctx.pendingAttachments)) ctx.pendingAttachments = [];
    for (const file of imgFiles) {
      if (ctx.pendingAttachments.length >= 3) {
        showToast(ctx, tr(ctx, 'tAttachLimit'), 'warn');
        break;
      }
      try {
        let item = await compressImageFile(file);
        const bridge = window.RON_REVIEW_BRIDGE;
        if (bridge && typeof bridge.uploadAttachment === 'function') {
          item = await bridge.uploadAttachment(item);
        }
        ctx.pendingAttachments.push(item);
        renderComposerAttachments(ctx);
        showToast(ctx, tr(ctx, 'tAttachAdded'), 'ok');
      } catch (_) {
        showToast(ctx, tr(ctx, 'tAttachFailed'), 'warn');
      }
    }
  }

  function resolveComposerSimilarCandidates(ctx, draft, existingAnn) {
    if (draft?.similarCandidates) return draft.similarCandidates;
    if (existingAnn?.meta?.similarElements?.length) return existingAnn.meta.similarElements;
    const pane = resolveTargetPaneForAnnotation(ctx, existingAnn || {});
    if (!pane?.doc || !pane?.win || !existingAnn?.meta) return [];
    const el = resolveElementWithFallback(pane.doc, existingAnn.meta).el;
    return el ? findSimilarElements(el, pane.doc, pane.win) : [];
  }

  function renderComposerSimilarControl(ctx, candidates, checked) {
    const row = ctx.ui.similarRow;
    const cb = ctx.ui.similarCheckbox;
    const lbl = ctx.ui.similarLabel;
    if (!row || !cb || !lbl) return;
    if (!candidates.length) {
      row.classList.remove('is-show');
      cb.checked = false;
      return;
    }
    lbl.textContent = tr(ctx, 'applySimilarLabel', candidates.length);
    cb.checked = Boolean(checked);
    row.classList.add('is-show');
  }

  function renderComposerRewriteControl(ctx, originalText, suggestedText) {
    const cleanOrig = String(originalText || '').trim();
    ctx.ui.btnLoadOriginal?.classList.toggle('is-show', Boolean(cleanOrig));
    if (ctx.ui.rewriteBeforeText) ctx.ui.rewriteBeforeText.textContent = cleanOrig;
    const cleanSug = String(suggestedText || '').trim();
    if (ctx.ui.compSuggestedText) ctx.ui.compSuggestedText.value = cleanSug;
    ctx.ui.rewriteWrap?.classList.toggle('is-show', Boolean(cleanSug));
  }

  function loadOriginalIntoRewrite(ctx) {
    const source = ctx.pendingDraft?.existingAnn || ctx.pendingDraft?.draft;
    const orig = String(source?.meta?.textSnippet || '').trim();
    if (!orig) return;
    if (ctx.ui.rewriteBeforeText) ctx.ui.rewriteBeforeText.textContent = orig;
    ctx.ui.rewriteWrap?.classList.add('is-show');
    if (ctx.ui.compSuggestedText && !ctx.ui.compSuggestedText.value.trim()) {
      ctx.ui.compSuggestedText.value = orig;
    }
    if (ctx.ui.compCat && (ctx.categories || DEFAULT_CATEGORIES).some(c => c.id === 'copy')) {
      ctx.ui.compCat.value = 'copy';
    }
    ctx.ui.compSuggestedText?.focus();
    ctx.ui.compSuggestedText?.select();
  }

  function openComposer(ctx, draft, existingAnn) {
    ctx.pendingDraft = { draft, existingAnn };
    ctx.pendingAttachments = existingAnn && Array.isArray(existingAnn.attachments)
      ? existingAnn.attachments.map(a => ({ ...a }))
      : [];
    ctx.pendingSimilar = resolveComposerSimilarCandidates(ctx, draft, existingAnn);
    const source = existingAnn || draft;
    const hoverInfo = existingAnn ? existingAnn.hoverState : (ctx.state.frozen ? { ...ctx.state.frozen, frozen: true } : null);
    populateCategorySelect(ctx);
    renderQuickPhrases(ctx);
    renderComposerAttachments(ctx);
    renderComposerSimilarControl(ctx, ctx.pendingSimilar, Boolean(existingAnn?.applyToSimilar));
    renderComposerRewriteControl(ctx, source.meta?.textSnippet, existingAnn?.suggestedText);

    ctx.ui.compTitle.textContent = resolveComposerTitle(ctx, existingAnn, source.type);
    ctx.ui.compLocator.innerHTML = buildComposerLocatorHtml(ctx, source.meta, hoverInfo, source.targetMeta);
    const cats = ctx.categories || DEFAULT_CATEGORIES;
    ctx.ui.compCat.value = existingAnn ? existingAnn.category : pickFallbackCategory(cats);
    ctx.ui.compPrio.value = existingAnn ? existingAnn.priority : 'medium';
    ctx.ui.compText.value = existingAnn ? existingAnn.comment : '';
    ctx.ui.composerModal.classList.add('is-open');
    setTimeout(() => ctx.ui.compText.focus(), 40);
  }

  function closeComposer(ctx, force) {
    if (!force && ctx.pendingDraft) {
      const initial = ctx.pendingDraft.existingAnn ? (ctx.pendingDraft.existingAnn.comment || '') : '';
      const current = ctx.ui.compText.value.trim();
      if (current && current !== initial.trim() && !window.confirm(tr(ctx, 'tDiscardConfirm'))) return;
    }
    ctx.ui.composerModal.classList.remove('is-open');
    ctx.pendingDraft = null;
    ctx.pendingAttachments = [];
    ctx.pendingSimilar = [];
  }

  function readComposerFormData(ctx) {
    const suggestedText = ctx.ui.compSuggestedText?.value.trim() || undefined;
    const rawComment = ctx.ui.compText.value.trim();
    const comment = rawComment || (suggestedText ? tr(ctx, 'rewriteDefaultComment') : '');
    const applyToSimilar = Boolean(ctx.ui.similarCheckbox?.checked && ctx.pendingSimilar?.length);
    return {
      comment,
      suggestedText,
      category: ctx.ui.compCat.value,
      priority: ctx.ui.compPrio.value,
      attachments: ctx.pendingAttachments?.length ? ctx.pendingAttachments.slice(0, 3) : undefined,
      applyToSimilar,
      similarElements: applyToSimilar ? ctx.pendingSimilar.slice(0, 20) : undefined
    };
  }

  function createAnnotationFromDraft(ctx, draft, form) {
    const nextNum = ctx.state.annotations.reduce((m, a) => Math.max(m, a.num || 0), 0) + 1;
    const pane = getPane(ctx, draft.paneId);
    const win = pane?.win || ctx.state.iframeWin;
    const recordedViewport = ctx.state.viewport === 'split'
      ? (pane?.kind === 'mobile' ? '390px' : 'desktop')
      : ctx.state.viewport;
    return {
      id: 'ann_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
      num: nextNum,
      type: draft.type,
      version: ctx.state.version,
      versionLabel: getVersionObj(ctx, ctx.state.version).label,
      viewport: recordedViewport,
      viewportWidth: win ? Math.round(win.innerWidth) : undefined,
      viewportHeight: win ? Math.round(win.innerHeight) : undefined,
      category: form.category,
      priority: form.priority,
      comment: form.comment,
      suggestedText: form.suggestedText,
      author: ctx.state.reviewerName || 'Reviewer',
      status: 'open',
      createdAt: new Date().toISOString(),
      meta: { ...draft.meta, similarElements: form.similarElements },
      targetMeta: draft.targetMeta,
      anchor: draft.anchor,
      startAnchor: draft.startAnchor,
      endAnchor: draft.endAnchor,
      hoverState: ctx.state.frozen ? { ...ctx.state.frozen, frozen: true } : null,
      applyToSimilar: form.applyToSimilar,
      attachments: form.attachments
    };
  }

  function submitComposer(ctx, e) {
    e.preventDefault();
    const form = readComposerFormData(ctx);
    if (!form.comment) {
      ctx.ui.compText.focus();
      showToast(ctx, tr(ctx, 'tNeedComment'), 'warn');
      return;
    }
    const isEdit = Boolean(ctx.pendingDraft?.existingAnn);
    if (isEdit) {
      const ann = ctx.pendingDraft.existingAnn;
      Object.assign(ann, {
        category: form.category,
        priority: form.priority,
        comment: form.comment,
        suggestedText: form.suggestedText,
        attachments: form.attachments,
        applyToSimilar: form.applyToSimilar,
        updatedAt: new Date().toISOString()
      });
      ann.meta.similarElements = form.similarElements;
    } else if (ctx.pendingDraft?.draft) {
      const ann = createAnnotationFromDraft(ctx, ctx.pendingDraft.draft, form);
      ctx.state.annotations.push(ann);
      ctx.state.selectedId = ann.id;
    }
    markDirty(ctx, true);
    persistLocal(ctx);
    closeComposer(ctx, true);
    renderSidebar(ctx);
    renderMarkers(ctx);
    notifyBridgeChange(ctx, isEdit ? 'edit' : 'add');
    showToast(ctx, isEdit ? tr(ctx, 'tUpdated') : tr(ctx, 'tAdded'), 'ok');
  }

  /* ------------------------------------------------------------------------
   * Feedback Sidebar Rendering
   * ------------------------------------------------------------------------ */
  function formatViewportDisplay(a) {
    if (a.viewportWidth && a.viewport === '100%') return `100% (${a.viewportWidth}px)`;
    return a.viewport || '100%';
  }

  function renderCardAttachmentsHtml(a) {
    if (!a.attachments?.length) return '';
    return `<div class="rr-card-thumbs">${a.attachments.map(att => `<img class="rr-card-thumb" src="${esc(att.url || att.dataUrl || '')}" alt="${esc(att.name)}">`).join('')}</div>`;
  }

  function renderCardRewriteHtml(ctx, a) {
    if (!a.suggestedText) return '';
    const before = a.meta?.textSnippet
      ? `<div class="rr-rw-before"><b>${esc(tr(ctx, 'rewriteBefore'))}</b> ${esc(a.meta.textSnippet)}</div>`
      : '';
    return `<div class="rr-card-rewrite">${before}<div class="rr-rw-after"><b>${esc(tr(ctx, 'rewriteAfter'))}</b> ${esc(a.suggestedText)}</div></div>`;
  }

  function renderCardArrowRouteHtml(ctx, a) {
    if (a.type !== 'arrow' || !a.targetMeta) return '';
    const srcTag = `<${a.meta.tag}${a.meta.classes.length ? '.' + a.meta.classes[0] : ''}>`;
    const dstTag = `<${a.targetMeta.tag}${a.targetMeta.classes.length ? '.' + a.targetMeta.classes[0] : ''}>`;
    return `<div class="rr-card-arrow-route">&#8599; <b>${esc(tr(ctx, 'locStart'))}:</b> <code>${esc(srcTag)}</code> &rarr; <b>${esc(tr(ctx, 'locEnd'))}:</b> <code>${esc(dstTag)}</code></div>`;
  }

  function resolveKindLabel(ctx, type) {
    if (type === 'box') return tr(ctx, 'kindBox');
    if (type === 'arrow') return tr(ctx, 'kindArrow');
    return tr(ctx, 'kindPin');
  }

  function renderCardDevDetailsHtml(ctx, a) {
    const clsHtml = a.meta.classes.length ? `· <b>${esc(tr(ctx, 'cardClass'))}:</b> <code>.${esc(a.meta.classes.join(' .'))}</code>` : '';
    const styleBadge = formatStyleBadgeHtml(a.meta.visualStyle);
    const styleHtml = styleBadge ? `<div><b>${esc(tr(ctx, 'locStyle'))}:</b> ${styleBadge}</div>` : '';
    const coversHtml = a.meta.overlappedElements?.length
      ? `<div><b>${esc(tr(ctx, 'cardCovers'))} (${a.meta.overlappedElements.length}):</b> ${a.meta.overlappedElements.map(o => `<code>${esc(o.tag)}${o.classes.length ? '.' + esc(o.classes[0]) : ''}</code>`).join(', ')}</div>`
      : '';
    return `
      <details class="rr-card-dev">
        <summary>${esc(tr(ctx, 'cardDevSummary'))}</summary>
        <div class="rr-dev-kv">
          <div><b>${esc(tr(ctx, 'locSection'))}:</b> <code>${esc(a.meta.section)}</code></div>
          <div><b>${esc(tr(ctx, 'cardElement'))}:</b> <code>&lt;${esc(a.meta.tag)}&gt;</code> ${clsHtml}</div>
          <div><b>${esc(tr(ctx, 'cardSelector'))}:</b> <code>${esc(a.meta.cssSelector)}</code></div>
          ${styleHtml}
          ${a.meta.textSnippet ? `<div><b>${esc(tr(ctx, 'locText'))}:</b> "${esc(a.meta.textSnippet)}"</div>` : ''}
          ${coversHtml}
          <div><b>${esc(tr(ctx, 'cardViewport'))}:</b> ${esc(formatViewportDisplay(a))} · <b>${esc(tr(ctx, 'cardBy'))}:</b> ${esc(a.author)}</div>
        </div>
      </details>
    `;
  }

  function renderCardBadgesHtml(ctx, a) {
    const similarHtml = a.applyToSimilar && a.meta?.similarElements?.length
      ? `<div class="rr-card-similar">&#9745; ${esc(tr(ctx, 'cardSimilarBadge', a.meta.similarElements.length))}</div>`
      : '';
    const hoverHtml = a.hoverState?.frozen
      ? `<div class="rr-card-hover">&#10052; ${esc(tr(ctx, 'cardFrozen'))}: ${esc(a.hoverState.label)}</div>`
      : '';
    return similarHtml + hoverHtml;
  }

  function renderSidebarCard(ctx, a) {
    const cat = findCategory(ctx, a.category);
    const prio = PRIORITIES.find(p => p.id === a.priority) || PRIORITIES[1];
    const verShort = pickField(ctx, getVersionObj(ctx, a.version), 'short', 'shortZh') || a.version;
    const safeId = esc(a.id);
    const isResolved = a.status === 'resolved';
    const hideResolve = Boolean(ctx.config?.ui?.hideResolveAction);
    return `
      <article class="rr-card${ctx.state.selectedId === a.id ? ' is-selected' : ''}${isResolved ? ' is-resolved' : ''}" data-ann-id="${safeId}">
        <div class="rr-card-top">
          <span class="rr-num-dot" style="background:${isResolved ? '#16a34a' : '#e11d48'}">#${esc(a.num)}</span>
          <span class="rr-pill-ver">${esc(verShort)}</span>
          <span class="rr-pill-kind">${esc(resolveKindLabel(ctx, a.type))}</span>
          <span class="rr-pill-cat" style="color:${cat.color};border-color:${cat.color}40;background:${cat.color}12">${esc(pickField(ctx, cat, 'label', 'labelZh'))}</span>
          <span class="rr-pill-prio" style="color:${prio.color}">${esc(pickField(ctx, prio, 'label', 'labelZh'))}</span>
        </div>
        <div class="rr-card-comment">${esc(a.comment)}</div>
        ${renderCardArrowRouteHtml(ctx, a)}
        ${renderCardRewriteHtml(ctx, a)}
        ${renderCardAttachmentsHtml(a)}
        ${renderCardBadgesHtml(ctx, a)}
        ${renderCardDevDetailsHtml(ctx, a)}
        <div class="rr-card-actions">
          <button type="button" class="rr-act rr-act-primary" data-act="locate" data-id="${safeId}">&#8982; ${esc(tr(ctx, 'actLocate'))}</button>
          <button type="button" class="rr-act" data-act="copy-sel" data-id="${safeId}">${esc(tr(ctx, 'actCopySel'))}</button>
          <button type="button" class="rr-act" data-act="edit" data-id="${safeId}">${esc(tr(ctx, 'actEdit'))}</button>
          ${hideResolve ? '' : `<button type="button" class="rr-act" data-act="toggle" data-id="${safeId}">${esc(isResolved ? tr(ctx, 'actReopen') : tr(ctx, 'actResolve'))}</button>`}
          <button type="button" class="rr-act rr-act-del" data-act="del" data-id="${safeId}">&times;</button>
        </div>
      </article>
    `;
  }

  function handleCardAction(ctx, act, id) {
    const ann = ctx.state.annotations.find(x => x.id === id);
    if (!ann) return;
    if (act === 'locate') locateAnnotation(ctx, id);
    else if (act === 'edit') openComposer(ctx, null, ann);
    else if (act === 'copy-sel') copyText(ctx, ann.meta.cssSelector || '', tr(ctx, 'tSelCopied'));
    else if (act === 'toggle') {
      ann.status = ann.status === 'resolved' ? 'open' : 'resolved';
      markDirty(ctx, true);
      persistLocal(ctx);
      renderSidebar(ctx);
      renderMarkers(ctx);
      notifyBridgeChange(ctx, 'toggle');
    } else if (act === 'del') {
      ctx.state.annotations = ctx.state.annotations.filter(x => x.id !== id);
      if (ctx.state.selectedId === id) ctx.state.selectedId = null;
      markDirty(ctx, true);
      persistLocal(ctx);
      renderSidebar(ctx);
      renderMarkers(ctx);
      notifyBridgeChange(ctx, 'delete');
      showToast(ctx, tr(ctx, 'tDeleted', ann.num), 'info');
    }
  }

  function renderSidebar(ctx) {
    const listEl = ctx.ui.sidebarListEl;
    if (!listEl) return;
    const total = ctx.state.annotations.length;
    const openCount = ctx.state.annotations.filter(a => a.status !== 'resolved').length;
    if (ctx.ui.countBadgeEl) ctx.ui.countBadgeEl.textContent = `${openCount}/${total}`;
    if (ctx.ui.topCountEl) ctx.ui.topCountEl.textContent = String(total);
    if (ctx.ui.edgeCountEl) ctx.ui.edgeCountEl.textContent = String(total);
    updateChromeRestorePill(ctx);

    const filtered = ctx.state.annotations.filter(a =>
      (ctx.state.filterVersion === 'all' || a.version === ctx.state.filterVersion) &&
      (ctx.state.filterStatus === 'all' || a.status === ctx.state.filterStatus)
    );
    if (!filtered.length) {
      listEl.innerHTML = `<div class="rr-empty"><div class="rr-empty-ico">&#9998;</div><strong>${esc(tr(ctx, 'emptyTitle'))}</strong><p>${tr(ctx, 'emptyBody')}</p><p class="rr-empty-tip">${tr(ctx, 'emptyTip')}</p></div>`;
      return;
    }
    listEl.innerHTML = filtered.map(a => renderSidebarCard(ctx, a)).join('');
    listEl.querySelectorAll('[data-act]').forEach(btn => {
      btn.addEventListener('click', (e) => { e.stopPropagation(); handleCardAction(ctx, btn.dataset.act, btn.dataset.id); });
    });
    listEl.querySelectorAll('.rr-card').forEach(card => {
      card.addEventListener('click', (e) => {
        if (!e.target.closest('summary, button, details')) locateAnnotation(ctx, card.dataset.annId);
      });
    });
  }

  /* ------------------------------------------------------------------------
   * Version Loader (Defense-in-Depth srcdoc Navigation & Nesting Guard)
   * ------------------------------------------------------------------------ */
  const SRCDOC_EARLY_GUARD_JS = [
    '(function(){',
    '  if (window.__rrEarlyGuard) return;',
    '  window.__rrEarlyGuard = true;',
    '  function toEl(t){ return t && (t.nodeType === 1 ? t : t.parentElement); }',
    '  function isAnnotMode(){ var b = document.body; return Boolean(b && (b.classList.contains("rr-mode-pin") || b.classList.contains("rr-mode-box") || b.classList.contains("rr-mode-arrow"))); }',
    '  function notifyParent(msg){ try { if (window.parent && window.parent !== window) window.parent.postMessage(msg, "*"); } catch(_){} }',
    '  function scrollHash(raw){',
    '    var id = raw.charAt(0) === "#" ? raw.slice(1) : raw;',
    '    var el = null;',
    '    if (id) {',
    '      var dec = id;',
    '      try { dec = decodeURIComponent(id); } catch(_){}',
    '      el = document.getElementById(dec) || document.getElementById(id);',
    '      if (!el && window.CSS && CSS.escape) {',
    '        try { el = document.querySelector("[name=\\"" + CSS.escape(dec) + "\\"]"); } catch(_){}',
    '      }',
    '    }',
    '    if (el) { el.scrollIntoView({ behavior: "smooth", block: "start" }); return true; }',
    '    if (!id || id.toLowerCase() === "top") {',
    '      var se = document.scrollingElement || document.documentElement;',
    '      if (se && se.scrollTo) se.scrollTo({ top: 0, behavior: "smooth" }); else window.scrollTo({ top: 0, behavior: "smooth" });',
    '      return true;',
    '    }',
    '    return false;',
    '  }',
    '  document.addEventListener("click", function(e){',
    '    if (isAnnotMode()) return;',
    '    var el = toEl(e.target);',
    '    if (!el || !el.closest) return;',
    '    if (el.closest(".rr-marker-pin, .rr-marker-box-badge, .rr-marker-box, .rr-marker-arrow-badge")) return;',
    '    var link = el.closest("a[href], area[href]");',
    '    if (!link) return;',
    '    var href = (link.getAttribute("href") || "").trim();',
    '    if (href === "" || href.charAt(0) === "#") {',
    '      e.preventDefault();',
    '      e.__rrNavHandled = true;',
    '      scrollHash(href);',
    '      return;',
    '    }',
    '    if (/^(?:mailto:|tel:)/i.test(href)) return;',
    '    if (/^https?:\\/\\//i.test(href) && (e.ctrlKey || e.metaKey || e.shiftKey)) return;',
    '    e.preventDefault();',
    '    e.__rrNavHandled = true;',
    '    notifyParent({ type: "rr-link-guard", href: href });',
    '  }, true);',
    '  document.addEventListener("auxclick", function(e){',
    '    if (e.button !== 1) return;',
    '    var el = toEl(e.target);',
    '    var link = el && el.closest ? el.closest("a[href], area[href]") : null;',
    '    if (!link) return;',
    '    var href = (link.getAttribute("href") || "").trim();',
    '    if (!/^https?:\\/\\//i.test(href)) e.preventDefault();',
    '  }, true);',
    '  document.addEventListener("submit", function(e){',
    '    e.preventDefault();',
    '    var form = e.target;',
    '    var act = (form && form.getAttribute && form.getAttribute("action")) || "form submit";',
    '    notifyParent({ type: "rr-link-guard", href: act });',
    '  }, true);',
    '  ["pushState", "replaceState"].forEach(function(fn){',
    '    try {',
    '      var orig = history[fn];',
    '      if (typeof orig !== "function") return;',
    '      history[fn] = function(st, title, url){',
    '        try { return orig.apply(history, arguments); }',
    '        catch (err) {',
    '          if (typeof url === "string" && url.charAt(0) === "#") {',
    '            try { return orig.call(history, st, title, "about:srcdoc" + url); } catch(_){}',
    '          }',
    '          try { return orig.call(history, st, title); } catch(_){}',
    '        }',
    '      };',
    '    } catch(_){}',
    '  });',
    '  document.addEventListener("DOMContentLoaded", function(){ notifyParent({ type: "rr-stage-ready" }); });',
    '  window.addEventListener("pageshow", function(){ notifyParent({ type: "rr-stage-ready" }); });',
    '})();'
  ].join('\n');

  function prepareSrcdocHtml(rawHtml) {
    let html = String(rawHtml || '');
    html = html.replace(/<meta\b[^>]*\bhttp-equiv\s*=\s*(?:"refresh"|'refresh'|refresh(?=\s|\/|>))[^>]*>/gi, '<!-- rr-blocked-meta-refresh -->');
    html = html.replace(/<base\b[^>]*>/gi, (tag) => {
      const cleaned = tag
        .replace(/\s+\btarget\s*=\s*(?:"_(?:top|parent)"|'_(?:top|parent)'|_(?:top|parent))/gi, '')
        .replace(/\s+\bhref\s*=\s*(?:""|'')/gi, '');
      return /\b(?:href|target)\s*=/i.test(cleaned) ? cleaned : '';
    });
    const useSrcdocBase = window.location.protocol === 'file:' && !/<base\b[^>]*\bhref\s*=/i.test(html);
    const baseTag = useSrcdocBase ? '<base data-rr-srcdoc-base="1" href="about:srcdoc">' : '';
    const inject = `${baseTag}<script data-rr-early-guard="1">\n${SRCDOC_EARLY_GUARD_JS}\n<` + '/script>';
    if (/<head(?:\s[^>]*)?>/i.test(html)) {
      return html.replace(/<head(?:\s[^>]*)?>/i, (m) => `${m}\n${inject}`);
    }
    if (/<html(?:\s[^>]*)?>/i.test(html)) {
      return html.replace(/<html(?:\s[^>]*)?>/i, (m) => `${m}\n<head>${inject}</head>`);
    }
    return `${inject}\n${html}`;
  }

  function recoverPaneFrame(ctx, pane, targetHash) {
    const now = Date.now();
    const cleanHash = typeof targetHash === 'string' ? targetHash.trim() : '';
    if (pane.recoveringSeq && pane.recoveringSeq === pane.loadSeq && (now - (pane.recoverStartedAt || 0)) < 450) {
      if (cleanHash && !pane.pendingRecoverHash) pane.pendingRecoverHash = cleanHash;
      return;
    }
    pane.nestRecoverTimes = (pane.nestRecoverTimes || []).filter(t => now - t < 3000);
    if (pane.nestRecoverTimes.length >= 4) return;
    pane.nestRecoverTimes.push(now);
    pane.recoverStartedAt = now;
    pane.pendingRecoverHash = cleanHash;
    loadPaneVersion(ctx, pane, ctx.state.version, () => {
      const h = pane.pendingRecoverHash;
      pane.pendingRecoverHash = '';
      pane.recoveringSeq = 0;
      if (h && pane.doc) scrollIframeToHash(pane.doc, h);
    });
    pane.recoveringSeq = pane.loadSeq;
  }

  function isInitialBlankDoc(doc, href) {
    return href === 'about:blank'
      && Boolean(doc.body)
      && doc.body.childNodes.length === 0
      && !doc.getElementById('rrStageFrame');
  }

  function attachPaneNestGuard(ctx, pane) {
    const frame = pane?.frame;
    if (!frame || frame.__rrNestGuard) return;
    frame.__rrNestGuard = true;
    frame.name = pane.frameName;

    frame.addEventListener('load', () => {
      let d = null;
      let href = '';
      let crossOrigin = false;
      try {
        d = frame.contentDocument;
        if (!d) crossOrigin = true;
        else href = String(d.location?.href || '');
      } catch (_) {
        crossOrigin = true;
      }

      if (pane.expectSrcdoc) {
        if (crossOrigin) {
          recoverPaneFrame(ctx, pane, '');
          return;
        }
        if (isInitialBlankDoc(d, href)) return;
        if (!href.startsWith('about:srcdoc') || d.getElementById('rrStageFrame')) {
          recoverPaneFrame(ctx, pane, '');
          return;
        }
        wirePaneDocument(ctx, pane);
      } else if (!crossOrigin && d && d.getElementById('rrStageFrame')) {
        recoverPaneFrame(ctx, pane, '');
      }
    });

    window.addEventListener('message', (e) => {
      if (!e || e.source !== frame.contentWindow) return;
      const data = e.data;
      if (!data || typeof data !== 'object') return;
      if (data.type === 'rr-studio-nested-guard' || data.type === 'rr-studio-nested-probe') {
        recoverPaneFrame(ctx, pane, data.hash || '');
      } else if (data.type === 'rr-stage-ready') {
        wirePaneDocument(ctx, pane);
      } else if (data.type === 'rr-link-guard') {
        showToast(ctx, tr(ctx, 'tLinkGuard', String(data.href || '')), 'info');
      }
    });
  }

  function loadPaneVersion(ctx, pane, verId, onReady) {
    const frame = pane?.frame;
    if (!frame) {
      if (typeof onReady === 'function') onReady();
      return;
    }
    const ver = getVersionObj(ctx, verId);
    frame.name = pane.frameName;
    attachPaneNestGuard(ctx, pane);
    if (pane.activeLoadHandler) {
      frame.removeEventListener('load', pane.activeLoadHandler);
      pane.activeLoadHandler = null;
    }

    const tpl = document.getElementById('ron-version-src-' + verId);
    pane.expectSrcdoc = Boolean(tpl);
    pane.loadedVersion = verId;
    pane.lastScrollY = 0;
    pane.downScrollAccum = 0;

    const seq = ++pane.loadSeq;
    const handleLoad = () => {
      if (seq !== pane.loadSeq) return;
      if (pane.expectSrcdoc) {
        try {
          const d = frame.contentDocument;
          const href = String(d?.location?.href || '');
          if (d && isInitialBlankDoc(d, href)) return;
          if (!d || !href.startsWith('about:srcdoc')) return;
        } catch (_) {
          return;
        }
      }
      frame.removeEventListener('load', handleLoad);
      if (pane.activeLoadHandler === handleLoad) pane.activeLoadHandler = null;
      wirePaneDocument(ctx, pane);
      if (typeof onReady === 'function') setTimeout(onReady, 80);
    };
    pane.activeLoadHandler = handleLoad;
    frame.addEventListener('load', handleLoad);

    if (tpl) {
      frame.removeAttribute('src');
      const hydrated = hydrateHtmlWithAssets(decodeBase64Utf8(tpl.textContent.trim()), ctx.assetMap);
      frame.srcdoc = prepareSrcdocHtml(hydrated);
    } else if (ver.src) {
      frame.removeAttribute('srcdoc');
      frame.src = ver.src;
    }
  }

  function loadVersion(ctx, verId, onReady) {
    cancelDelayedFreeze(ctx, false);
    cancelAllDrags(ctx);
    clearSimilarFlash(ctx.panes?.primary?.doc, ctx);
    clearSimilarFlash(ctx.panes?.mobile?.doc, ctx);
    ctx.state.version = verId;
    unfreezeHover(ctx, true);
    const ver = getVersionObj(ctx, verId);

    ctx.ui.versionTabsEl?.querySelectorAll('[data-ver]').forEach(b => {
      const active = b.dataset.ver === verId;
      b.classList.toggle('is-active', active);
      b.setAttribute('aria-selected', active ? 'true' : 'false');
      if (active) {
        try { b.scrollIntoView({ behavior: 'smooth', inline: 'nearest', block: 'nearest' }); } catch (_) {}
      }
    });
    updateVersionBarCounter(ctx);
    updateChromeRestorePill(ctx);
    renderVersionDescription(ctx, ver);
    requestAnimationFrame(() => updateVersionTabsOverflow(ctx));

    if (ctx.state.viewport === 'split' && ctx.panes.mobile.frame) {
      let pending = 2;
      const doneOne = () => {
        if (--pending === 0 && typeof onReady === 'function') onReady();
      };
      loadPaneVersion(ctx, ctx.panes.primary, verId, doneOne);
      loadPaneVersion(ctx, ctx.panes.mobile, verId, doneOne);
    } else {
      ctx.panes.mobile.loadedVersion = null;
      loadPaneVersion(ctx, ctx.panes.primary, verId, onReady);
    }
  }

  /* ------------------------------------------------------------------------
   * Save Annotated HTML / Export Markdown & JSON
   * ------------------------------------------------------------------------ */
  function resetClonedStageFrames(clone) {
    for (const [fid, fname] of [['#rrStageFrame', 'rrStageFrame'], ['#rrStageFrameMobile', 'rrStageFrameMobile']]) {
      const cf = clone.querySelector(fid);
      if (!cf) continue;
      cf.removeAttribute('srcdoc');
      cf.setAttribute('src', 'about:blank');
      cf.setAttribute('name', fname);
    }
    clone.querySelector('#rrStagePanes')?.classList.remove('is-split');
    clone.querySelector('#rrSyncScrollWrap')?.classList.remove('is-show');
    const clonedWrap = clone.querySelector('#rrFrameWrap');
    clonedWrap?.style.removeProperty('width');
    clonedWrap?.classList.remove('is-sized');
  }

  function stripClonedUiState(clone, ctx) {
    clone.querySelectorAll('[data-rr-mode]').forEach(b => b.classList.toggle('is-active', b.getAttribute('data-rr-mode') === 'browse'));
    clone.querySelectorAll('[data-rr-vp]').forEach(b => b.classList.toggle('is-active', b.getAttribute('data-rr-vp') === '100%'));
    clone.querySelector('#rrBtnFreeze')?.classList.remove('is-frozen');
    clone.querySelector('#rrBtnSaveHtml')?.classList.remove('is-dirty');
    const clonedList = clone.querySelector('#rrSidebarList');
    if (clonedList) clonedList.innerHTML = '';
    const clonedOverall = clone.querySelector('#rrOverallNote');
    if (clonedOverall) clonedOverall.textContent = ctx.state.overallNote || '';
    const clonedToast = clone.querySelector('#rrToast');
    if (clonedToast) clonedToast.textContent = '';
    clone.querySelectorAll('.is-open, .is-show').forEach(el => el.classList.remove('is-open', 'is-show'));
    clone.querySelector('#rrChromeWrap')?.classList.remove('is-collapsed');
    clone.querySelector('#rrChromeRestorePill')?.classList.remove('is-visible');
    clone.querySelector('#rrTopRevealStrip')?.classList.remove('is-active');
    const clonedMm = clone.querySelector('#rrMinimap');
    if (clonedMm) clonedMm.setAttribute('hidden', '');
    clone.querySelectorAll('[data-rr-bridge-script]').forEach(el => el.remove());
    const clonedSync = clone.querySelector('#rrSyncStatus');
    if (clonedSync) { clonedSync.textContent = ''; clonedSync.classList.remove('is-visible'); }
  }

  function buildCleanSavedHtml(ctx) {
    const clone = document.documentElement.cloneNode(true);
    clone.style.removeProperty('display');
    resetClonedStageFrames(clone);
    stripClonedUiState(clone, ctx);
    const clonedCfgEl = clone.querySelector('#ron-studio-config');
    if (clonedCfgEl) {
      const cfgCopy = safeJsonParse(clonedCfgEl.textContent || '{}', {});
      if (cfgCopy && typeof cfgCopy === 'object') {
        delete cfgCopy.ui;
        clonedCfgEl.textContent = JSON.stringify(cfgCopy, null, 2).replace(/</g, '\\u003c');
      }
    }

    let payloadEl = clone.querySelector('#ron-review-payload');
    if (!payloadEl) {
      payloadEl = document.createElement('script');
      payloadEl.id = 'ron-review-payload';
      payloadEl.type = 'application/json';
      clone.querySelector('body').appendChild(payloadEl);
    }
    const payload = buildPayloadObject(ctx);
    payloadEl.textContent = JSON.stringify(payload, null, 2).replace(/</g, '\\u003c');
    return '<!doctype html>\n' + clone.outerHTML;
  }

  /* ------------------------------------------------------------------------
   * Annotated Screenshot Export (Host Bridge Hook + Offline SVG Canvas)
   * ------------------------------------------------------------------------ */
  function collectInlineCssText(doc) {
    const chunks = [];
    for (const sheet of Array.from(doc.styleSheets)) {
      try {
        if (!sheet.cssRules) continue;
        chunks.push(Array.from(sheet.cssRules).map(r => r.cssText).join('\n'));
      } catch (_) { /* ignore cross-origin sheet */ }
    }
    return chunks.join('\n');
  }

  function buildSerializedViewportSvg(doc, win, width, height) {
    const clone = doc.documentElement.cloneNode(true);
    clone.querySelectorAll('script, base[data-rr-srcdoc-base], #rr-iframe-overlay, #rr-ruler-layer, #rr-hover-box, #rr-hover-tag, #rr-drag-rect, #rr-drag-svg, .rr-locate-flash, .rr-similar-flash')
      .forEach(n => n.remove());
    const styleEl = doc.createElement('style');
    styleEl.textContent = collectInlineCssText(doc);
    clone.querySelector('head')?.appendChild(styleEl);
    const bodyEl = clone.querySelector('body');
    if (bodyEl) {
      bodyEl.style.transform = `translate(${-win.scrollX}px, ${-win.scrollY}px)`;
      bodyEl.style.transformOrigin = 'top left';
    }
    const xhtml = new XMLSerializer().serializeToString(clone);
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">`
      + `<foreignObject x="0" y="0" width="100%" height="100%">${xhtml}</foreignObject></svg>`;
  }

  function drawCanvasBoxMarker(c2d, win, ann, targetEl, color) {
    const anchored = targetEl && isElementVisible(targetEl, win) && typeof ann.anchor.offX === 'number';
    const r = anchored ? targetEl.getBoundingClientRect() : null;
    const left = anchored ? r.left + ann.anchor.offX : ann.anchor.pageX - win.scrollX;
    const top = anchored ? r.top + ann.anchor.offY : ann.anchor.pageY - win.scrollY;
    c2d.fillStyle = 'rgba(225, 29, 72, 0.14)';
    c2d.strokeStyle = color;
    c2d.lineWidth = 2.5;
    c2d.fillRect(left, top, ann.anchor.width, ann.anchor.height);
    c2d.strokeRect(left, top, ann.anchor.width, ann.anchor.height);
    c2d.fillStyle = color;
    c2d.fillRect(left, Math.max(0, top - 20), 42, 20);
    c2d.fillStyle = '#ffffff';
    c2d.font = 'bold 12px Inter, sans-serif';
    c2d.fillText(`#${ann.num}`, left + 7, Math.max(14, top - 6));
  }

  function drawCanvasPinMarker(c2d, win, ann, targetEl, color) {
    const anchored = targetEl && isElementVisible(targetEl, win) && typeof ann.anchor.relX === 'number';
    const r = anchored ? targetEl.getBoundingClientRect() : null;
    const x = anchored ? r.left + r.width * ann.anchor.relX : ann.anchor.pageX - win.scrollX;
    const y = anchored ? r.top + r.height * ann.anchor.relY : ann.anchor.pageY - win.scrollY;
    c2d.beginPath();
    c2d.arc(x, y, 13, 0, Math.PI * 2);
    c2d.fillStyle = color;
    c2d.fill();
    c2d.lineWidth = 2;
    c2d.strokeStyle = '#ffffff';
    c2d.stroke();
    c2d.fillStyle = '#ffffff';
    c2d.font = 'bold 11px Inter, sans-serif';
    c2d.textAlign = 'center';
    c2d.textBaseline = 'middle';
    c2d.fillText(String(ann.num), x, y + 0.5);
    c2d.textAlign = 'start';
    c2d.textBaseline = 'alphabetic';
  }

  function drawCanvasArrowMarker(c2d, doc, win, ann, color) {
    const p1 = resolvePointAnchor(doc, win, ann.meta, ann.startAnchor || ann.anchor);
    const p2 = resolvePointAnchor(doc, win, ann.targetMeta, ann.endAnchor || ann.anchor);
    c2d.strokeStyle = '#ffffff';
    c2d.lineWidth = 5;
    c2d.lineCap = 'round';
    c2d.beginPath();
    c2d.moveTo(p1.x, p1.y);
    c2d.lineTo(p2.x, p2.y);
    c2d.stroke();
    c2d.strokeStyle = color;
    c2d.lineWidth = 2.8;
    c2d.beginPath();
    c2d.moveTo(p1.x, p1.y);
    c2d.lineTo(p2.x, p2.y);
    c2d.stroke();
    drawMarkupArrowHead(c2d, p1.x, p1.y, p2.x, p2.y, 11);
    const mx = (p1.x + p2.x) / 2;
    const my = (p1.y + p2.y) / 2;
    c2d.fillStyle = color;
    c2d.fillRect(mx - 18, my - 10, 36, 20);
    c2d.fillStyle = '#ffffff';
    c2d.font = 'bold 11px Inter, sans-serif';
    c2d.textAlign = 'center';
    c2d.textBaseline = 'middle';
    c2d.fillText(`#${ann.num}`, mx, my);
    c2d.textAlign = 'start';
    c2d.textBaseline = 'alphabetic';
  }

  function drawOverlayMarkersOnCanvas(c2d, doc, win, anns, scale) {
    c2d.save();
    c2d.scale(scale, scale);
    for (const ann of anns) {
      const targetEl = resolveElementWithFallback(doc, ann.meta).el;
      const color = ann.status === 'resolved' ? '#16a34a' : '#e11d48';
      if (ann.type === 'box') drawCanvasBoxMarker(c2d, win, ann, targetEl, color);
      else if (ann.type === 'arrow') drawCanvasArrowMarker(c2d, doc, win, ann, color);
      else drawCanvasPinMarker(c2d, win, ann, targetEl, color);
    }
    c2d.restore();
  }

  function renderCanvasPngToDownload(ctx, img, doc, win, width, height) {
    const scale = 1.5;
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    const c2d = canvas.getContext('2d');
    c2d.fillStyle = '#ffffff';
    c2d.fillRect(0, 0, canvas.width, canvas.height);
    c2d.drawImage(img, 0, 0, canvas.width, canvas.height);
    const curAnns = ctx.state.annotations.filter(a => a.version === ctx.state.version);
    drawOverlayMarkersOnCanvas(c2d, doc, win, curAnns, scale);
    canvas.toBlob((blob) => {
      if (ctx.ui.shotBtn) ctx.ui.shotBtn.disabled = false;
      if (!blob) { showToast(ctx, tr(ctx, 'tShotCrossOrigin'), 'warn'); return; }
      const baseSlug = sanitizeFilenamePart(ctx.config.filePrefix || 'Page-Review', 'Page-Review');
      const fname = `${baseSlug}_${sanitizeFilenamePart(ctx.state.version, 'V1')}_Annotated_${new Date().toISOString().slice(0, 10)}.png`;
      triggerDownload(blob, 'image/png', fname);
      showToast(ctx, curAnns.length ? tr(ctx, 'tShotDone', fname) : tr(ctx, 'tShotNoAnns'), 'ok');
    }, 'image/png');
  }

  function exportAnnotatedScreenshot(ctx) {
    const bridge = window.RON_REVIEW_BRIDGE;
    if (bridge && typeof bridge.exportScreenshots === 'function') {
      bridge.exportScreenshots(buildPayloadObject(ctx));
      return;
    }
    const pane = getActivePane(ctx);
    ensurePaneWired(ctx, pane);
    const { doc, win } = pane;
    if (!doc || !win) { showToast(ctx, tr(ctx, 'tIframeBlocked'), 'warn'); return; }
    if (ctx.ui.shotBtn) ctx.ui.shotBtn.disabled = true;
    showToast(ctx, tr(ctx, 'tShotBusy'), 'info');

    const width = Math.max(320, win.innerWidth || 1280);
    const height = Math.max(320, win.innerHeight || 800);
    const img = new Image();
    img.onload = () => {
      try {
        renderCanvasPngToDownload(ctx, img, doc, win, width, height);
      } catch (_) {
        if (ctx.ui.shotBtn) ctx.ui.shotBtn.disabled = false;
        showToast(ctx, tr(ctx, 'tShotCrossOrigin'), 'warn');
      }
    };
    img.onerror = () => {
      if (ctx.ui.shotBtn) ctx.ui.shotBtn.disabled = false;
      showToast(ctx, tr(ctx, 'tShotCrossOrigin'), 'warn');
    };
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(buildSerializedViewportSvg(doc, win, width, height));
  }

  async function saveViaFileSystemAccess(ctx, htmlText, suggestedName, forceSaveAs) {
    let handle = forceSaveAs ? null : ctx.savedFileHandle;
    const reused = Boolean(handle);
    if (!handle) {
      try {
        handle = await window.showSaveFilePicker({
          suggestedName,
          types: [{ description: 'HTML Review Studio', accept: { 'text/html': ['.html'] } }]
        });
      } catch (err) {
        return { status: err && err.name === 'AbortError' ? 'cancelled' : 'fallback' };
      }
    }
    try {
      const writable = await handle.createWritable();
      await writable.write(htmlText);
      await writable.close();
      ctx.savedFileHandle = handle;
      return { status: 'written', fileName: handle.name || suggestedName };
    } catch (err) {
      if (reused) ctx.savedFileHandle = null;
      return { status: err && err.name === 'AbortError' ? 'cancelled' : 'fallback' };
    }
  }

  function canUseFileSystemSave() {
    if (typeof window.showSaveFilePicker !== 'function' || window.RON_REVIEW_BRIDGE) return false;
    const isNative = /\[native code\]/.test(Function.prototype.toString.call(window.showSaveFilePicker));
    if (isNative && navigator.webdriver) return false;
    return true;
  }

  async function saveAnnotatedHtml(ctx, opts) {
    const safeName = sanitizeFilenamePart(ctx.state.reviewerName, 'Feedback');
    const baseSlug = sanitizeFilenamePart(ctx.config.filePrefix || 'Page-Review', 'Page-Review');
    const fileName = `${baseSlug}_${safeName}_${new Date().toISOString().slice(0, 10)}.html`;
    const htmlText = buildCleanSavedHtml(ctx);

    if (canUseFileSystemSave()) {
      const res = await saveViaFileSystemAccess(ctx, htmlText, fileName, Boolean(opts?.saveAs));
      if (res.status === 'cancelled') return false;
      if (res.status === 'written') {
        markDirty(ctx, false);
        showToast(ctx, tr(ctx, 'tSavedOverwrite', res.fileName, ctx.state.annotations.length), 'ok');
        return true;
      }
    }
    triggerDownload(htmlText, 'text/html;charset=utf-8', fileName);
    markDirty(ctx, false);
    showToast(ctx, tr(ctx, 'tSaved', fileName, ctx.state.annotations.length), 'ok');
    return true;
  }

  function formatVisualStyleMd(vs) {
    if (!vs || vs.contrastRatio === undefined) return '';
    const aa = vs.wcagPassAA ? 'AA PASS' : 'AA FAIL';
    return `${vs.color} on ${vs.backgroundColor} · ${vs.fontSize || ''} · contrast ${vs.contrastRatio}:1 (${aa})`;
  }

  function appendOverlappedBriefLines(lines, list) {
    if (!list?.length) return;
    lines.push(`- **Box Covered Elements (${list.length})**:`);
    for (const o of list) {
      const ovs = formatVisualStyleMd(o.visualStyle);
      const txtPart = o.text ? ` — "${o.text}"` : '';
      lines.push(`  - \`<${o.tag}>\` \`${o.selector}\`${txtPart}${ovs ? ` [${ovs}]` : ''}`);
    }
  }

  function appendOptionalBriefExtras(out, a) {
    if (a.suggestedText) {
      out.push('- **Before → After Rewrite**:');
      if (a.meta.textSnippet) out.push(`  - **Before**: "${a.meta.textSnippet}"`);
      out.push(`  - **After**: "${a.suggestedText}"`);
    }
    appendOverlappedBriefLines(out, a.meta.overlappedElements);
    if (a.applyToSimilar && a.meta.similarElements?.length) {
      out.push(`- **Apply to Similar Elements (${a.meta.similarElements.length} more)**: ${a.meta.similarElements.map(s => `\`${s.selector}\``).join(', ')}`);
    }
    if (a.attachments?.length) {
      out.push(`- **Reference Attachments (${a.attachments.length})**: ${a.attachments.map(at => `\`${at.rel_path || at.file || at.name}\``).join(', ')}`);
    }
  }

  function formatAnnotationBriefLines(a) {
    const kindText = a.type === 'box' ? 'Box Area' : (a.type === 'arrow' ? 'Arrow Pointer' : 'Pin');
    const out = [
      `## #${a.num} [${a.priority.toUpperCase()} · ${a.category.toUpperCase()}] ${a.versionLabel} (${kindText})`,
      `- **Feedback**: ${a.comment}`,
      `- **Status**: ${a.status} | **Viewport**: ${formatViewportDisplay(a)}`
    ];
    const vsText = formatVisualStyleMd(a.meta.visualStyle);
    if (vsText) out.push(`- **Visual Style & Contrast**: ${vsText}`);
    if (a.type === 'arrow' && a.targetMeta) {
      out.push(`- **Arrow Route**: \`<${a.meta.tag}>\` (\`${a.meta.cssSelector}\`) → \`<${a.targetMeta.tag}>\` (\`${a.targetMeta.cssSelector}\`, section: \`${a.targetMeta.section}\`)`);
    }
    if (a.hoverState?.frozen) {
      out.push(`- **Frozen Hover State**: ${a.hoverState.label} (\`${a.hoverState.triggerSelector || a.hoverState.panelSelector}\`)`);
    }
    const clsStr = a.meta.classes.length ? '`' + a.meta.classes.map(c => '.' + c).join(' ') + '`' : '(no class)';
    out.push(`- **Section**: \`${a.meta.section}\``);
    out.push(`- **Element & Classes**: \`<${a.meta.tag}>\` ${clsStr}`);
    out.push(`- **CSS Selector**: \`${a.meta.cssSelector}\``);
    if (a.meta.textSnippet) out.push(`- **Text Snippet**: "${a.meta.textSnippet}"`);
    appendOptionalBriefExtras(out, a);
    out.push('');
    return out;
  }

  function buildDevMarkdownBrief(ctx) {
    const openCnt = ctx.state.annotations.filter(a => a.status !== 'resolved').length;
    const note = (ctx.state.overallNote || '').trim();
    const lines = [
      `# ${ctx.config.projectTitle} — Review Feedback Brief`,
      `- **Reviewer**: ${ctx.state.reviewerName || 'Unspecified'}`,
      `- **Exported**: ${new Date().toISOString()}`,
      `- **Total Annotations**: ${ctx.state.annotations.length} (${openCnt} open)`,
      ''
    ];
    if (note) {
      lines.push('## Overall Page Note (Global)');
      note.split(/\r?\n/).forEach(ln => lines.push(`> ${ln}`));
      lines.push('');
    }
    for (const a of ctx.state.annotations) lines.push(...formatAnnotationBriefLines(a));
    return lines.join('\n');
  }

  function exportJson(ctx) {
    const payload = {
      schema: 'ron-review-kit/v1',
      projectTitle: ctx.config.projectTitle,
      exportedAt: new Date().toISOString(),
      reviewerName: ctx.state.reviewerName || 'Reviewer',
      overallNote: (ctx.state.overallNote || '').trim(),
      annotations: ctx.state.annotations
    };
    const baseSlug = sanitizeFilenamePart(ctx.config.filePrefix || 'Page-Review', 'Page-Review');
    triggerDownload(JSON.stringify(payload, null, 2), 'application/json', `${baseSlug}_Feedback_${new Date().toISOString().slice(0, 10)}.json`);
    showToast(ctx, tr(ctx, 'tExportJson'), 'ok');
  }

  /* ------------------------------------------------------------------------
   * Keyboard Shortcuts & Bilingual Language Switcher
   * ------------------------------------------------------------------------ */
  function handleEscapeKey(ctx) {
    if (ctx.ui.markupModal?.classList.contains('is-open')) { closeAttachmentMarkup(ctx); return; }
    if (ctx.ui.composerModal?.classList.contains('is-open')) { closeComposer(ctx, false); return; }
    if (ctx.ui.helpModal?.classList.contains('is-open')) { ctx.ui.helpModal.classList.remove('is-open'); return; }
    if (ctx.ui.matrixModal?.classList.contains('is-open')) { ctx.ui.matrixModal.classList.remove('is-open'); return; }
    if (cancelDelayedFreeze(ctx, true)) return;
    if (ctx.state.frozen) { unfreezeHover(ctx, false); return; }
    if (ctx.activeMinimapSession) { clearSimilarFlash(ctx.activeMinimapSession.doc, ctx); return; }
    if (ctx.state.mode !== 'browse') setMode(ctx, 'browse');
  }

  function isSaveShortcut(e) {
    return (e.ctrlKey || e.metaKey) && !e.altKey && (e.key || '').toLowerCase() === 's';
  }

  function isShortcutBlocked(ctx, e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return true;
    if (/input|textarea|select/i.test(e.target?.tagName || '') || e.target?.isContentEditable) return true;
    return Boolean(ctx.ui.composerModal?.classList.contains('is-open') || ctx.ui.markupModal?.classList.contains('is-open'));
  }

  function handleGlobalKeydown(ctx, e) {
    if (e.isComposing || e.__rrSyntheticVpReset) return;
    if (e.key === 'Alt') { setAltPressed(ctx, true); return; }
    if (isSaveShortcut(e)) {
      e.preventDefault();
      void saveAnnotatedHtml(ctx, { saveAs: Boolean(e.shiftKey) });
      return;
    }
    if (e.key === 'Escape') { handleEscapeKey(ctx); return; }
    if (isShortcutBlocked(ctx, e)) return;

    const actions = {
      v: () => setMode(ctx, 'browse'),
      p: () => setMode(ctx, 'pin'),
      b: () => setMode(ctx, 'box'),
      a: () => setMode(ctx, 'arrow'),
      c: () => setSidebarCollapsed(ctx, !ctx.state.sidebarCollapsed, true),
      h: () => setChromeCollapsed(ctx, !ctx.state.chromeCollapsed, 'manual'),
      f: () => { e.preventDefault(); freezeCurrentHover(ctx, true, false); }
    };
    const fn = actions[(e.key || '').toLowerCase()];
    if (fn) fn();
  }

  function updateVersionBarCounter(ctx) {
    const el = ctx.ui.versionCounterEl;
    if (!el) return;
    const versions = ctx.config.versions || [];
    const idx = Math.max(0, versions.findIndex(v => v.id === ctx.state.version));
    el.textContent = `${idx + 1} / ${versions.length}`;
  }

  function updateVersionTabsOverflow(ctx) {
    const el = ctx.ui.versionTabsEl;
    const shell = ctx.ui.vtabsShellEl;
    const prevBtn = ctx.ui.vtabPrevBtn;
    const nextBtn = ctx.ui.vtabNextBtn;
    if (!el) return;
    const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
    const hasOverflow = maxScroll > 4;
    const atLeft = el.scrollLeft <= 2;
    const atRight = el.scrollLeft >= maxScroll - 2;
    if (prevBtn) {
      prevBtn.hidden = !hasOverflow;
      prevBtn.disabled = atLeft;
    }
    if (nextBtn) {
      nextBtn.hidden = !hasOverflow;
      nextBtn.disabled = atRight;
    }
    if (shell) {
      shell.classList.toggle('has-left', hasOverflow && !atLeft);
      shell.classList.toggle('has-right', hasOverflow && !atRight);
    }
  }

  function bindVersionTabsScrolling(ctx) {
    const el = ctx.ui.versionTabsEl;
    if (!el || el.dataset.rrScrollBound === '1') return;
    el.dataset.rrScrollBound = '1';
    el.addEventListener('scroll', () => updateVersionTabsOverflow(ctx), { passive: true });
    el.addEventListener('wheel', (e) => {
      if (el.scrollWidth <= el.clientWidth + 4) return;
      if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
        e.preventDefault();
        el.scrollLeft += e.deltaY;
      }
    }, { passive: false });
    ctx.ui.vtabPrevBtn?.addEventListener('click', () => {
      el.scrollBy({ left: -Math.max(220, Math.round(el.clientWidth * 0.6)), behavior: 'smooth' });
    });
    ctx.ui.vtabNextBtn?.addEventListener('click', () => {
      el.scrollBy({ left: Math.max(220, Math.round(el.clientWidth * 0.6)), behavior: 'smooth' });
    });
    window.addEventListener('resize', () => updateVersionTabsOverflow(ctx), { passive: true });
  }

  function renderVersionTabsUI(ctx) {
    const el = ctx.ui.versionTabsEl;
    const bar = ctx.ui.versionBarEl;
    if (!el) return;
    const versions = ctx.config.versions || [];
    if (versions.length <= 1) {
      if (bar) bar.hidden = true;
      el.style.display = 'none';
      return;
    }
    if (bar) bar.hidden = false;
    el.style.display = '';
    el.innerHTML = versions.map(v => {
      const shortLbl = pickField(ctx, v, 'short', 'shortZh');
      const badgeLbl = pickField(ctx, v, 'badge', 'badgeZh');
      const fullLbl = pickField(ctx, v, 'label', 'labelZh');
      const fullDesc = pickField(ctx, v, 'desc', 'descZh');
      const tip = [fullLbl || shortLbl, badgeLbl, fullDesc].filter(Boolean).join(' · ');
      const active = v.id === ctx.state.version;
      return `<button type="button" class="rr-vtab${active ? ' is-active' : ''}" role="tab" aria-selected="${active ? 'true' : 'false'}" data-ver="${esc(v.id)}" title="${esc(tip)}"><span class="rr-vtab-lbl">${esc(shortLbl)}</span>${badgeLbl ? `<span class="rr-vbadge">${esc(badgeLbl)}</span>` : ''}</button>`;
    }).join('');
    el.querySelectorAll('[data-ver]').forEach(btn => {
      btn.addEventListener('click', () => loadVersion(ctx, btn.dataset.ver));
    });
    bindVersionTabsScrolling(ctx);
    updateVersionBarCounter(ctx);
    requestAnimationFrame(() => updateVersionTabsOverflow(ctx));
  }

  function updateStaticI18n(ctx) {
    document.querySelectorAll('[data-rr-lang]').forEach(b => b.classList.toggle('is-active', b.dataset.rrLang === ctx.state.lang));
    const titleText = pickField(ctx, ctx.config, 'projectTitle', 'projectTitleZh');
    const h1 = document.querySelector('.rr-title-block h1');
    if (h1) h1.textContent = titleText;
    document.title = titleText;

    document.querySelectorAll('[data-i18n]').forEach(el => {
      const val = tr(ctx, el.getAttribute('data-i18n'));
      if (typeof val === 'string') el.textContent = val;
    });
    const saveOverride = pickField(ctx, ctx.config?.ui, 'saveButtonLabel', 'saveButtonLabelZh');
    const saveSpan = ctx.ui.saveBtn?.querySelector('[data-i18n="saveHtml"]');
    if (saveOverride && saveSpan) saveSpan.textContent = saveOverride;
    if (ctx.ui.saveBtn && !saveOverride) ctx.ui.saveBtn.title = tr(ctx, 'tSaveBtnTip');
    if (ctx.ui.reviewerInput) ctx.ui.reviewerInput.placeholder = tr(ctx, 'namePlaceholder');
    if (ctx.ui.compText) ctx.ui.compText.placeholder = tr(ctx, 'feedbackPlaceholder');
    if (ctx.ui.compSuggestedText) ctx.ui.compSuggestedText.placeholder = tr(ctx, 'rewritePlaceholder');
    if (ctx.ui.overallInput) ctx.ui.overallInput.placeholder = tr(ctx, 'overallPlaceholder');
    renderOverallChips(ctx);
    populateCategorySelect(ctx);
  }

  function setOverallHint(ctx, text, tone) {
    const el = ctx.ui.overallHintEl;
    if (!el) return;
    el.textContent = text;
    if (tone) el.dataset.tone = tone;
    else delete el.dataset.tone;
  }

  function appendOverallChipText(ctx, snippet) {
    const ta = ctx.ui.overallInput;
    if (!ta || !snippet) return;
    const cur = (ta.value || '').trim();
    if (cur.includes(snippet)) { ta.focus(); return; }
    ta.value = cur ? `${cur}\n${snippet}` : snippet;
    ctx.state.overallNote = ta.value;
    markDirty(ctx, true);
    persistLocal(ctx);
    setOverallHint(ctx, tr(ctx, 'overallAutoSave'), 'ok');
    clearTimeout(ctx.overallSaveTimer);
    ctx.overallPendingSync = false;
    notifyBridgeChange(ctx, 'overall_note');
    ta.focus();
  }

  function renderOverallChips(ctx) {
    const box = ctx.ui.overallChipsEl;
    if (!box) return;
    const chips = Array.isArray(ctx.config?.overallPhrases) && ctx.config.overallPhrases.length
      ? ctx.config.overallPhrases
      : DEFAULT_OVERALL_CHIPS;
    box.innerHTML = chips.map((c, idx) => {
      const lbl = pickField(ctx, c, 'label', 'labelZh');
      return `<button type="button" class="rr-overall-chip" data-ochip="${idx}">${esc(lbl)}</button>`;
    }).join('');
    box.querySelectorAll('[data-ochip]').forEach(btn => {
      btn.addEventListener('click', () => {
        const item = chips[Number(btn.dataset.ochip)];
        if (item) appendOverallChipText(ctx, pickField(ctx, item, 'text', 'textZh'));
      });
    });
  }

  function syncOverallNoteValue(ctx, nextVal, force) {
    const clean = String(nextVal || '');
    ctx.state.overallNote = clean;
    const ta = ctx.ui.overallInput;
    if (ta && (force || document.activeElement !== ta)) ta.value = clean;
  }

  function bindOverallNoteControl(ctx) {
    const ta = ctx.ui.overallInput;
    if (!ta) return;
    ta.value = ctx.state.overallNote || '';
    const flushSync = () => {
      clearTimeout(ctx.overallSaveTimer);
      if (!ctx.overallPendingSync) return;
      ctx.overallPendingSync = false;
      setOverallHint(ctx, tr(ctx, 'overallAutoSave'), 'ok');
      notifyBridgeChange(ctx, 'overall_note');
    };
    ta.addEventListener('input', () => {
      ctx.state.overallNote = ta.value;
      ctx.overallPendingSync = true;
      markDirty(ctx, true);
      persistLocal(ctx);
      setOverallHint(ctx, tr(ctx, 'overallSaving'), 'saving');
      clearTimeout(ctx.overallSaveTimer);
      ctx.overallSaveTimer = setTimeout(flushSync, 650);
    });
    ta.addEventListener('blur', flushSync);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') flushSync();
    });
  }

  function applyLanguage(ctx, newLang, announce) {
    ctx.state.lang = newLang === 'zh' ? 'zh' : 'en';
    document.documentElement.lang = ctx.state.lang === 'zh' ? 'zh-CN' : 'en';
    persistLocal(ctx);
    updateStaticI18n(ctx);

    const fv = document.getElementById('rrFilterVersion');
    if (fv) {
      const prev = fv.value || 'all';
      fv.innerHTML = `<option value="all">${esc(tr(ctx, 'allVersions'))}</option>` +
        (ctx.config.versions || []).map(v => `<option value="${esc(v.id)}">${esc(pickField(ctx, v, 'short', 'shortZh'))}</option>`).join('');
      fv.value = prev;
    }
    const helpGrid = document.getElementById('rrHelpGrid');
    if (helpGrid) {
      helpGrid.innerHTML = tr(ctx, 'helpSteps').map(([n, t, b]) => `<div class="rr-help-step"><strong><span>${esc(n)}</span>${esc(t)}</strong>${b}</div>`).join('');
    }
    const matrixBody = document.getElementById('rrMatrixBody');
    if (matrixBody && (ctx.config.matrixHtml || ctx.config.matrixHtmlZh)) {
      matrixBody.innerHTML = ctx.state.lang === 'zh' && ctx.config.matrixHtmlZh ? ctx.config.matrixHtmlZh : (ctx.config.matrixHtml || '');
    }

    renderVersionTabsUI(ctx);
    renderVersionDescription(ctx, getVersionObj(ctx, ctx.state.version));
    updateFreezeBtnUI(ctx);
    updateAutoHideBtnUI(ctx);
    updateChromeRestorePill(ctx);
    if (ctx.activeMinimapSession) renderMinimap(ctx, ctx.activeMinimapSession);
    renderSidebar(ctx);
    renderMarkers(ctx);
    if (announce) showToast(ctx, tr(ctx, 'tLangSwitched'), 'info');
  }

  /* ------------------------------------------------------------------------
   * Studio Boot & Event Binding
   * ------------------------------------------------------------------------ */
  function createInitialAnnotations(embeddedPayload, projectKey, categories, disableLocalStorage) {
    const storedRaw = disableLocalStorage ? null : localStorage.getItem(projectKey + '_annotations');
    const storedList = storedRaw ? safeJsonParse(storedRaw, []) : [];
    const hasEmbedded = Boolean(embeddedPayload && (embeddedPayload.savedAt || embeddedPayload.annotations?.length));
    const rawList = hasEmbedded
      ? (Array.isArray(embeddedPayload.annotations) ? embeddedPayload.annotations : [])
      : (Array.isArray(storedList) ? storedList : []);
    return rawList.map((item, idx) => sanitizeAnnotation(item, idx + 1, categories)).filter(Boolean);
  }

  function bindImportJson(ctx) {
    const importFile = document.getElementById('rrImportInput');
    document.getElementById('rrBtnImportJson')?.addEventListener('click', () => importFile?.click());
    importFile?.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onerror = () => showToast(ctx, tr(ctx, 'tInvalidJson'), 'warn');
      reader.onload = () => {
        const data = safeJsonParse(reader.result, null);
        if (!data || !Array.isArray(data.annotations)) { showToast(ctx, tr(ctx, 'tInvalidJson'), 'warn'); return; }
        let maxNum = ctx.state.annotations.reduce((m, a) => Math.max(m, a.num || 0), 0);
        const existingIds = new Set(ctx.state.annotations.map(a => a.id));
        let added = 0;
        data.annotations.forEach(raw => {
          const clean = sanitizeAnnotation(raw, maxNum + 1, ctx.categories);
          if (!clean || existingIds.has(clean.id)) return;
          clean.num = ++maxNum;
          ctx.state.annotations.push(clean);
          existingIds.add(clean.id);
          added++;
        });
        const importedNote = String(data.overallNote || data.overall_note || '').trim();
        let mergedNote = false;
        if (importedNote && !(ctx.state.overallNote || '').includes(importedNote)) {
          const cur = (ctx.state.overallNote || '').trim();
          syncOverallNoteValue(ctx, cur ? `${cur}\n${importedNote}` : importedNote, true);
          mergedNote = true;
        }
        if (added > 0 || mergedNote) {
          markDirty(ctx, true);
          persistLocal(ctx);
          renderSidebar(ctx);
          renderMarkers(ctx);
          notifyBridgeChange(ctx, 'merge');
          showToast(ctx, tr(ctx, 'tMerged', added, file.name), 'ok');
        } else {
          showToast(ctx, tr(ctx, 'tMergedNone', file.name), 'info');
        }
      };
      reader.readAsText(file);
      importFile.value = '';
    });
  }

  function onClickId(id, handler) {
    const el = document.getElementById(id);
    if (el) el.addEventListener('click', handler);
  }

  function bindModalToggle(openBtnId, closeBtnId, modalEl) {
    if (!modalEl) return;
    onClickId(openBtnId, () => modalEl.classList.add('is-open'));
    onClickId(closeBtnId, () => modalEl.classList.remove('is-open'));
    modalEl.addEventListener('click', (e) => { if (e.target === modalEl) modalEl.classList.remove('is-open'); });
  }

  function bindComposerControls(ctx) {
    const { reviewerInput, compText, compForm, composerModal } = ctx.ui;
    if (reviewerInput) {
      reviewerInput.value = ctx.state.reviewerName;
      reviewerInput.addEventListener('input', () => {
        ctx.state.reviewerName = reviewerInput.value.trim();
        persistLocal(ctx);
      });
    }
    if (compText) {
      compText.addEventListener('keydown', (e) => {
        if (!(e.ctrlKey || e.metaKey) || e.key !== 'Enter') return;
        e.preventDefault();
        if (compForm?.requestSubmit) compForm.requestSubmit();
        else compForm?.dispatchEvent(new Event('submit', { cancelable: true }));
      });
    }
    if (compForm) compForm.addEventListener('submit', (e) => submitComposer(ctx, e));
    onClickId('rrCompCancel', () => closeComposer(ctx, true));
    if (composerModal) {
      composerModal.addEventListener('click', (e) => { if (e.target === composerModal) closeComposer(ctx, false); });
      composerModal.addEventListener('paste', (e) => {
        const items = e.clipboardData?.items;
        if (!items) return;
        const imgs = Array.from(items).filter(i => i.type && i.type.startsWith('image/')).map(i => i.getAsFile()).filter(Boolean);
        if (imgs.length) {
          e.preventDefault();
          void addAttachmentFiles(ctx, imgs);
        }
      });
    }
    onClickId('rrBtnLoadOriginal', () => loadOriginalIntoRewrite(ctx));
    onClickId('rrBtnClearRewrite', () => {
      if (ctx.ui.compSuggestedText) ctx.ui.compSuggestedText.value = '';
      ctx.ui.rewriteWrap?.classList.remove('is-show');
    });
    const attachInput = document.getElementById('rrAttachInput');
    onClickId('rrBtnAddAttach', () => attachInput?.click());
    attachInput?.addEventListener('change', (e) => {
      if (e.target.files?.length) void addAttachmentFiles(ctx, e.target.files);
      attachInput.value = '';
    });
    ctx.ui.similarCheckbox?.addEventListener('change', () => {
      const paneId = ctx.pendingDraft?.draft?.paneId || ctx.state.activePaneId;
      const pane = getPane(ctx, paneId);
      if (!ctx.ui.similarCheckbox.checked) {
        if (pane?.doc && !ctx.activeMinimapSession?.pinned) clearSimilarFlash(pane.doc, ctx);
        return;
      }
      if (!ctx.pendingSimilar?.length) return;
      const src = ctx.pendingDraft?.existingAnn || ctx.pendingDraft?.draft;
      const count = flashSimilarElements(pane?.doc, ctx.pendingSimilar, {
        ctx,
        primarySelector: src?.meta?.cssSelector,
        primaryMeta: src?.meta
      });
      if (count > 0) showToast(ctx, tr(ctx, 'tSimilarFlashed', count), 'info');
    });
  }

  function toggleMinimapPin(ctx) {
    const sess = ctx.activeMinimapSession;
    if (!sess) return;
    sess.pinned = !sess.pinned;
    updateMinimapPinUI(ctx, sess.pinned);
    if (sess.pinned) {
      clearTimeout(sess.flashTimer);
      clearTimeout(sess.minimapTimer);
      if (!sess.layer) spawnSimilarBoxes(sess.doc, sess.win, sess, -1);
      else {
        sess.layer.querySelectorAll('.rr-similar-flash').forEach(b => b.classList.add('is-pinned'));
        sess.fixedLayer?.querySelectorAll('.rr-similar-flash').forEach(b => b.classList.add('is-pinned'));
      }
      return;
    }
    sess.layer?.querySelectorAll('.rr-similar-flash').forEach(b => b.classList.remove('is-pinned'));
    sess.fixedLayer?.querySelectorAll('.rr-similar-flash').forEach(b => b.classList.remove('is-pinned'));
    sess.flashTimer = setTimeout(() => { if (!sess.pinned) clearSimilarBoxesOnly(sess); }, SIMILAR_FLASH_DURATION_MS);
    scheduleMinimapIdleHide(ctx, sess);
  }

  function bindToolbarControls(ctx) {
    document.querySelectorAll('[data-rr-lang]').forEach(b => b.addEventListener('click', () => applyLanguage(ctx, b.dataset.rrLang, true)));
    document.querySelectorAll('[data-rr-mode]').forEach(b => b.addEventListener('click', () => setMode(ctx, b.dataset.rrMode)));
    document.querySelectorAll('[data-rr-vp]').forEach(b => b.addEventListener('click', () => setViewport(ctx, b.dataset.rrVp)));
    ctx.ui.syncScrollToggle?.addEventListener('change', (e) => {
      ctx.state.syncScroll = Boolean(e.target.checked);
    });
    onClickId('rrBtnFreeze', () => freezeCurrentHover(ctx, true, true));
    onClickId('rrBtnFreeze3s', () => startDelayedFreeze(ctx, 3));
    onClickId('rrUnfreezeBannerBtn', () => unfreezeHover(ctx, false));
    onClickId('rrBtnScreenshot', () => exportAnnotatedScreenshot(ctx));
    onClickId('rrBtnSaveHtml', (e) => { void saveAnnotatedHtml(ctx, { saveAs: Boolean(e && e.shiftKey) }); });
    onClickId('rrBtnCopyBrief', () => copyText(ctx, buildDevMarkdownBrief(ctx), tr(ctx, 'tBriefCopied')));
    onClickId('rrBtnExportJson', () => exportJson(ctx));
    onClickId('rrBtnCollapseChrome', () => setChromeCollapsed(ctx, !ctx.state.chromeCollapsed, 'manual'));
    onClickId('rrBtnAutoHideChrome', () => setChromeAutoHide(ctx, !ctx.state.chromeAutoHide, true));
    onClickId('rrPillExpandBtn', () => setChromeCollapsed(ctx, false, 'manual'));
    ctx.ui.topRevealStripEl?.addEventListener('mouseenter', () => {
      if (ctx.state.chromeCollapsed) setChromeCollapsed(ctx, false, 'hover');
    });
    ctx.ui.minimapCloseBtn?.addEventListener('click', () => {
      if (ctx.activeMinimapSession) clearSimilarFlash(ctx.activeMinimapSession.doc, ctx);
      else if (ctx.ui.minimapEl) ctx.ui.minimapEl.hidden = true;
    });
    ctx.ui.minimapPinBtn?.addEventListener('click', () => toggleMinimapPin(ctx));
    bindImportJson(ctx);
  }

  function bindSidebarAndWindowControls(ctx) {
    const fv = document.getElementById('rrFilterVersion');
    const fs = document.getElementById('rrFilterStatus');
    if (fv) fv.addEventListener('change', (e) => { ctx.state.filterVersion = e.target.value; renderSidebar(ctx); });
    if (fs) fs.addEventListener('change', (e) => { ctx.state.filterStatus = e.target.value; renderSidebar(ctx); });
    onClickId('rrToggleSidebar', () => setSidebarCollapsed(ctx, !ctx.state.sidebarCollapsed, true));
    onClickId('rrSbCollapseBtn', () => setSidebarCollapsed(ctx, true, true));
    onClickId('rrEdgeTab', () => setSidebarCollapsed(ctx, false, true));

    bindModalToggle('rrBtnHelp', 'rrHelpClose', ctx.ui.helpModal);
    bindModalToggle('rrBtnMatrix', 'rrMatrixClose', ctx.ui.matrixModal);

    document.addEventListener('keydown', (e) => handleGlobalKeydown(ctx, e));
    document.addEventListener('keyup', (e) => { if (e.key === 'Alt') setAltPressed(ctx, false); });
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') setAltPressed(ctx, false); });
    window.addEventListener('mouseup', () => cancelAllDrags(ctx));
    window.addEventListener('blur', () => { cancelAllDrags(ctx); setAltPressed(ctx, false); });
    window.addEventListener('beforeunload', (e) => { if (ctx.state.isDirty) { e.preventDefault(); e.returnValue = ''; } });
  }

  function bindStudioControls(ctx) {
    bindComposerControls(ctx);
    bindMarkupControls(ctx);
    bindOverallNoteControl(ctx);
    bindToolbarControls(ctx);
    bindSidebarAndWindowControls(ctx);
  }

  function readStoredPref(projectKey, suffix, disableLs) {
    if (disableLs) return null;
    try { return localStorage.getItem(projectKey + suffix); } catch (_) { return null; }
  }

  function resolveInitialLang(config, embeddedPayload, projectKey, disableLs) {
    const raw = embeddedPayload?.lang || readStoredPref(projectKey, '_lang', disableLs) || config.defaultLang;
    return raw === 'zh' ? 'zh' : 'en';
  }

  function resolveInitialVersion(config, embeddedPayload) {
    const firstVer = config.versions?.[0]?.id || 'SINGLE';
    return embeddedPayload?.lastVersion || config.defaultVersion || firstVer;
  }

  function createInitialState(config, embeddedPayload, projectKey, categories) {
    const disableLs = Boolean(config?.ui?.disableLocalStorage);
    return {
      lang: resolveInitialLang(config, embeddedPayload, projectKey, disableLs),
      version: resolveInitialVersion(config, embeddedPayload),
      viewport: embeddedPayload?.lastViewport || '100%',
      mode: 'browse',
      syncScroll: true,
      activePaneId: 'primary',
      reviewerName: embeddedPayload?.reviewerName || readStoredPref(projectKey, '_reviewer', disableLs) || '',
      sidebarCollapsed: readStoredPref(projectKey, '_sb_collapsed', disableLs) === '1',
      chromeCollapsed: false,
      chromeCollapsedByAuto: false,
      chromeAutoHide: readStoredPref(projectKey, '_chrome_autohide', disableLs) !== '0',
      altPressed: false,
      isDirty: false,
      overallNote: String(embeddedPayload?.overallNote ?? embeddedPayload?.overall_note ?? readStoredPref(projectKey, '_overall_note', disableLs) ?? ''),
      annotations: createInitialAnnotations(embeddedPayload, projectKey, categories, disableLs),
      selectedId: null,
      filterVersion: 'all',
      filterStatus: 'all',
      frozen: null,
      countdownTimer: null,
      iframeDoc: null,
      iframeWin: null,
      overlayLayer: null,
      hoverBox: null,
      hoverTag: null,
      dragRect: null
    };
  }

  function applyUiHints(ctx) {
    const uiCfg = ctx.config?.ui;
    if (!uiCfg || typeof uiCfg !== 'object') return;
    if (uiCfg.hideReviewerInput && ctx.ui.reviewerInput) ctx.ui.reviewerInput.style.display = 'none';
    if (uiCfg.hideImportMerge) {
      const imp = document.getElementById('rrBtnImportJson');
      if (imp) imp.style.display = 'none';
    }
    if (uiCfg.hideResolveAction) {
      const fs = document.getElementById('rrFilterStatus');
      if (fs) fs.style.display = 'none';
    }
  }

  function getInitialLocateId() {
    try {
      const sp = new URLSearchParams(window.location.search);
      const fromQuery = sp.get('locate');
      if (fromQuery) return fromQuery;
      const hash = window.location.hash || '';
      const m = hash.match(/locate=([^&]+)/);
      return m ? decodeURIComponent(m[1]) : '';
    } catch (_) {
      return '';
    }
  }

  function exposePublicApi(ctx) {
    window.RON_REVIEW_KIT = {
      getState: () => ctx.state,
      getPayload: () => buildPayloadObject(ctx),
      getCategories: () => ctx.categories,
      setAnnotations: (list, opts) => {
        if (!Array.isArray(list)) return;
        ctx.state.annotations = list.map((item, idx) => sanitizeAnnotation(item, idx + 1, ctx.categories)).filter(Boolean);
        if (opts && typeof opts.overallNote === 'string') syncOverallNoteValue(ctx, opts.overallNote, Boolean(opts.forceOverall));
        if (opts && opts.markClean) markDirty(ctx, false);
        persistLocal(ctx);
        renderSidebar(ctx);
        renderMarkers(ctx);
      },
      setOverallNote: (note, opts) => {
        syncOverallNoteValue(ctx, note, opts?.force !== false);
        if (opts && opts.markClean) markDirty(ctx, false);
        persistLocal(ctx);
      },
      setSyncStatus: (text, tone) => setSyncStatus(ctx, text, tone),
      setDirty: (d) => markDirty(ctx, d),
      notifyToast: (msg, tone) => showToast(ctx, msg, tone),
      setLang: (l) => applyLanguage(ctx, l, false),
      setSidebarCollapsed: (c, s) => setSidebarCollapsed(ctx, c, s),
      setChromeCollapsed: (c, reason) => setChromeCollapsed(ctx, c, reason || 'manual'),
      setChromeAutoHide: (on, announce) => setChromeAutoHide(ctx, on, announce),
      flashSimilarElements: (similarList, opts) => {
        const pane = opts?.paneId ? getPane(ctx, opts.paneId) : getActivePane(ctx);
        return pane?.doc ? flashSimilarElements(pane.doc, similarList, { ...opts, ctx }) : 0;
      },
      clearSimilarFlash: () => {
        clearSimilarFlash(ctx.panes?.primary?.doc, ctx);
        clearSimilarFlash(ctx.panes?.mobile?.doc, ctx);
      },
      setViewport: (vp) => setViewport(ctx, vp),
      setMode: (m) => setMode(ctx, m),
      loadVersion: (v, cb) => loadVersion(ctx, v, cb),
      freezeCurrentHover: (a, b) => freezeCurrentHover(ctx, a, b),
      unfreezeHover: (s) => unfreezeHover(ctx, s),
      startDelayedFreeze: (s) => startDelayedFreeze(ctx, s),
      locateAnnotation: (id) => locateAnnotation(ctx, id),
      resolveElement: (meta, paneId) => {
        const pane = paneId ? getPane(ctx, paneId) : getActivePane(ctx);
        return pane?.doc ? resolveElementWithFallback(pane.doc, meta) : { el: null, level: 0 };
      },
      saveAnnotatedHtml: (opts) => saveAnnotatedHtml(ctx, opts),
      exportScreenshots: () => exportAnnotatedScreenshot(ctx),
      buildDevMarkdownBrief: () => buildDevMarkdownBrief(ctx),
      openComposer: (d, e) => openComposer(ctx, d, e)
    };
    window.HTML_REVIEW_STUDIO = window.RON_REVIEW_KIT;
  }

  function queryStageAndChromeUI(byId) {
    return {
      frame: byId('rrStageFrame'),
      frameWrap: byId('rrFrameWrap'),
      frameMobile: byId('rrStageFrameMobile'),
      frameWrapMobile: byId('rrFrameWrapMobile'),
      stagePanes: byId('rrStagePanes'),
      stageEl: byId('rrStage'),
      chromeWrapEl: byId('rrChromeWrap'),
      autoHideBtn: byId('rrBtnAutoHideChrome'),
      collapseChromeBtn: byId('rrBtnCollapseChrome'),
      chromePillEl: byId('rrChromeRestorePill'),
      pillVerEl: byId('rrPillVer'),
      pillToolEl: byId('rrPillTool'),
      pillCountEl: byId('rrPillCount'),
      pillExpandBtn: byId('rrPillExpandBtn'),
      topRevealStripEl: byId('rrTopRevealStrip'),
      minimapEl: byId('rrMinimap'),
      minimapLabelEl: byId('rrMinimapLabel'),
      minimapPinBtn: byId('rrMinimapPin'),
      minimapCloseBtn: byId('rrMinimapClose'),
      minimapTrackEl: byId('rrMinimapTrack'),
      minimapVpEl: byId('rrMinimapVp'),
      minimapTicksEl: byId('rrMinimapTicks'),
      minimapTipEl: byId('rrMinimapTip'),
      paneDimPrimary: byId('rrPaneDimPrimary'),
      syncScrollWrap: byId('rrSyncScrollWrap'),
      syncScrollToggle: byId('rrSyncScrollToggle'),
      versionBarEl: byId('rrVersionBar'),
      versionCounterEl: byId('rrVersionCounter'),
      vtabsShellEl: byId('rrVtabsShell'),
      vtabPrevBtn: byId('rrVtabPrev'),
      vtabNextBtn: byId('rrVtabNext'),
      versionTabsEl: byId('rrVersionTabs'),
      versionDescEl: byId('rrVersionDesc')
    };
  }

  function querySidebarAndModalUI(byId) {
    return {
      sidebarListEl: byId('rrSidebarList'),
      countBadgeEl: byId('rrCountBadge'),
      frozenBannerEl: byId('rrFrozenBanner'),
      frozenLabelEl: byId('rrFrozenLabel'),
      toastEl: byId('rrToast'),
      reviewerInput: byId('rrReviewerName'),
      sidebarEl: byId('rrSidebar'),
      edgeTabEl: byId('rrEdgeTab'),
      toggleSidebarBtn: byId('rrToggleSidebar'),
      topCountEl: byId('rrTopCount'),
      edgeCountEl: byId('rrEdgeCount'),
      saveBtn: byId('rrBtnSaveHtml'),
      shotBtn: byId('rrBtnScreenshot'),
      syncStatusEl: byId('rrSyncStatus'),
      quickPhrasesEl: byId('rrQuickPhrases'),
      attachThumbsEl: byId('rrAttachThumbs'),
      overallInput: byId('rrOverallNote'),
      overallHintEl: byId('rrOverallHint'),
      overallChipsEl: byId('rrOverallChips'),
      composerModal: byId('rrComposerModal'),
      markupModal: byId('rrMarkupModal'),
      markupCanvas: byId('rrMarkupCanvas'),
      helpModal: byId('rrHelpModal'),
      matrixModal: byId('rrMatrixModal'),
      countdownOverlay: byId('rrCountdownPill'),
      compTitle: byId('rrCompTitle'),
      compLocator: byId('rrCompLocator'),
      similarRow: byId('rrSimilarRow'),
      similarCheckbox: byId('rrCompApplySimilar'),
      similarLabel: byId('rrSimilarLabel'),
      compCat: byId('rrCompCategory'),
      compPrio: byId('rrCompPriority'),
      compText: byId('rrCompText'),
      btnLoadOriginal: byId('rrBtnLoadOriginal'),
      rewriteWrap: byId('rrRewriteWrap'),
      rewriteBeforeText: byId('rrRewriteBeforeText'),
      compSuggestedText: byId('rrCompSuggestedText'),
      compForm: byId('rrCompForm')
    };
  }

  function queryStudioUI() {
    const byId = (id) => document.getElementById(id);
    return { ...queryStageAndChromeUI(byId), ...querySidebarAndModalUI(byId) };
  }

  function isSelfNestedStudio() {
    if (window.__RR_SELF_NESTED__) return true;
    if (window.self === window.top) return false;
    try {
      if (window.name === 'rrStageFrame' || window.name === 'rrStageFrameMobile') return true;
      if (window.frameElement && (window.frameElement.id === 'rrStageFrame' || window.frameElement.id === 'rrStageFrameMobile')) return true;
      if (window.parent && window.parent.document && window.parent.document.getElementById('rrStageFrame')) return true;
    } catch (_) {
      if (window.name === 'rrStageFrame' || window.name === 'rrStageFrameMobile') return true;
    }
    return false;
  }

  function createStudioContext(config, assetMap, embeddedPayload) {
    const derivedId = config.projectId || ('proj_' + simpleHash((config.projectTitle || '') + '|' + (config.versions || []).map(v => v.id).join(',')));
    const projectKey = STORAGE_KEY_PREFIX + derivedId;
    const categories = resolveCategories(config);
    const ui = queryStudioUI();
    return {
      config,
      assetMap,
      projectKey,
      categories,
      quickPhrases: resolveQuickPhrases(config),
      ui,
      panes: {
        primary: createPaneState('primary', 'desktop', 'rrStageFrame', ui.frame, ui.frameWrap),
        mobile: createPaneState('mobile', 'mobile', 'rrStageFrameMobile', ui.frameMobile, ui.frameWrapMobile)
      },
      scrollSyncLock: { sourceId: null, timer: null },
      toastTimer: null,
      overallSaveTimer: null,
      overallPendingSync: false,
      pendingDraft: null,
      savedFileHandle: null,
      activeMinimapSession: null,
      chromeTransitionUntil: 0,
      state: createInitialState(config, embeddedPayload, projectKey, categories)
    };
  }

  function initStudio() {
    if (isSelfNestedStudio()) {
      window.__RR_SELF_NESTED__ = true;
      document.documentElement.style.display = 'none';
      try {
        window.parent.postMessage({ type: 'rr-studio-nested-guard', hash: window.location.hash || '' }, '*');
      } catch (_) {}
      return;
    }
    const config = readScriptJson('ron-studio-config', {
      projectTitle: 'Interactive Page Review Studio',
      subtitle: 'Pin elements, draw boxes, freeze hover menus & one-click save annotated HTML',
      defaultVersion: 'MAIN',
      versions: []
    });
    const ctx = createStudioContext(config, readScriptJson('ron-asset-map', {}), readScriptJson('ron-review-payload', null));

    bindStudioControls(ctx);
    applyUiHints(ctx);
    exposePublicApi(ctx);
    setSidebarCollapsed(ctx, ctx.state.sidebarCollapsed, false);
    setViewport(ctx, ctx.state.viewport);
    applyLanguage(ctx, ctx.state.lang, false);
    const initialLocate = getInitialLocateId();
    loadVersion(ctx, ctx.state.version, () => {
      if (initialLocate && ctx.state.annotations.some(a => a.id === initialLocate)) {
        locateAnnotation(ctx, initialLocate);
      }
      if (window.RON_REVIEW_BRIDGE && typeof window.RON_REVIEW_BRIDGE.onReady === 'function') {
        try { window.RON_REVIEW_BRIDGE.onReady(window.RON_REVIEW_KIT, ctx.config); } catch (_) {}
      }
    });
  }

  document.addEventListener('DOMContentLoaded', initStudio);
}
