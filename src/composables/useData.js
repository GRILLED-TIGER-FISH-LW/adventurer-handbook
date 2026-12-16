import dictRaw from 'virtual:guide-image-dict'

const cache = new Map()
let dictCache = null

/**
 * 从 public/ 加载「挂全局变量」的数据脚本，同一 src 只请求一次。
 * · 绝对 URL（http/https 开头）原样使用
 * · 相对路径拼 BASE_URL（形如 /adventurer-handbook/）
 * · 失败不写入缓存，允许下次重试
 */
export function loadGlobalScript(src, globalName) {
  if (window[globalName]) return Promise.resolve(window[globalName])
  if (cache.has(src)) return cache.get(src)

  const url = /^https?:\/\//i.test(src) ? src : import.meta.env.BASE_URL + src
  /* 数据脚本带时间戳：gift-set.js / tales.js 更新后刷新页面即可取最新，
     不用清浏览器缓存；已经带了 t= 的地址不重复追加 */
  const bustUrl = /[?&]t=/.test(url) ? url : `${url}${url.includes('?') ? '&' : '?'}t=${Date.now()}`

  const task = new Promise((resolve, reject) => {
    const el = document.createElement('script')
    el.src = bustUrl
    el.async = true
    el.onload = () => {
      const value = window[globalName]
      if (value === undefined) {
        cache.delete(src)
        reject(new Error(`${globalName} 未定义，检查 ${src}`))
        return
      }
      resolve(value)
    }
    el.onerror = () => {
      cache.delete(src)
      reject(new Error(`加载失败：${bustUrl}`))
    }
    document.head.appendChild(el)
  })

  cache.set(src, task)
  return task
}

export const loadTalesData = () => loadGlobalScript('data/tales.js', 'TRAVELERS_TALES')
export const loadGiftSetData = () => loadGlobalScript('data/gift-set.js', 'HOMEWORLD_GIFT_SETS')

/* 图片字典在构建时从 genshin-guide 抓一份打进主包（构建失败用 src/data/ 的兜底副本），
   运行时不再请求 GitHub Pages。文本里是 window.IMAGE_DICT = {...}，执行一次拿对象。 */
export function loadImageDict() {
  if (dictCache) return dictCache
  const prev = window.IMAGE_DICT
  try {
    window.IMAGE_DICT = undefined
    new Function(dictRaw)()
    if (!window.IMAGE_DICT) throw new Error('图片字典内置文本无效')
    dictCache = window.IMAGE_DICT
    return dictCache
  } catch (e) {
    console.warn('图片字典加载失败：' + (e?.message || e))
    return null
  } finally {
    if (prev === undefined) delete window.IMAGE_DICT
    else window.IMAGE_DICT = prev
  }
}


/* =========================================================================
 * 图片字典 → 角色头像地址
 * -------------------------------------------------------------------------
 * 字典的形状（genshin-guide 的 public/shared/image-dict.js）：
 *
 *   characters: {
 *     "安柏": { name: "安柏", key: "Ambor", star: 4, order: 2, ... }
 *     ^键是中文名                     ^代号在条目的 key 里
 *   }
 *
 * ⚠️ 2026-12-07 起，角色的**键**从「代号」改成了「中文名」，代号挪进 `item.key`。
 * 以前是 `cfg.prefix + 键 + ext`，改完之后就拼成
 *   …/avataricon/UI_AvatarIcon_安柏.webp  → 404
 * 于是游逸旅闻 / 赠礼套装两个页面的角色头像全空。取图一律走下面这个函数。
 *
 * 取值优先级：条目自带 url →（item.alt ? 备用源 : 主源）的 prefix + key + ext
 * 旅行者一家（order === 1）由调用方过滤。
 * ========================================================================= */
export function charAvatarUrl(item, cfg) {
  if (!item) return ''
  if (item.url) return item.url
  const code = item.key || ''
  if (!code) return ''
  const src = item.alt && cfg?.alt ? cfg.alt : cfg
  if (!src?.prefix) return ''
  return src.prefix + code + (src.ext || '')
}

/* 一次遍历拿全表：名字 → 头像地址。order === 1 的是旅行者一家，跳过。 */
export function charAvatarMap(dict) {
  const cfg = dict?.config?.characters
  const out = new Map()
  for (const item of Object.values(dict?.characters || {})) {
    if (!item?.name || item.order === 1) continue
    const url = charAvatarUrl(item, cfg)
    if (url) out.set(item.name, url)
  }
  return out
}
