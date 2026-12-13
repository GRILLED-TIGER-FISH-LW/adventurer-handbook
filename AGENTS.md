# 给 AI 助手的维护手册

> 读完本文件，简单确认即可，**等我下指令**。不要主动给方案或改代码。
> 只记方法：协作流程、诊断套路、实现约定。具体实现看代码本身。

---

## 〇、每次改动的铁律

0. **先对齐 GitHub**：`git fetch` 之后以远端 `main` 为基准，**一切以 GitHub 为准** —— 工作区 / 本地副本可能是旧的
1. **改代码**
2. **同步文档**：`AGENTS.md`（方法 / 约定变了才改）、`README.md`（用户看得到的行为变了才改）、`CHANGELOG.md`（每天都记）
3. **自检**：清单里写 CHECKS，Actions 构建通过才算完成
4. **严禁多余步骤**：能一步做完的不要拆成三步；不重复读同一段、不为小改动反复全量验证、不跑几百步。先想清楚再动手，工具调用只花在必要处；每多一步都要有理由

> 文档不是可选项 —— **改了行为不改文档 = 没改完**。
> 但也不写流水账：CHANGELOG 当天只留一条，起因 / 经过 / 结果各一行；往月按月合并、往年按年合并。

---

## 一、环境约束

| 约束 | 后果 |
|---|---|
| 我**只用手机**操作 GitHub 网页端 | 方案不能依赖命令行或本地环境 |
| 我**看不到 Console** | 出错只能靠页面现象、UI 反馈、导出结果判断 |
| 我**没有本地构建环境** | 构建靠 GitHub Actions，改完必须等部署 |
| 排查靠**截图 + 粘贴文本** | 报错必须能被「看到」，否则无法定位 |

**推论**：所有方案要满足「手机上能贴、出错能看见、失败能回退」。

---

## 二、协作流程

1. **先给方案，我确认后再给代码。**
2. **一次给 3 到 4 个完整文件**，不要一个一个发。
3. 每个文件**必须完整**，4 个反引号包裹，可直接整段替换。
4. 改动前说清：动的是**共享层还是单个页面**，影响范围多大。
5. **不记流水账**：只说做完了什么，不写过程。
6. 涉及数据改动（字典格式、存档格式）时，**先说明会不会影响我已有数据**。

### 定位改动位置

**不要让我去搜索某段代码** —— 搜不到的原因很多（空格、缩进、版本不一致），白费一轮对话。

| 改动规模 | 怎么给 |
|---|---|
| 1 处、1 行以内 | 说清**哪个文件** + 给出**完整一整行** + 注明共几处 |
| 2 处以上，或涉及一个块 | **直接给全文** |

### 三份文档怎么分工

| 文件 | 给谁看 |
|---|---|
| `README.md` | 使用者：怎么用、数据存哪、常见问题 |
| `CHANGELOG.md` | 里程碑（起因 → 经过 → 结果，当前月份按天一条） |
| `AGENTS.md` | 本文件：AI 的维护手册（流程 / 约定 / 诊断） |

### 批量机械改动（清单式 Action）

挪文件、全站同一个字符串替换、删几个文件，**不要一个个文件去改** —— 用本仓库的 `.github/workflows/reorg.yml`（和主仓库那份逐字节相同；**清单写在仓库根的 `reorg-list.txt`**，`MOVES` / `EDITS` / `DELETES` / `CHECKS` 四段，每段开头一行 `== 段名 ==`）。**工作流本身常驻、不用再动**：换清单 → 提交 → 直接 Run workflow（从 `main` 跑，清单名会变成分支名 `reorg-<名字>`）。

- 工序固定：`MOVES` → `EDITS` → `DELETES` → `CHECKS` → 构建 → 才提交推送；**只推 `reorg-<名字>` 分支，永远不碰 main**；找不到原文、自检没过、构建失败都不推。
- 取数省成本（给 AI）：开工先读这份 AGENTS 与清单文件，别现场探索；抓文件只抓要改的那几行、一次打印不超过 60 行；不打印整文件 diff；本地验证**最多一次**且只跑「原文唯一 + 自检」；**不要把自己上一轮给过的文件再读回来**。
- `EDITS` 里的文件名要写**搬完之后的路径**；原文在同一文件里出现不止一次也会中止（`str.replace` 会顺手改掉别处）；`CHECKS` 查「实际行为」而不是名字 —— 新文注释里顺手写个被检查的字符串，会把自己卡住（栽过）。
- 验收：`https://github.com/GRILLED-TIGER-FISH-LW/adventurer-handbook/compare/main...reorg-<名字>` → 开 PR → Merge → 删分支。手机上看不到分支横幅，直接用这条链接。
- 只适合机械改动；要重写的东西（搬页面、改交互）不适用。
- 清单名随便取（同名会覆盖旧分支），合并后把分支删掉；工作流本身留着，下次接着用。
- 合并后 `reorg-list.txt` 里留着的是**过期清单**（原文都已经不存在了），下次开工整份替换。误拿旧清单跑一次只会中途中止：不推分支、不碰 main。

---

### 清单式 Action 的经验（都是栽过的）

- **读仓库文件要钉住 commit SHA**：`https://cdn.jsdelivr.net/gh/<owner>/<repo>@<40 位 SHA>/<path>`。用 `@main` 会拿到几小时前的缓存旧版（曾据此误判"用户还没跑上一批"）；`raw.githubusercontent.com` 在这个沙箱里经常超时，别用。
- **`原文` 尽量挑「不含行首缩进的短片段」**（如 `class="grid gap-1.5"`）。片段越短，越不容易抄错。
- **必须带上下文行时，先把那几行按 SHA 打印出来照抄**，绝不凭记忆写缩进（栽过两次：多抄一行、缩进 18 写成 16 个空格）。
- **开工先数一遍要改的字符串在文件里出现几次**（`grep -c`）。出现 >1 次时：① 给"第一次"写带上下文的块；② 把"剩下那次"写成单行块并**排在后面**（那时它已唯一）。顺序写反就中止。
- **`CHECKS` 查"终态"而不是名字**：`test "$(grep -c 'x' f)" = 0` 这种断言真的抓到过漏项（三组相同的字符格漏了中间一组）。也别让自检的字符串出现在自己新文的注释里（会自己撞自己）。
- **不要用 `--spacing-<名字>` 定义间距令牌**：`xs/sm/md/lg/xl` 与 Tailwind 的 `--container-*` 撞名，会把 `max-w-md` / `max-w-sm` 打成 16px / 12px（出过"弹窗变竖条"事故）。间距一律用数值刻度（Notion 的刻度 = Tailwind 数字刻度）。
- **改值不要改语义**：颜色可以保留本地叫法，但每个取值都要能指回 Claude 表里的某一项；自造值（`#8b432c`、`#ded6c6`、`#121110`）一律换成表内的。

**Claude 官方七色（唯一色源）**

  | 角色 | 色值 | 用在哪 |
  |---|---|---|
  | Dark | `#141413` | 主文字（白天）/ 深色页面底（夜间） |
  | Light | `#faf9f5` | 卡片、浅色底 / 夜间主文字 |
  | Mid Gray | `#b0aea5` | 次级元素：需要看得见的边、次要图标 |
  | Light Gray | `#e8e6dc` | 微妙背景：凹槽 `sunken`、`surface-2`、默认分隔线 |
  | Orange | `#d97757` | 主强调 `accent`（按钮、选中态、链接） |
  | Blue | `#6a9bcc` | 次强调 `info` |
  | Green | `#788c5d` | `success` |

- **两个纯色之间不够用的档，只能在这两个纯色之间混**（注释里标比例，如 `canvas` = Light + Light Gray 对半）。手调色相出来的中间色会发灰发黄，已经全部清掉。
- 调色板没有的两支语义色自己留：`danger` 红（危险操作）、`warning` 黄（取 Orange 的色相压暗），别和 accent 混用。
- **选中态全站一套**：`accent-soft` 垫色 + `accent-strong` 文字（抽屉菜单再加左侧 2px `accent` 竖条），`el-segmented` 的轨道用 `sunken`、选中项用 `accent-soft`。别拿 `sunken` 当选中色 —— 那是一块灰底，看着像没选中。
- **每批只做一件事、块数 ~30 以内**：一次中止 = 一轮往返，小批多次比大批一次稳。
- **组件层的"一次性值"优先收编**：`rounded-br-ctl`、`text-[10px]`、`leading-4`、`border-2` 这类只出现一次的值，是漂移的源头。
- **别猜仓库名**：先用 GitHub API 确认 owner/repo，再动手。
- **沙箱**：一次只读 1–2 个小文件、只打印要改的那几行；整仓抓取会 OOM（`signal 9`）。

## 三、当前架构

单一 Vue 单页应用。**没有 iframe，没有多页构建。**

```
├── .github/workflows/     构建检查 + 部署
├── public/data/           游戏数据 · 运行时加载，不参与编译
└── src/
    ├── components/        可复用控件
    ├── composables/       主题 / 数据加载
    ├── icons/             UI 图标（Fluent）
    ├── styles/            设计令牌 + 全局基线
    └── views/             页面
```

### 路由

| 路径 | 页面 | 进导航 |
|---|---|---|
| `/` | 首页 | — |
| `/tales` | 游逸旅闻 | ✅ |
| `/gift-set` | 尘歌壶赠礼套装 | ✅ |
| `/tales-editor` | 游逸旅闻编辑器 | ❌ 内部页 |
| `/gift-set-editor` | 尘歌壶赠礼套装编辑器 | ❌ 内部页 |

`meta` 规则：有 `label` → 进导航；只有 `title` → 仅做顶栏标题；`internal: true` → 顶栏不显示菜单按钮。

### 跨仓库依赖

**只剩 1 个**：

```
https://grilled-tiger-fish-lw.github.io/genshin-guide/shared/image-dict.js
```

图片字典（头像 / 名片 / 立绘，约 75KB，跨仓库共用所以不本地化）。读它用 `loadGlobalScript(URL, 'IMAGE_DICT')`，拿到的是整个字典对象（`dict.characters[代号].name` 这样取）。**不要再引入**主仓库的 `theme.css` / `ui-icons.js` / `dropdown.js` / `image-loader.js`。
**读它的地方有 4 个**：`src/views/{GiftSet,GiftSetEditor,Tales,TalesEditor}.vue`，
每个文件两处（URL 常量 + `loadGlobalScript` 的全局名），都带 `.catch(() => null)` —— 断了只是没图标、不白屏。
**旅行者一家不进这四个页面**：字典里 `order === 1` 的就是它们（`Traveler` 与 `旅行者·冰` 都是 1，普通角色从 2 起），
所以 5 处枚举 `dict.characters` 的循环里都有一行 `item.order === 1` 跳过（GiftSet 1 处、GiftSetEditor 1 处、Tales 2 处、TalesEditor 1 处）；
赠礼套装页另有一条只认名字的兜底 `EXCLUDED = /^旅行者/`，用来滤掉存档里遗留的旧数据。
**主仓库的一图流要用这些条目，所以过滤只留在这四个页面里，别搬进字典或加载器。**
**主仓库 2026-11 给字典改过名**（现在叫 `image-dict.js`、全局 `IMAGE_DICT`，见它自己的 CHANGELOG）；
跟着改的就是这 8 处；那边以后再动，这边要一起改。

---

## 四、实现约定

### 令牌

- 颜色、圆角、阴影、缓动都在 `src/styles/tokens.css` 的 `@theme` 块里，**改颜色只改这一个文件**。
- **控件跟它所在的面同色**：卡片里的控件底一律 `--color-surface`（= `el-card` 的底），靠 `--el-border-color*` 那条描边区分，别用凹槽色 `sunken` 当控件的底；滑块轨道也用同一条描边（`--el-slider-runway-bg-color: var(--el-border-color)`）。选中态优先 EP 默认（`primary` 实心 + 白字），与 `el-radio-button` 一致。
- **颜色**一律取自 Claude 的 `DESIGN.md` 全量（白天 / 黑夜两套，深色靠 `[data-theme="dark"]` 覆盖）；**字号 / 间距 / 圆角 / 控件高度 / 组件规格**一律取自 Notion 的 `DESIGN.md` 全量。两个 skill 打架时的裁决：**颜色看 Claude，多少 px 看 Notion**。
- **间距只用数值刻度**：4 / 8 / 12 / 16 / 20 / 24 / 32 / 40 / 48 / 64 / 96 / 120（= `p-1 p-2 p-3 p-4 p-5 p-6 p-8 p-10 p-12 p-16 p-24 p-30`）。**不要写 `--spacing-<名字>`**：`xs/sm/md/lg/xl` 会和 Tailwind 的 `--container-*` 撞名，把 `max-w-md` / `max-w-sm` 打成 16px / 12px（出过"弹窗变竖条"事故）。
- 字号只用 Notion 的档：`text-micro`(12) / `text-caption`(13) / `text-body-sm`(14) / `text-body-md`(16) / `text-heading-5`(18) / `text-button`(14/500)。`text-[10px]` 是历史豁免（GiftSet 字符格、编辑器列表副行），**别再新增**。
- 深色模式**靠变量覆盖**，不用 `dark:` 前缀。
- 图像衬底用 `--color-thumb`（深色下比卡片**亮**）；`--color-sunken` 只用于凹陷（分段轨道 / 选中项、已完成底色、hover、collapse 底），**不要再为凹陷新造第二个令牌**；图片 / 视频预览底用 `--color-preview`（= Claude `surface-dark`）。暗色下 `--color-sunken` 必须比 `--color-surface` 亮一档（`#2f2b24` vs `#1f1e1b`），否则凹陷处整片看不见。EP 组件自己的变量（`--el-segmented-*` 等）要盖在**组件选择器**上，写 `:root` 会被遮住。
- `--radius-ctl` / `--radius-panel` 是**语义别名**（值分别等于 `radius-md` / `radius-lg`），保留使用。

### 控件高度

| 场景 | 高度 |
|---|---|
| 输入框 / 下拉 / 组合框 / 表单内主按钮 | `h-control`（44px，Notion `text-input`） |
| 胶囊标签页 / 图标按钮 / 列表行内按钮 | 36px（内边距驱动；图标钮 `size-icon-btn`） |
| 分段控件 `Seg` | 内边距驱动 `px-input-x py-input-y`（Notion `segmented-tab`，下划线式） |
| 列表缩略图 / 头像（媒体，不是控件） | 32px（列表）/ 40px（详情）；套装图 2 : 1 |

- 组件内边距令牌（Notion 组件规格原文）：`--spacing-btn-x: 18px` / `--spacing-btn-y: 10px` / `--spacing-btn-ghost-x: 12px` / `--spacing-btn-ghost-y: 8px` / `--spacing-input-x: 16px` / `--spacing-input-y: 12px`。
- **页面里不要再手写输入框的类**（`h-10 … rounded-ctl border bg-surface px-3 text-sm` 那种），用 `<Field>`。编辑器的 id / URL 两处是历史重复（视觉已对齐），将来抽成共用常量再收。
- 输入框内的"清除 ×"保持 `size-6`（框只有 44px，36px 的图标钮会盖住输入区）—— 这是豁免，不是漏做。

### 禁用清单

| 禁 | 原因 |
|---|---|
| `backdrop-filter` | 破坏 fixed 包含块 + Android 掉帧。用 `color-mix()` 或实色 |
| 颜色属性的 `transition` | 主题切换会渐变。只允许 `transform` / `opacity` / `box-shadow` |
| 裸 `1fr` | 用 `minmax(0, 1fr)` 或 Tailwind 的 `grid-cols-*` |
| 单独用 `outline-none` | 杀掉焦点环，必须有 `focus:ring` 之类替代 |
| 布局用 `margin` | 用 `gap`；居中用 `align-self` / `justify-self` |

### 状态与文案

- 状态类：`.is-active` / `.is-open` / `.is-visible` / `.hidden`。
- **业务状态不要用 `.hidden`**（撞全局硬隐藏），用 `.is-biz-hidden` 这类独立名字。
- **UI 文案不写具体数字**，除非它来自数据。

### 页面骨架与数据

- 页面容器用 `grid h-full grid-rows-[auto_minmax(0,1fr)_auto]`；最外层 `h-dvh overflow-hidden`（**`min-height` 不够**，顶栏会跟着内容滚走）。
- 图片要有**首字兜底**：首字常驻，图片绝对定位盖在上面，加载失败即露出首字（不要 `remove()` 了事）。
- **导出 / 序列化必须只读**：用数据副本，不改动编辑中的对象。
- 表单输入**输入即生效**，不要「必须选中某项才落值」，否则界面显示值与真实值会不一致。

### 焦点样式（全站统一，只有一种）
所有可聚焦控件一律：`focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent`
- 唯一例外：容器会裁剪 outline 的（如 `Tabs` 的 `overflow-x-auto`）用 `focus-visible:-outline-offset-2` 画成内描边
- 错误态换色：`focus-visible:outline-danger`（配 `border-danger`）
- 程序化聚焦的对话框容器（`Modal` 面板、`AppDrawer` 抽屉）用 `focus:outline-none`，故意不画环
- 不再使用 `focus:ring-*` / `ring-accent-soft`（12% 透明环在实心底上看不见）

---

## 五、诊断套路

### 白屏

按顺序查，不要跳步：

1. **`Settings → Pages → Source` 是不是 `GitHub Actions`**。若是 `Deploy from a branch`，Pages 会直接拿仓库源码当网站 —— 源码 `index.html` 引用 `/src/main.js`，浏览器解析不了 `.vue`，必然白屏，**加 `?t=` 也没用**。
2. **`vite.config.js` 里 `base: '/adventurer-handbook/'` 在不在**。丢了则产物引用 `/assets/…`，少仓库前缀，全部 404。
3. **缓存**：GitHub Pages 的 HTML 缓存约 10 分钟，加 `?t=1` 绕过。

> `index.html` 里有内联守卫脚本：4 秒内没渲染出内容，会把实际引用的脚本路径打在屏幕上。**让它先说话。**

| 屏幕显示的路径 | 结论 |
|---|---|
| 带 `/adventurer-handbook/assets/` | base 对，产物没部署上去 |
| 只有 `/assets/…` | base 配错 |
| 是 `/src/main.js` | Pages 源没切成 GitHub Actions |

### 「改了但没效果」

**先确认文件真的更新了**，不要假设：

1. 搜文件里的独特标记（如版本注释），搜不到 = 没替换成功
2. 不带 `?t=` 打开可能是旧缓存
3. 只有部分改动生效 → 文件里有**两个同类样式**在互相覆盖

### 样式没生效 / 时好时坏

- 同一元素上**两个同属性 utility**（如 `bg-surface` 和 `bg-sunken/50`），谁赢取决于 Tailwind 生成 CSS 的顺序，**不是模板里的顺序**。修法：让它们互斥，写进同一个条件。
- 手写 CSS 里直接写 `var(--color-x)`，而没有 utility 用到它 → Tailwind **不会输出这个变量**。手写 CSS 取令牌要用 `@apply`。

### 图标不显示 / 缺几条线

- **线条路径在 `fill` 模式下会消失**（零面积）。字典必须是**填充路径**。
- 确认字典版本（文件顶部有版本注释）。
- key 是**驼峰**（`ui.chevronDown`），不是连字符。
- 箭头类箭头用 `bold`（实心），其他按钮用默认线框。

### 手机上卡住

窄屏是**分栏切换**（列表 ↔ 表单）。任何「清空选中项」的操作都必须同时把当前栏切回列表；**返回按钮要放在最外层**，保证任何状态都能回列表。

### Deploy 一直 `queued` / 取消失败

`deploy.yml` 有 `concurrency: group: pages`（官方 Pages 模板自带，防两次部署撞车）+ `cancel-in-progress: false`。**这条通道里只要留着一个没结束的 run，后面每一次 Deploy 都会变成 `pending` 一直等** —— 表现就是「全部卡排队」，点取消还报 `Failed to cancel workflow.`（GitHub 故障期产生的孤儿 run 取消不掉，实测能挂好几小时）。

修法：把 `group: pages` 换一个名字（如 `pages-2`）提交 —— 换通道即解，而且这次提交本身就会触发一次新 Deploy 来验证。旧的孤儿 run 留在旧通道里自生自灭，不影响任何东西。Reorg 没有 `concurrency` 段，不受影响，出事时照常能跑。

### 部署失败怎么读日志

`Actions` → 红的 workflow → 点 **`build`** 方框 → 点红的步骤 → **拉到最底**（错误在最后十几行，前面全是 npm 噪音）。

| 报错关键词 | 原因 |
|---|---|
| `No matching version found for @tailwindcss/…` | 上游发布异常。**依赖锁精确版本**，不要用 `^` |
| `Could not resolve "../composables/x.js"` | 文件放错目录，或名字大小写不对 |
| `Cannot use import statement outside a module` | `package.json` 少了 `"type": "module"` |
| `Get Pages site failed` | Pages 源不是 `GitHub Actions` |

### 页面能开但内容空

运行时数据文件路径不对：检查 `public/data/` 是否就位；`loadGlobalScript` 拼路径时**绝对 URL 必须原样使用**，不能再前缀 `BASE_URL`（会拼成 `/adventurer-handbook/https://…`）。

---

## 六、待办 / 下一步

### 当前状态（每批合并后更新；下一轮开工先读这段，别去现场探索）

- **最后合并**：`ux-fix` —— ①间距只留一层（优先 EP 默认）：抽屉的 32+20+8 三层压成 EP 的 20px 一层（header `margin-bottom: 0`、nav `padding: 0`）；`TalesEditor` 里 `el-checkbox` 的 `margin-right: 8px` 与父级 `gap-2` 重复，删掉那条 margin。②首页卡片手机端**严格 3:2**（`aspect-ratio: 3/2` + 320px 级兜底 `min-height:108px`），电脑端高度固定成手机那档 118px、宽度自适应 —— 行高/字号/图标/内边距都没动，靠把标题压到 4 字（「尘歌壶赠礼套装」→「赠礼套装」）、描述压到 5 字来装下。③编辑区标签瘦身：地区 / 套装图 URL / 偏好角色 / 版本 / 角色名 / 隐藏旅闻，后面那些用法说明去掉。
- **上一批**：`gap-fix` —— EP 给相邻 `.el-button` 自动加的 12px 左边距和 Tailwind 的 `gap` 叠加，一排按钮的间距会一大一小；`app.css` 里统一归零，间距只由 `gap` 决定，弹窗底部 `.el-dialog__footer` 改成 `flex + gap: 8px` 兜住。与攻略工具集同一套。
- **上一批**：`bg-fix` —— 「控件跟所在的面同色」：`el-segmented` 的垫色改回卡片色 `--color-surface`（= 所在 `el-card` 大框的底：白天亮米白、夜里浅黑灰）并补一条和卡片一样的 1px 描边；选中项回到 EP 默认（`primary` 实心 + 白字），与「小字号 / 大字号」那组单选框一致。`el-slider` 轨道改用 `--el-border-color`（= 文本框边框那条）。顺手清掉 `app.css` 里所有 `color-mix`（老浏览器无效值 —— 暗色下 `--el-border-color` 因此坏掉，整套输入框没有边框）与过期的 `--el-color-primary-rgb`（还是旧强调色 `204, 120, 92`）。
- **上一批**：`palette-fix` —— 令牌对齐 Claude 官方七色：`accent` 由手调的 `#cc785c` 换成 Orange `#d97757`（`accent-soft` 12% → 16%）、`success` 换 Green `#788c5d`、新增 `info` Blue `#6a9bcc`；中性色改成「两个纯色之间对半混」（`canvas` = Light+Light Gray、`surface-2`/`sunken`/`line` = Light Gray、`line-2` = Light Gray+Mid Gray），暗色 `canvas` → Dark `#141413`、`sunken` → `#302d27`；删掉调色板外的 `accent-teal` / `accent-amber`。**选中态统一成 accent-soft 垫色 + accent-strong 文字**（抽屉菜单加左侧 2px 竖条），修「选中项看着发灰」；`el-segmented` 轨道用 sunken、选中项用 accent-soft。
- **上一批**：`fill-fix4` —— 凹槽类表面统一复用 `--color-sunken`：暗色值 `#1f1e1b`（与卡片同值，凹陷处看不见）改成 `#2f2b24`（比卡片亮一档）；`el-segmented` 的垫色改成「容器卡片色 + 选中项凹槽色 + 字用 ink」，变量盖在组件上（写 `:root` 会被 EP 遮住）。与攻略工具集同步。
- **上一批**：`ep-fix-grid` —— 编辑器滚不动的**真根因**修好：EP 的 `.el-main` 自带 `display: block`，而 **EP 的 CSS 不带 `@layer`**，会把 `<el-main class="grid grid-cols-…">` 上的栅格类全部压掉（栏位高度跟着内容走、`main` 又 `overflow: hidden`，于是超出被裁且拖不动）。两栏骨架写进 `app.css` 的非分层规则 `.ah-shell--split > .el-main`；左右两栏滚动用原生 `overflow-y: auto`。
- **滚动容器选型（血泪）**：`el-scrollbar` 只在「父级高度确定」时可靠——flex item（`flex: 1`）可以，grid 栏位不一定；grid 里一律用原生 `overflow-y: auto`（`overflow` 用 used height，不依赖百分比）。旅闻 / 套装页是 flex 布局，所以它们的 `el-scrollbar` 正常。
- **Tailwind 在 EP 组件上不生效（同一个坑踩了两次）**：EP 的 CSS 不带 `@layer`，非分层规则会压掉 `@layer utilities`。`el-main` 自带 `display: block`，写 `<el-main class="grid grid-cols-…">` 完全没用。第一次是 `.ah-uid` 的宽度不能用 `w-*`，第二次是编辑器的栅格。**给 EP 组件加任何布局类之前，先想一遍它自己有没有同属性。**
- **EP 无对应物、故意自造的三处（别再硬套）**：①套装卡 / 编辑器列表项的「可展开卡片」——`el-collapse` 外层已在用，嵌套会叠两层内边距；`el-menu` 的 `default-active` 不响应式；②编辑器工具栏「未导出修改」的红点——`el-badge` 是绝对定位的 `sup`，必须依附宿主元素；③隐藏 `<input type="file">`——`el-upload` 自带按钮 / 列表 / 进度，只用「读一个文件」时是负偏离。
- **设计系统已对齐**（唯一真源是 `src/styles/tokens.css`）：颜色 = Claude 全量；字号 / 间距 / 圆角 / 控件高度 / 组件规格 = Notion 全量。刻度 → 9 个组件 → 四个页面 / 编辑器 / Home 都已落地。
- **已定未做 ①**：字体族换 Notion Sans（= Inter）—— 会牵动一图流 / 视频封面的文字度量，必须单独一批，排在最后。
- **已定未做 ②**：主仓库 `genshin-guide` 的 `tokens.css` / `base.css` 要跑同一份刻度（两个文件本该逐字节相同，现在分叉了）。
- **约定**：跨仓库只读主仓库 `shared/image-dict.js`；旅行者一家（字典里 `order === 1`）不进这四个页面，**别把过滤搬进字典或加载器**（主仓库一图流要用它）。
- **数据影响**：存档里遗留的「旅行者·冰」已被滤掉，下次导出即消失。
- **清单式 Action**：清单在 `reorg-list.txt`，工作流不用再动（见第二节）。

**无必须做的事。** 四个页面 + 两个编辑器都在新架构上运行。

可选优化（都不紧急）：

- ~~`public/favicon.ico` 不存在~~ **已补（2026-11-29）**：图标放 `public/icons/`（`favicon.ico` + `icon-512.png`），`index.html` 用 `./icons/…` 相对路径。**别写 `/favicon.ico`** —— 本站 base 是 `/adventurer-handbook/`，绝对路径会跑到域名根，必然 404。
- `Field` 组件没有前后缀插槽，搜索框是内联写的，将来可抽成共用
- 两个编辑器目前只能靠浏览器后退离开，可加一个「返回工具页」按钮

## 七、经验（踩过的坑，不按时间排）

> 下面是「下次别再踩」的结论，不分批次、不标时间；新的经验直接追加到对应题目下。
> 按时间归档的历史只在 `CHANGELOG.md` 里，两边的职责别混。

### 按需引入 Element Plus 之后的样式权重

- 改成 `unplugin-vue-components` 按需引入后，EP 的组件 CSS 不再和 `app.css` 同文件，而是**落在懒加载分块里**（`config-*.css` 之类），加载顺序变成「入口 CSS 先、组件 CSS 后」。
- 后果：任何跟 EP 同属性、同权重的自定义类都会被盖掉，而且**只在进到对应页面才显形**，首页看着完全正常。2026-12 的表现为「标题和右边数字的间距没了」，其实 `--el-text-color` 那批次要文字颜色也一起失效了。
- 结论：**挂在 EP 组件上的工具类，一律带组件前缀提权**（`.el-text.ah-text-muted`、`.el-text.ah-text-gap`），别指望加载顺序。
- 判断方法：构建后在 `dist/assets/*.css` 里搜那条规则，看它落在 `index-*.css` 还是别的分块里；要是在分块里，就必须提权。

### GitHub Pages 在国内：页面不许懒加载

- **路由组件全部静态 `import`**：动态 `import()` 会按页分包，点菜单时才去 GitHub Pages 拉分块；墙着 / 半墙状态下拉不到，表现就是「菜单点不动，页面什么都不发生」。全打进主包后，只要页面成功打开过一次，切页不再联网。
- **代价**：主包约 490 KB / gzip 167 KB。这是故意的取舍 —— 国内网络下，一次成功加载 > 每次切页都可能失败。

### 站点图标

- 两个站点的图标约定一致：`public/icons/favicon.ico` + `public/icons/icon-512.png`（512 原图），`index.html` 里两条 link 都走 `./icons/…`。
- **网页图标优先 ico**：`<link rel="icon" href="./icons/favicon.ico" sizes="any" />`。PNG **不再当 `rel="icon"`** —— 它只作原图留存，外加 `apple-touch-icon`（iOS 不读 `.ico`，「添加到主屏幕」只能靠 PNG 那一份）。
- 图标文件本身**只能在网页端上传**（清单式 Action 不能新建文件），清单里只负责改 link 和自检。
- `ElMessageBox` 的按钮间距同理：`.el-button + .el-button { margin-left: 0 }` 把 EP 的默认间距归零了，凡是「没有 gap 的容器」都得自己补 `.el-message-box__btns { display:flex; gap:12px }`。

### 清单与工作区（死规定）

- **清单只改一处**：永远直接编辑 `<仓库>/reorg-list.txt`，**不在工作区新建清单副本、不建 `lists/` 之类的目录**。预演可以 `cp` 到 `/tmp`，跑完即弃。
- **清单不进回复正文**：长内容一律落盘到仓库那份清单里，回复只说改了什么、要跑什么。
- **跑之前先确认这批没跑过**：`git log` 里已经有 `reorg: <批名>` 就说明落地了，别把同一份清单再跑一遍 —— 第二次一定停在「没找到原文」，因为原文已经被改掉了。
- **改清单之前先 fetch，改完之后别再 reset**：`git fetch origin main:refs/remotes/origin/main --force` + `git reset --hard origin/main` 必须在**动笔之前**做完；清单写好（还没提交）之后再 `reset --hard`，会把清单一起冲掉，接着就会拿着旧基准出下一版（2026-12-03 栽过一次）。
- **规范与待办一律写进仓库的 `AGENTS.md`**，不要在工作区另放散文件。
