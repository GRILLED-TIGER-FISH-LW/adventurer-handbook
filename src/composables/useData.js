const cache = new Map()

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

  const task = new Promise((resolve, reject) => {
    const el = document.createElement('script')
    el.src = url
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
      reject(new Error(`加载失败：${url}`))
    }
    document.head.appendChild(el)
  })

  cache.set(src, task)
  return task
}

export const loadTalesData = () => loadGlobalScript('data/tales.js', 'TRAVELERS_TALES')
export const loadGiftSetData = () => loadGlobalScript('data/gift-set.js', 'HOMEWORLD_GIFT_SETS')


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


/* =========================================================================
 * 米游社角色图 → 角色名（赠礼套装页「填写我的角色」用）
 * -------------------------------------------------------------------------
 *   ① 文字：tesseract.js（chi_sim）整图分带 OCR 认名字
 *   ② 白名单：只认字典里真实存在的角色，认错的字按编辑距离纠（玛微卡 → 玛薇卡）
 * 图的高度不固定（有人截半张），所以不按固定网格切。
 *
 * 识别库与语言包：优先本地 `public/ocr/`（丢进 tesseract.min.js / worker.min.js /
 * tesseract-core-simd.wasm.js / chi_sim.traineddata.gz 即可，离线也能用）；
 * 没有就走 jsDelivr + tessdata，浏览器会缓存，第二次几乎不下载。
 * ========================================================================= */
const LOCAL = `${import.meta.env.BASE_URL}ocr/`
const CDN_LIB = 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/'
const CDN_CORE = 'https://cdn.jsdelivr.net/npm/tesseract.js-core@5.1.0/'
const CDN_LANG = 'https://tessdata.projectnaptha.com/4.0.0'

/* 高图分带高（像素）；一行卡片约 330 高，2500 能装 7 行 */
const BAND = 2500
/* 小图放大到至少这么宽，字太小认不出 */
const MIN_W = 1400

function loadScript(src) {
  return new Promise((resolve, reject) => {
    const el = document.createElement('script')
    el.src = src
    el.async = true
    el.onload = resolve
    el.onerror = () => reject(new Error('加载失败：' + src))
    document.head.appendChild(el)
  })
}

let libTask = null

/* 本地副本存在就用本地（一次 HEAD，不命中就走 CDN） */
async function hasLocal(file) {
  try {
    const res = await fetch(LOCAL + file, { method: 'HEAD' })
    return res.ok
  } catch {
    return false
  }
}

async function loadLib() {
  if (window.Tesseract) return window.Tesseract
  if (!libTask) {
    libTask = (async () => {
      const local = await hasLocal('tesseract.min.js')
      const src = local ? LOCAL + 'tesseract.min.js' : CDN_LIB + 'tesseract.min.js'
      try {
        await loadScript(src)
      } catch (err) {
        libTask = null
        throw err
      }
      if (!window.Tesseract) {
        libTask = null
        throw new Error('识别库没起来（返回的不是脚本）')
      }
      return window.Tesseract
    })()
  }
  return libTask
}

/* 把图片按 BAND 高切成几条，过窄的放大，返回 dataURL 列表 */
async function toBands(file) {
  const bmp = await createImageBitmap(file)
  const scale = Math.max(1, MIN_W / bmp.width)
  const W = Math.round(bmp.width * scale)
  const H = Math.round(bmp.height * scale)
  const out = []
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')
  for (let y = 0; y < H; y += BAND) {
    const h = Math.min(BAND, H - y)
    canvas.width = W
    canvas.height = h
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, W, h)
    ctx.drawImage(bmp, 0, Math.floor(y / scale), bmp.width, Math.ceil(h / scale), 0, 0, W, h)
    out.push({ url: canvas.toDataURL('image/png'), top: y })
  }
  bmp.close?.()
  return out
}

/* Levenshtein，带上限早退 */
function editDistance(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return max + 1
  const m = a.length
  const n = b.length
  let prev = new Array(n + 1)
  let cur = new Array(n + 1)
  for (let j = 0; j <= n; j++) prev[j] = j
  for (let i = 1; i <= m; i++) {
    cur[0] = i
    let min = cur[0]
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost)
      if (cur[j] < min) min = cur[j]
    }
    if (min > max) return max + 1
    const t = prev
    prev = cur
    cur = t
  }
  return prev[n]
}

/* 去掉空格、标点、等级、括号备注 */
const clean = (s) =>
  String(s || '')
    .replace(/Lv\.?\s*\d+/gi, '')
    .replace(/[（(][^）)]*[）)]/g, '')
    .replace(/[^一-龥A-Za-z·]/g, '')
    .replace(/[·・.]/g, '')

/* 一行文字 → 字典里的名字（认不准就丢） */
export function matchName(raw, names) {
  const q = clean(raw)
  if (q.length < 2) return null
  let best = null
  for (const name of names) {
    const target = clean(name)
    if (!target) continue
    const d = editDistance(q, target, 3)
    if (d > 3) continue
    if (!best || d < best.d || (d === best.d && target.length > best.name.length))
      best = { name, d }
  }
  if (!best) return null
  /* 两三个字的名字容 1 个错字（玛微卡 → 玛薇卡），更长的容 2 个 */
  const limit = best.name.length <= 3 ? 1 : 2
  return best.d <= limit ? best.name : null
}

/**
 * 识别一张米游社角色图。
 * @param {File|Blob} file 用户选的图
 * @param {string[]} names 角色名白名单（字典里的角色）
 * @param {(p:{stage:string,value:number})=>void} onProgress
 * @returns {Promise<{names:string[], text:string}>}
 */
/* 跑一遍识别。local = 用 public/ocr/ 里的副本，false = 全走 CDN。
   ⚠️ corePath 只能给「目录」：worker 自己按 simd / lstm 拼文件名，
   我们现在用的是 tesseract-core-simd-lstm.wasm.js（LSTM + SIMD 那一版）。 */
async function runOnce(file, names, local, onProgress) {
  const T = await loadLib()
  const worker = await T.createWorker('chi_sim', 1, {
    workerPath:
      local && (await hasLocal('worker.min.js')) ? LOCAL + 'worker.min.js' : CDN_LIB + 'worker.min.js',
    corePath:
      local && (await hasLocal('tesseract-core-simd-lstm.wasm.js')) ? LOCAL : CDN_CORE,
    langPath:
      local && (await hasLocal('chi_sim.traineddata.gz')) ? LOCAL.replace(/\/$/, '') : CDN_LANG,
    logger: (m) => {
      if (m.status === 'recognizing text') onProgress?.({ stage: 'ocr', value: m.progress || 0 })
    },
  })

  try {
    const bands = await toBands(file)
    const texts = []
    for (let i = 0; i < bands.length; i++) {
      onProgress?.({ stage: 'band', value: i / bands.length })
      const { data } = await worker.recognize(bands[i].url)
      texts.push(data.text || '')
    }
    const text = texts.join('\n')
    const found = new Set()
    for (const line of text.split('\n')) {
      const hit = matchName(line, names)
      if (hit) found.add(hit)
    }
    return { text, names: [...found] }
  } finally {
    worker.terminate?.()
  }
}

export async function recognizeCharacters(file, names, onProgress) {
  let res
  try {
    res = await runOnce(file, names, true, onProgress)
  } catch (err) {
    /* 本地副本不全 / 这台设备不支持 SIMD → 整条退回 CDN 再试一次。
       本来就没有本地副本时不用重试，直接把原始错误抛给调用方。 */
    if (!(await hasLocal('worker.min.js'))) throw err
    res = await runOnce(file, names, false, onProgress)
  }
  onProgress?.({ stage: 'done', value: 1 })
  return res
}
