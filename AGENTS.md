# 给 AI 助手的维护手册

> 读完本文件，简单确认即可，**等我下指令**。不要主动给方案或改代码。
> 只记规则、约定、诊断与踩坑结论；过程和历史留在 `CHANGELOG.md`。

## 〇、每次改动的铁律

0. **顺序固定**：同步 GitHub → 过 skill → 读 `铁律.md` / 本文件 / `CHANGELOG.md` / `README.md` → 给方案等确认 → 一次改完 → 一次构建 / 核查 → 一份清单。
1. **先对齐 GitHub**：`git fetch` 以远端 `main` 为基准并记下 SHA。
2. **过一遍 skill**：读相关 `SKILL.md`；需要新能力再用 find-skills 查，不盲目安装。
3. **一批做完**：不截图、不做图片处理；不重复读同一段；不为小改动反复全量验证。
4. **同步文档**：`README.md`（用户可见行为变了）、`CHANGELOG.md`（每天记）、`AGENTS.md`（约定变了）。
5. **自检写进清单 `CHECKS`**，Actions 构建通过才算完成。
6. **涉及数据改动**（字典格式、存档格式）时先说清会不会影响已有数据，并做旧数据迁移。
7. **文档不是可选项**；但不写流水账。

### 文档硬要求

- **README**：统一主流结构 —— 标题 + 简介 / 在线地址 / 功能 / 工具说明 / 技术栈 / 项目结构 / 本地开发 / 部署 / 数据与共享文件 / 文档 / 致谢。不用旧版 emoji 大段落。
- **CHANGELOG**：时间倒序；当前月按天（一天一条，同天合并），今年之前按月「YYYY 年 M 月」，往年按年「YYYY 年」；每条只写 **起因 / 经过 / 结果** 三行（各一行），不写子条目和「补充」段；历史也按此整理。
- **AGENTS**：只留浓缩规则、约定、诊断与经验，一条经验一行，不写日期、批次经过和故事；历史批次只留在 `CHANGELOG.md`。

### 安全底线

- 用户输入 / 字典文本进 DOM 前必须转义（`innerHTML` / `v-html`）。
- 不执行不可信 JS；编辑器导入 JS 数据文件必须二次确认 + 校验文件头（`window.TRAVELERS_TALES = {` / `window.HOMEWORLD_GIFT_SETS = {`）。
- 文件名 / URL 参数消毒；UID 只保留数字。
- 图片加载失败只能隐藏节点（`display` / 状态位），**绝不能 `remove()` 掉 Vue 管理的 DOM**。
- `new Function` 只用于构建期固化的常量文本（图片字典）或通过文件头校验 + 确认后的数据文件。

## 一、环境约束

| 约束 | 后果 |
|---|---|
| 我**只用手机**操作 GitHub 网页端 | 方案不能依赖命令行；改文件只能整体覆盖 |
| 我**看不到 Console** | 出错只能靠页面现象、UI 反馈、导出结果判断 |
| 我**没有本地构建环境** | 构建靠 GitHub Actions，改完必须等部署 |
| 排查靠**截图 + 粘贴文本** | 报错必须能被「看到」，否则无法定位 |

**推论**：所有方案要满足「手机上能贴、出错能看见、失败能回退」。

## 二、协作流程

1. **先给方案，我确认后再给代码。**
2. **一次给 3 到 4 个完整文件**，每个文件必须完整、4 个反引号包裹。
3. 改动前说清：动的是**共享层还是单个页面**、影响范围、是否影响已有存档。
4. **不记流水账**：只说做完了什么，不写过程。
5. 文档里**不嵌套三反引号**，内层代码块用 4 空格缩进。
6. **定位改动**：1 处 1 行内 → 文件名 + 完整一整行 + 共几处；2 处以上或整块 → 全文；机械改动 / 大删除 → 清单。
7. **纪律**：grep 原文不要 `head` 截断；自检查实际行为，不查名字。

### 三份文档分工

| 文件 | 给谁看 |
|---|---|
| `README.md` | 使用者：功能、入口、数据存哪、常见问题 |
| `CHANGELOG.md` | 每日 / 每月 / 每年里程碑，三条格式 |
| `AGENTS.md` | 本文件：AI 的维护手册（流程 / 约定 / 诊断 / 经验） |

## 三、当前架构

单一 Vue SPA，**没有 iframe、没有多页构建**；5 个路由组件全部静态 `import` 打进主包（国内网络下不按页懒加载）。

```text
├── index.html              主题预置 + 加载守卫
├── public/
│   ├── data/               游戏数据（tales.js / gift-set.js，运行时加载）
│   └── icons/              favicon + icon-512
├── src/
│   ├── components/         AppNav / AppDrawer / SolarIcon
│   ├── composables/        useTheme / useData
│   ├── data/               image-dict-fallback.js（构建兜底副本）
│   ├── icons/              Solar 图标注册
│   ├── styles/             tokens.css / base.css / app.css
│   └── views/              Home / Tales / GiftSet / TalesEditor / GiftSetEditor
├── vite.config.js          构建配置 + virtual:guide-image-dict 插件
└── .github/workflows/      构建检查 + 部署 + Reorg
```

### 路由

| 路径 | 页面 | 进导航 |
|---|---|---|
| `/` | 首页 | — |
| `/tales` | 游逸旅闻 | 是 |
| `/gift-set` | 尘歌壶赠礼套装 | 是 |
| `/tales-editor` | 游逸旅闻编辑器 | 否（内部页） |
| `/gift-set-editor` | 尘歌壶赠礼套装编辑器 | 否（内部页） |

`meta`：有 `label` → 进导航；只有 `title` → 仅顶栏标题；`internal: true` → 顶栏不显示菜单按钮。

### 跨仓库依赖

- **只剩一个，且发生在构建期**：`vite.config.js` 的 `gg-guide-image-dict` 插件从 `GRILLED-TIGER-FISH-LW/genshin-guide` 的 `main` 分支拉取 `public/shared/image-dict.js`，失败时依次尝试 jsDelivr，再失败读取已提交的 `src/data/image-dict-fallback.js`。
- 插件对外提供虚拟模块 `virtual:guide-image-dict`（默认导出字典原文），`useData.js` 的 `loadImageDict()` 执行一次并缓存对象。
- 四个页面（`GiftSet` / `GiftSetEditor` / `Tales` / `TalesEditor`）统一用 `loadImageDict()`，**运行时不再请求 GitHub Pages**。
- **不要再引入**主仓库的 `image-loader.js` / `ui-icons.js` / 样式文件；本仓库只借角色头像与 order。
- 字典里 `order === 1` 的旅行者一家不进这四个页面（5 处枚举循环都有 `item.order === 1` 跳过；GiftSet 另有 `EXCLUDED = /^(旅行者|奇偶)/` 过滤旧存档）。**过滤只留在这四个页面**，别搬进字典或加载器。
- 主仓库以后再改图片字典结构，这边跟着改；构建插件会拉最新，但字段用法要同步。

## 四、实现约定

### 令牌与控件

- 颜色 / 字号 / 间距 / 圆角 / 控件高度集中在 `src/styles/tokens.css`，改色只改这一个文件；两仓库 `tokens.css` 要求逐字节相同。
- 颜色取 Claude 官方七色（Dark `#141413`、Light `#faf9f5`、Mid Gray `#b0aea5`、Light Gray `#e8e6dc`、Orange `#d97757` accent、Blue `#6a9bcc` info、Green `#788c5d` success）；几何取 Notion（控件 8px、卡片 12px、胶囊只给页签 / 徽章）。中间色只混两个纯色并标比例；`danger` / `warning` 单独留；不写裸 hex。
- 选中态：`accent-soft` 垫色 + `accent-strong` 文字（抽屉加 2px `accent` 竖条）；深色靠 `[data-theme="dark"]` 变量覆盖，不用 `dark:`。
- 控件跟所在面同色：卡片里的控件底用 `--color-surface` + `--el-border-color*` 描边；凹槽表面统一 `--color-sunken`（暗色下比 surface 亮一档）；EP 组件变量盖在组件选择器上，不写 `:root`。
- 间距只用数值刻度（4/8/12/16/20/24/32/40/48/64/96/120）；**不要定义 `--spacing-<名字>`**（会撞 Tailwind `--container-*`，把弹窗打扁）。
- 字号只用 Notion 档：`text-micro` 12 / `text-caption` 13 / `text-body-sm` 14 / `text-body-md` 16 / `text-heading-5` 18 / `text-button` 14/500；`text-[10px]` 是历史豁免，别再新增。
- 控件高度：输入框 / 下拉 / 表单主按钮 44px（`h-control`）；胶囊标签页 / 图标按钮 / 列表行按钮 36px；分段控件内边距驱动；缩略图 / 头像 32px（列表）· 40px（详情），套装图 2:1。
- 组件内边距令牌：`--spacing-btn-x: 18px` / `--spacing-btn-y: 10px` / `--spacing-btn-ghost-x: 12px` / `--spacing-btn-ghost-y: 8px` / `--spacing-input-x: 16px` / `--spacing-input-y: 12px`。
- 焦点统一 `focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent`；容器裁 outline 用负 offset；错误态换 `outline-danger`；程序化聚焦容器 `focus:outline-none`。不再用 `focus:ring-*`。
- 禁用：`backdrop-filter`；颜色属性 `transition`（只允许 transform / opacity / box-shadow）；裸 `1fr`；单独 `outline-none`；布局 `margin`（用 `gap`）。
- 状态类：`.is-active` / `.is-open` / `.is-visible` / `.hidden`；业务状态用 `.is-biz-hidden`。UI 文案不写具体数字，除非来自数据。

### 页面骨架与数据

- 页面容器 `grid h-full grid-rows-[auto_minmax(0,1fr)_auto]`；最外层 `h-dvh overflow-hidden`。
- **图片失败处理**：首字常驻，图片绝对定位盖在上面；`@error` 只把图片 `display = 'none'`，`@load` 恢复 `display = ''`；**不要 `target.remove()`**（会删掉 Vue 管理的节点，后续重渲染报 `insertBefore` 空指针）。套装缩略图同样隐藏节点，不删除。
- **导出 / 序列化只读**：用副本，不改动编辑中的对象。
- **`el-autocomplete` 的 `@select` 给的是建议对象 `{ value }`**，不是字符串；处理函数要取 `.value`（`addChar` 同时兼容字符串与对象），否则事件里抛错会被 `showFatal()` 清空 `#app`，接着报 `insertBefore`。
- 表单输入输入即生效，不要「必须选中某项才落值」。
- 编辑器首次打开：`init()` 无草稿自动 `loadDict` / `fetchOnline()`；导出前做校验（缺字段 / 重复 id 弹警告列表）；草稿自动存 localStorage（400ms 防抖），导出成功后清草稿。
- 两个编辑器导入数据文件：先校验文件头（`window.TRAVELERS_TALES = {` / `window.HOMEWORLD_GIFT_SETS = {`），再 `ElMessageBox.confirm` 确认，再 `parseDataJs()`；取消或校验失败不动当前数据。
- `GiftSetEditor` 的 `parseDataJs` 后做 `normalizeData()`（地区补全 / 排序 / 旧占位修正）。
- 编辑器删除 / 重排 / 移动 id：保持 id 唯一；重排按当前列表顺序 1…N；移动时冲突项交换 id。
- **赠礼套装从源匹配（nanoka）**：
  - 源：`https://static.nanoka.cc/manifest.json` 取 `gi.latest`，再取 `gi/{version}/suite.json` 与 `character.json`；请求都带 `?t=Date.now()`；CORS 为 `*`。
  - 只取 `suite.json` 里 `type` 为 `IG`（室内）/ `OG`（室外）的 88 条；`favorite` 是角色 ID 数组，用 `character.json` 的 `zh` 映射成中文名并按图片字典 order 排序。
  - 匹配：先按 `key === icon`，再按中文名；源里有本地没有 → 新增；本地有源里没有 → 保留并记日志；同名 / 同 key 差异（名称 / key / 室内外 / 偏好角色）进冲突弹窗，勾选才用源里的值。
  - ID：每次匹配后按 nanoka 的 `id` 升序重排为 1…N（本地多出来的保留项排最后）；`meta.source` 写成 `nanoka.cc {version}`。
  - 地区：nanoka 不提供，沿用本地值；新套装按 key 用 `inferRegion()` 推断。
  - 日志存在 `genshin_homeworld_gift_sets_editor_log_v1`（最多 10 条），记录新增 / 有差异（字段）/ 本地保留 / 待确认冲突数；界面用「日志」弹窗查看。

### 本地存储与数据格式

- 旅闻完成记录键：`genshin_travelers_tales_completed_v2`；记录键使用 `JSON.stringify([character, version, title])`，**不要再用 `·` 拼接**（角色名 / 标题可能带 `·`）。旧记录载入 / 导入时通过 `legacyKey(e)`（`角色·版本·标题`）与两段旧格式映射迁移；迁移后自动保存并清理无效键。
- 旅闻 UID：`genshin_travelers_tales_uid_v1`；赠礼套装：`genshin_homeworld_gift_sets_owned_v1` / `..._completed_v1` / `..._uid_v1`；草稿：`..._editor_draft_v1`；赠礼套装同步日志：`genshin_homeworld_gift_sets_editor_log_v1`；主题：`adventurer-handbook-theme`。**存储键名不能改**。
- UID 输入只保留数字并截断 15 位。
- `public/data/*.js` 是运行时脚本（`window.TRAVELERS_TALES` / `window.HOMEWORLD_GIFT_SETS`），不参与打包；编辑器导出文件名直接是 `tales.js` / `gift-set.js`。
- 赠礼套装数据：`config.image.prefix` + `key` + `config.image.ext` 是主图（yatta），`config.image.alt.prefix` + `key` + `config.image.alt.ext` 是备用图（nanoka）；每条可带 `alt: true` 强制走备用源（编辑器「用备用源」勾选 / 粘贴备用源链接自动勾上），另一源作为加载失败兜底，两个都失败才隐藏；`preferredCharacters` 存中文名，按图片字典 order 排序；`sets` 按 id 升序。
- 存档导入是覆盖，不是合并；老格式旅闻存档（id / 两段 / 三段字符串 / 新 JSON 键）都要能读。

### 依赖与打包

- 路由组件全部静态 `import`；Element Plus 用 `unplugin-vue-components` 按需引入，`ElMessage` / `ElMessageBox` 样式在 `main.js` 手工引。
- 构建期只额外依赖 `virtual:guide-image-dict`（见上）；本地兜底副本 `src/data/image-dict-fallback.js` 只保留角色头像与 order，**不要删**，构建失败时靠它。
- 去掉 `src/config.js` 的远程字典 URL 后，不要再把运行时远程 URL 加回来。
- `loadGlobalScript()` 自动给数据脚本 URL 追加 `?t=Date.now()`（已有 `t=` 不重复）；`tales.js` / `gift-set.js` 必须走它加载，保证打开即是新数据；构建插件拉 guide 字典同样带时间戳，raw 优先、jsDelivr 兜底。
- 部署目标：GitHub Actions → Pages；`base` 默认 `/adventurer-handbook/`，`SITE_BASE=/` 可切根域名。

## 五、诊断套路

### 白屏

① `Settings → Pages → Source` 必须是 `GitHub Actions`；② `vite.config.js` 的 `base: '/adventurer-handbook/'` 在不在；③ 缓存（Pages HTML 约 10 分钟，加 `?t=1`）。`index.html` 守卫 4 秒无内容会把实际脚本路径打上屏。

| 屏幕显示的路径 | 结论 |
|---|---|
| 带 `/adventurer-handbook/assets/` | base 对，产物没部署上去 |
| 只有 `/assets/…` | base 配错 |
| 是 `/src/main.js` | Pages 源没切成 GitHub Actions |

### 「页面启动失败」/ `insertBefore` 空指针

`main.js` 的错误处理器把整个 `#app` 替换成错误屏。常见原因是某个 `@error` / 事件里直接 `remove()` 了 Vue 管理的节点，后续 patch 找不到锚点 → `Cannot read properties of null (reading 'insertBefore')`。查 `src` 里所有 `target.remove()`、`removeChild`、`innerHTML`；图片失败只隐藏节点并加 `@load` 恢复。

### 「改了但没效果」/ 样式没生效

- 先搜独特标记确认文件真更新；不带 `?t=` 可能是缓存；部分生效先看 Actions 是否绿。
- 挂在内置组件上的自定义类要带组件前缀提权（`.el-text.ah-text-muted`），EP CSS 晚于 `app.css` 加载。
- 同元素两个同属性 utility 谁赢看生成顺序 → 让它们互斥。
- 手写 CSS 里的 `var(--color-x)` 没有 utility 用到 → Tailwind 不输出，改用 `@apply`。
- EP 的 CSS 不带 `@layer`，会压掉 `@layer utilities`：`el-main` 自带 `display:block`，给它写 grid 类无效；两栏骨架走 `app.css` 非分层规则 `.ah-shell--split > .el-main`。
- 整页横向溢出 → grid 容器加 `grid-cols-1`；滚动容器在 grid 里用原生 `overflow-y:auto`，不要用 `el-scrollbar`。

### 图标 / 手机 / 部署

- 图标 key 是驼峰（`ui.chevronDown`）且带组名；取不到只渲染空白；线条图标必须是填充路径。
- 手机窄屏是分栏切换（列表 ↔ 表单）：清空选中项必须切回列表；返回按钮放最外层。
- Deploy 一直 `queued`：`deploy.yml` 的 `concurrency group: pages` 里有未结束 run 会阻塞后续；把 group 换名（如 `pages-2`）提交即可，Reorg 不受影响。
- 部署日志：`Actions` → 红 workflow → `build` → 红步骤 → 拉到最底。常见：`Could not resolve "../composables/x.js"`（路径 / 大小写）、`Cannot use import statement outside a module`（缺 `"type":"module"`）、`Get Pages site failed`（Pages 源不对）。
- 页面能开但内容空：检查 `public/data/` 路径与 `loadGlobalScript` 的绝对 URL 规则（绝对 URL 不拼 `BASE_URL`）。
- 构建日志出现 `[gg-guide-image-dict] 使用本地兜底副本`：说明 guide 拉取失败，页面仍可用；若头像缺失是兜底副本旧了，重新生成即可。

## 六、清单式 Action

机械改动交给 `.github/workflows/reorg.yml`，清单写仓库根 `reorg-list.txt`。五段（`== 段名 ==`）：`MOVES`（`旧路径 -> 新路径`）、`EDITS`（`### 文件路径` + `<<<<` 原文 `>>>>` + `<<<<` 新文 `>>>>` 原文逐字且唯一）、`NEWS`（新建文本文件 `### 路径` + 一段全文，已存在即中止）、`DELETES`、`CHECKS`（一行一条命令，非 0 即中止）。

- 顺序：`MOVES → EDITS → NEWS → DELETES → CHECKS → 构建 → 推送`；自检在 `git add -A` 前跑。
- 清单头写仓库、基准 SHA、`# 清单名：xxx`；名字只允许 `[A-Za-z0-9._-]`；Run workflow 时 `batch` 留空自动读。两个仓库的 `reorg.yml` 逐字节相同。
- 解析：多行块走 python；`###` 只在标记区外当块头；`EDITS` 段里不要写 `#` 注释行。
- 失败即中止：找不到原文、原文出现多次、NEWS 已存在、CHECKS 非 0。
- MOVES 不建父目录；NEWS 会自动建父目录。整文件重写可先 `MOVES 旧 -> 旧.reorg-old`，再 `NEWS` 新文件，CHECKS 第一条 `rm -f 旧.reorg-old`（不要在 DELETES 里删，`git mv` 已暂存会被 `git rm` 拒绝）。
- 不改 `reorg-list.txt` 自己；只推 `reorg-<名字>`，永远不碰 main；`workflow_dispatch` 只能触发默认分支已有 workflow。
- 跑法：改清单 → 提交一次 → Actions → Reorg → Run workflow（batch 留空）→ 验收 `https://github.com/GRILLED-TIGER-FISH-LW/adventurer-handbook/compare/main...reorg-<名字>` → PR → Merge → 删分支。
- 省成本：抓文件只抓要改的行、一次 ≤ 60 行、不打印整文件 diff、本地验证最多一次。

## 七、经验

- 图片失败只隐藏节点：`style.display='none'` + `@load` 恢复；直接 `remove()` 会让 Vue 报 `insertBefore`。
- 首字兜底常驻，图片绝对定位盖在上面，失败自然露出首字。
- 记录键不要用可见分隔符拼字符串（角色名带 `·`）；用 JSON 数组并迁移旧数据。
- `el-autocomplete` 点选崩溃先看 `@select` 参数是对象不是字符串；`showFatal()` 清空 `#app` 后的第二个 `insertBefore` 只是余波。
- 数据 / 字典更新后仍是旧版：`loadGlobalScript()` 和构建拉字典都要带 `?t=Date.now()`；字体等大文件除外。
- 本地存储键名、存档字段、编辑器草稿键都不能改名；改格式必须兼容旧数据。
- 编辑器导入 JS 数据：校验文件头 + 二次确认；`new Function` 只执行通过校验的文本。
- 导出序列化用副本，不能改动编辑中的对象。
- 按需引入 EP 后，挂在 EP 组件上的自定义类一律加组件前缀提权。
- Tailwind 在 EP 组件上不可靠（EP CSS 无 `@layer`）；布局去 `app.css` 写非分层规则。
- 两张 `el-button` 相邻时 EP 有 12px margin，`app.css` 归零后间距只由 `gap` 决定；`ElMessageBox` 按钮要单独补 `display:flex; gap:12px`。
- 路由单包（约 490 KB / gzip 167 KB）是国内网络下的故意取舍；成功打开一次后切页不联网。
- 图片字典构建期内置（`virtual:guide-image-dict`），不要改回运行时远程脚本；兜底副本只含角色头像，构建日志会提示是否用了兜底。
- 赠礼套装图片来源：主 yatta `furnitureSuite/<key>.png`，备 nanoka `assets/gi/<key>.webp`；nanoka 的 `suite.json` 自带 88 条（含至冬 9 条），yatta API 列表可能落后，但图片已上传。
- 从源匹配的差异先用冲突弹窗确认（和图片字典一样），不要静默覆盖用户改过的名称 / 角色。
- 站点图标用 `./icons/…` 相对路径；子路径部署下绝对 `/favicon.ico` 必然 404。
- 字体样式组件 / 对话框等 EP 浮层要用 `teleported` 默认行为，别把浮层塞进 overflow 容器。
- 列表 / 表单在手机上用分栏切换，清空选中要同时切回列表。
- `tokens.css` 与主仓库逐字节相同；颜色只取 Claude 七色，刻度只取 Notion。

## 八、待办

- **字体族换 Notion Sans（= Inter）**：会牵动文字度量，单独一批，排在最后。
- **主仓库 `tokens.css` / `base.css`**：与 handbook 同一份刻度，改一边要同步另一边（两个文件应逐字节相同）。
- **可选**：`Field` 组件没有前后缀插槽，搜索框仍是内联写法；两个编辑器目前只能靠浏览器后退离开，可加「返回工具页」按钮。
- **构建兜底副本**：`src/data/image-dict-fallback.js` 当前由主仓库字典生成（只含角色头像）；主仓库字典结构变化后要重新生成。
- **数据维护**：`public/data/gift-set.js` / `tales.js` 由编辑器维护；新套装 key 若 yatta 还未上传图片，先检查 `https://gi.yatta.moe/assets/UI/furnitureSuite/<key>.png` 是否存在。
