# 提瓦特冒险之证

《原神》游逸旅闻与尘歌壶赠礼套装查询、进度记录工具。纯前端，数据保存在本机浏览器，不登录、不上传。

## 在线地址

<https://grilled-tiger-fish-lw.github.io/adventurer-handbook/>

## 功能

- **游逸旅闻**：按角色 / 版本 / 状态 / 类型筛选，点击记录完成进度，显示已完成计数。
- **尘歌壶赠礼套装**：勾选已拥有角色，计算推荐套装，按套装记录送出进度，支持搜索与筛选。
- **进度存档**：两个查询页均可导出 / 导入 JSON 存档，UID 只用于存档文件名。
- **数据编辑器**：游逸旅闻与赠礼套装编辑器，自动保存草稿，导出 `tales.js` / `gift-set.js`，导入前校验文件头并二次确认；赠礼套装编辑器支持从 nanoka 源匹配名称、key、室内外与偏好角色。
- **主题**：首次跟随系统，之后记住手动选择；路由单包，图片字典构建时内置。

## 工具说明

- **首页** `#/`：功能卡片入口与深浅色切换。
- **游逸旅闻** `#/tales`：搜索角色名 / 旅闻名，按版本、完成状态、隐藏类型筛选，点卡片切换完成状态。
- **赠礼套装** `#/gift-set`：先勾选拥有角色，再查看推荐套装与全部套装；展开卡片点角色格记录送出状态。
- **游逸旅闻编辑器** `#/tales-editor`：内部页，新增 / 修改旅闻条目，导出覆盖 `public/data/tales.js`。
- **赠礼套装编辑器** `#/gift-set-editor`：内部页，维护套装、地区、套装图 URL 与偏好角色，支持「从源匹配」拉取 nanoka 最新 88 条赠礼套装并查看同步日志，导出覆盖 `public/data/gift-set.js`。

## 技术栈

- Vue 3 + Vite + vue-router（hash 路由）
- Element Plus（按需引入）与 `@element-plus/icons-vue`
- Tailwind CSS 4
- `@solar-icons/vue` 内容标识图标
- 纯静态部署，无后端；进度存 `localStorage`

## 项目结构

```text
index.html                  入口：主题预置、加载守卫
src/
  main.js router.js App.vue
  components/               导航 / 抽屉 / 图标
  composables/              useTheme / useData
  icons/                    Solar 图标注册
  styles/                   tokens.css / base.css / app.css
  views/                    Home / Tales / GiftSet / TalesEditor / GiftSetEditor
  data/                     image-dict-fallback.js（构建拉取失败时的兜底副本）
public/
  data/                     tales.js / gift-set.js
  icons/                    favicon 与站点图标
vite.config.js              构建配置 + 图片字典构建期内置插件
```

## 本地开发

要求 Node.js 20+。

```bash
npm install
npm run dev
npm run build
npm run preview
```

构建时会从 `genshin-guide` 的 `main` 分支拉取最新 `public/shared/image-dict.js` 打进主包；拉取失败则使用 `src/data/image-dict-fallback.js` 兜底。

## 部署

默认构建到 GitHub Pages 子路径 `/adventurer-handbook/`；换到根域名（EdgeOne / Cloudflare 等）时设置环境变量：

```bash
SITE_BASE=/ npm run build
```

## 数据与共享文件

- `public/data/tales.js`、`public/data/gift-set.js`：两个编辑器的数据文件，运行时加载；编辑器导出文件名与之一致；加载 URL 统一带 `?t=时间戳`，更新后刷新即可生效，无需清缓存。
- 赠礼套装图片：主源 yatta（`config.image.prefix` + key + `.png`），备用源 nanoka（`config.image.alt.prefix` + key + `.webp`），主源加载失败自动切备用源。
- 赠礼套装源匹配数据：nanoka 静态 JSON（`manifest.json` → `gi.latest` → `suite.json` / `character.json`），只取 `IG` / `OG` 的 88 条赠礼套装。
- `src/data/image-dict-fallback.js`：只包含角色头像数据的兜底字典；正式构建优先拉取 `genshin-guide` 的完整图片字典。
- 角色头像来自 `genshin-guide` 的图片字典（规则与主仓库一致）。
- 本地存储键：
  - 旅闻：`genshin_travelers_tales_completed_v2`、`genshin_travelers_tales_uid_v1`
  - 赠礼套装：`genshin_homeworld_gift_sets_owned_v1`、`..._completed_v1`、`..._uid_v1`
  - 编辑器草稿：`genshin_travelers_tales_editor_draft_v1`、`genshin_homeworld_gift_sets_editor_draft_v1`
  - 主题：`adventurer-handbook-theme`

## 文档

- [AGENTS.md](AGENTS.md)：维护约定、架构说明、诊断与经验。
- [CHANGELOG.md](CHANGELOG.md)：更新记录。

## 致谢

- 中文名与图鉴数据：[Project Amber](https://gi.yatta.moe)、[lunaris](https://lunar.is)
- UI 图标：[Fluent UI System Icons](https://yesicon.app/zh-Hans/fluent)
- 图片字典 / 设计令牌：与 [genshin-guide](https://grilled-tiger-fish-lw.github.io/genshin-guide/) 共用
