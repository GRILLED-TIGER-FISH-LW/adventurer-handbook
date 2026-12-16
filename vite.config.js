import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'
import Components from 'unplugin-vue-components/vite'
import { ElementPlusResolver } from 'unplugin-vue-components/resolvers'

const GUIDE_DICT_URLS = [
  'https://raw.githubusercontent.com/GRILLED-TIGER-FISH-LW/genshin-guide/main/public/shared/image-dict.js',
  'https://cdn.jsdelivr.net/gh/GRILLED-TIGER-FISH-LW/genshin-guide@main/public/shared/image-dict.js',
]
const FALLBACK_DICT = fileURLToPath(new URL('./src/data/image-dict-fallback.js', import.meta.url))

function fetchText(url, ms) {
  const ac = new AbortController()
  let timer
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => {
      ac.abort()
      reject(new Error('超时'))
    }, ms)
  })
  const req = fetch(url, { signal: ac.signal, cache: 'no-store' }).then(async (res) => {
    if (!res.ok) throw new Error('HTTP ' + res.status)
    return res.text()
  })
  return Promise.race([req, timeout]).finally(() => clearTimeout(timer))
}

/* 图片字典是跨仓库唯一真源（在 genshin-guide）。构建时拉最新一份打进主包，
   拉不到就用 src/data/image-dict-fallback.js 的已提交副本 —— 页面运行时不再依赖网络。 */
function guideImageDict() {
  const id = 'virtual:guide-image-dict'
  const resolved = '\0' + id
  return {
    name: 'gg-guide-image-dict',
    resolveId(source) {
      if (source === id) return resolved
    },
    async load(source) {
      if (source !== resolved) return
      let text = null
      for (const url of GUIDE_DICT_URLS) {
        try {
          const bust = `${url}${url.includes('?') ? '&' : '?'}t=${Date.now()}`
          const t = await fetchText(bust, 8000)
          if (!/window\.IMAGE_DICT\s*=/.test(t)) throw new Error('内容缺少 window.IMAGE_DICT')
          text = t
          console.log('[gg-guide-image-dict] 已拉取 guide 图片字典：' + url)
          break
        } catch (err) {
          console.warn('[gg-guide-image-dict] 拉取失败（' + url + '）：' + (err?.message || err))
        }
      }
      if (!text) {
        try {
          text = readFileSync(FALLBACK_DICT, 'utf8')
        } catch (err) {
          throw new Error('图片字典拉取失败，且读取本地兜底失败：' + (err?.message || err))
        }
        console.warn('[gg-guide-image-dict] 使用本地兜底副本：' + FALLBACK_DICT)
      }
      return `export default ${JSON.stringify(text)}`
    },
  }
}

export default defineConfig({
  /* 唯一不能写错的东西。GitHub Pages 的项目页挂在 /adventurer-handbook/；
     换到根域名（EdgeOne / Cloudflare 之类）时，构建环境里设 SITE_BASE=/ 即可，
     代码不用动 —— 和主仓库 genshin-guide 同一套写法。 */
  base: process.env.SITE_BASE || '/adventurer-handbook/',
  plugins: [
    vue(),
    guideImageDict(),
    /* 按需引入 Element Plus：模板里用到哪个组件就只打进哪个，样式跟着进。
       全量 app.use(ElementPlus) 会把 80 多个组件和整份 CSS 全打进来（约 1 MB）。 */
    Components({ resolvers: [ElementPlusResolver()] }),
    tailwindcss(),
  ],
  build: {
    outDir: 'dist',
    target: 'es2020',
  },
})
