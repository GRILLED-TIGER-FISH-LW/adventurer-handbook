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
 * 主路：**头像比对**（快，且不受错字影响）
 *   米游社是把游戏原图 UI_AvatarIcon_* 贴在稀有度底色上，所以：
 *   ① 缩略图上按「卡片之间的白缝」切行 —— 行高随图缩放，跟图片高度无关；
 *   ② 每行两列各切一个头像方块（宽度比例固定），缩到 16×16 灰度并归一化；
 *   ③ 和 public/data/avatar-desc.js 里的指纹比（透明格掩掉）。
 * 辅路：头像认不准的那一格，才用 tesseract 读它右边的名字兜底。
 *
 * 实测（1440×13448 的那张真图）：36 行全部切对；字典里有的角色 72/72 里
 * 认出 70 个（97%），剩下 2 个本来就是低置信度，交给 OCR / 手点。
 * ========================================================================= */

/* ---- 识别库 / 语言包：本地 public/ocr/ 优先，没有就走 CDN ---- */
const LOCAL = `${import.meta.env.BASE_URL}ocr/`
const CDN_LIB = 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/'
const CDN_CORE = 'https://cdn.jsdelivr.net/npm/tesseract.js-core@5.1.0/'
const CDN_LANG = 'https://tessdata.projectnaptha.com/4.0.0'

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
      const src = (await hasLocal('tesseract.min.js')) ? LOCAL + 'tesseract.min.js' : CDN_LIB + 'tesseract.min.js'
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

/* ---- 名字模糊匹配：OCR 出来的字可能是错的（玛微卡 → 玛薇卡） ---- */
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

const clean = (s) =>
  String(s || '')
    .replace(/Lv\.?\s*\d+/gi, '')
    .replace(/[（(][^）)]*[）)]/g, '')
    .replace(/[^\u4e00-\u9fa5A-Za-z·]/g, '')
    .replace(/[·・.]/g, '')

function matchName(raw, names) {
  const q = clean(raw)
  if (q.length < 2) return null
  let best = null
  for (const name of names) {
    const target = clean(name)
    if (!target) continue
    const d = editDistance(q, target, 3)
    if (d > 3) continue
    if (!best || d < best.d || (d === best.d && target.length > best.name.length)) best = { name, d }
  }
  if (!best) return null
  const limit = best.name.length <= 3 ? 1 : 2
  return best.d <= limit ? best.name : null
}

/* 相对图片宽度的几何比例（量自 1440 宽的米游社分享图） */
const GEO = {
  band: [0.085, 0.272],   // 切行用的取样带（第一列头像那一条）
  col: [0.0847, 0.5188],  // 两列头像的左边
  size: 0.1861,           // 头像方块边长
  inset: 0.0111,          // 头像相对行顶的内缩
  minRow: 0.104,          // 行高下限
  minGap: 0.0139,         // 白缝高度下限
  nameDx: 0.0278,         // 名字区相对头像右边的偏移
  nameW: 0.24,
  nameY: 0.012,
  nameH: 0.05,
}
/* 判定「白纸」：够亮 + 够灰 */
const isPaper = (r, g, b) => {
  const mx = Math.max(r, g, b)
  const mn = Math.min(r, g, b)
  return mx > 232 && (mx - mn) / mx < 0.1
}

let descTask = null
function loadDesc() {
  if (window.AVATAR_DESC) return Promise.resolve(window.AVATAR_DESC)
  if (!descTask) {
    descTask = loadGlobalScript('data/avatar-desc.js', 'AVATAR_DESC').catch((err) => {
      descTask = null
      throw err
    })
  }
  return descTask
}

/* 指纹：base64(int8 灰度) + 十六进制掩码 → Float32Array + Uint8Array */
function decodeDesc(raw) {
  const S = raw.s || 16
  const Q = raw.q || 40
  return (raw.items || []).map(([name, hex, b64]) => {
    const bin = atob(b64)
    const v = new Float32Array(S * S)
    const m = new Uint8Array(S * S)
    for (let i = 0; i < v.length; i++) {
      v[i] = ((bin.charCodeAt(i) << 24) >> 24) / Q
      m[i] = (parseInt(hex[i >> 2] || '0', 16) >> (i & 3)) & 1
    }
    return { name, v, m }
  })
}

/* 一张图 → 每行两列的头像方块坐标 */
function findCells(bmp) {
  const W = bmp.width
  const H = bmp.height
  const tw = 360
  const th = Math.max(1, Math.round((H * tw) / W))
  const thumb = document.createElement('canvas')
  thumb.width = tw
  thumb.height = th
  const tctx = thumb.getContext('2d', { willReadFrequently: true })
  tctx.drawImage(bmp, 0, 0, tw, th)
  const px = tctx.getImageData(0, 0, tw, th).data

  const bx1 = Math.round(GEO.band[0] * tw)
  const bx2 = Math.round(GEO.band[1] * tw)
  const fr = new Float32Array(th)
  for (let y = 0; y < th; y++) {
    let paper = 0
    let all = 0
    for (let x = bx1; x < bx2; x++) {
      const i = (y * tw + x) * 4
      all++
      if (isPaper(px[i], px[i + 1], px[i + 2])) paper++
    }
    fr[y] = paper / Math.max(1, all)
  }

  const minGap = Math.max(2, Math.round(GEO.minGap * tw))
  const minRow = Math.max(8, Math.round(GEO.minRow * tw))
  const gaps = []
  let st = null
  for (let y = 0; y < th; y++) {
    if (fr[y] > 0.82 && st === null) st = y
    if (fr[y] <= 0.82 && st !== null) {
      if (y - st >= minGap) gaps.push([st, y])
      st = null
    }
  }

  const scale = W / tw
  const size = Math.round(GEO.size * W)
  const inset = Math.round(GEO.inset * W)
  const cells = []
  for (let i = 0; i < gaps.length - 1; i++) {
    const a = gaps[i][1]
    const b = gaps[i + 1][0]
    if (b - a < minRow) continue
    const y = Math.round(a * scale) + inset
    for (let c = 0; c < 2; c++) {
      cells.push({ x: Math.round(GEO.col[c] * W), y, size })
    }
  }
  return cells
}

/* 切一格 → 16×16 归一化灰度 */
function cellVec(bmp, cell, S, canvas, ctx) {
  ctx.drawImage(bmp, cell.x, cell.y, cell.size, cell.size, 0, 0, S, S)
  const d = ctx.getImageData(0, 0, S, S).data
  const v = new Float32Array(S * S)
  let mu = 0
  for (let i = 0, p = 0; i < v.length; i++, p += 4) {
    v[i] = 0.299 * d[p] + 0.587 * d[p + 1] + 0.114 * d[p + 2]
    mu += v[i]
  }
  mu /= v.length
  let sd = 0
  for (let i = 0; i < v.length; i++) sd += (v[i] - mu) ** 2
  sd = Math.sqrt(sd / v.length) || 1
  for (let i = 0; i < v.length; i++) v[i] = (v[i] - mu) / sd
  return v
}

/* 认不准的格子 → 裁名字区放大 3 倍，交给 OCR */
function nameCrop(bmp, cell) {
  const W = bmp.width
  const x = Math.round(cell.x + cell.size + GEO.nameDx * W)
  const y = Math.round(cell.y + GEO.nameY * W)
  const w = Math.round(GEO.nameW * W)
  const h = Math.round(GEO.nameH * W)
  const k = 3
  const cv = document.createElement('canvas')
  cv.width = w * k
  cv.height = h * k
  const ctx = cv.getContext('2d')
  ctx.imageSmoothingEnabled = true
  ctx.drawImage(bmp, x, y, w, h, 0, 0, cv.width, cv.height)
  return cv.toDataURL('image/png')
}

/* 指纹比对：带掩码的平方差，越小越像 */
function nearest(vec, desc) {
  let b1 = { d: 1e9, name: '' }
  let b2 = { d: 1e9, name: '' }
  for (const r of desc) {
    let s = 0
    for (let i = 0; i < vec.length; i++) if (r.m[i]) s += (vec[i] - r.v[i]) ** 2
    if (s < b1.d) {
      b2 = b1
      b1 = { d: s, name: r.name }
    } else if (s < b2.d) {
      b2 = { d: s, name: r.name }
    }
  }
  return [b1, b2]
}

/* 头像认不准的判定：绝对距离太大，或者第二名咬得太紧 */
const UNSAFE_D = 95
const UNSAFE_GAP = 22

/**
 * 识别一张米游社角色图。
 * @param {File|Blob} file
 * @param {string[]} names 角色名白名单（字典里的角色）
 * @param {(p:{stage:string,value:number})=>void} onProgress
 */
export async function recognizeCharacters(file, names, onProgress) {
  const bmp = await createImageBitmap(file)
  const desc = decodeDesc(await loadDesc())
  const S = 16
  const canvas = document.createElement('canvas')
  canvas.width = S
  canvas.height = S
  const ctx = canvas.getContext('2d', { willReadFrequently: true })

  const cells = findCells(bmp)
  if (cells.length < 4) {
    bmp.close?.()
    throw new Error('没找到角色卡片 —— 要用米游社「分享角色图」生成的那张长图')
  }
  const found = new Set()
  const unsure = []

  /* 1) 头像比对 */
  for (let i = 0; i < cells.length; i++) {
    if ((i & 15) === 0) onProgress?.({ stage: 'match', value: i / Math.max(1, cells.length) })
    const [b1, b2] = nearest(cellVec(bmp, cells[i], S, canvas, ctx), desc)
    if (!names.includes(b1.name)) continue
    if (b1.d <= UNSAFE_D && b2.d - b1.d >= UNSAFE_GAP) found.add(b1.name)
    else unsure.push({ cell: cells[i], guess: b1.name })
  }

  /* 2) 拿不准的，用名字兜底 */
  let text = ''
  /* 拿不准的太多 = 这张图多半不是分享图 / 被裁过，别一格一格 OCR（会慢到没边） */
  if (unsure.length && unsure.length <= 24) {
    try {
      const T = await loadLib()
      const worker = await T.createWorker('chi_sim', 1, {
        workerPath: (await hasLocal('worker.min.js')) ? LOCAL + 'worker.min.js' : CDN_LIB + 'worker.min.js',
        corePath: (await hasLocal('tesseract-core-simd-lstm.wasm.js')) ? LOCAL : CDN_CORE,
        langPath: (await hasLocal('chi_sim.traineddata.gz')) ? LOCAL.replace(/\/$/, '') : CDN_LANG,
        logger: (m) => {
          if (m.status === 'recognizing text') onProgress?.({ stage: 'ocr', value: m.progress || 0 })
        },
      })
      try {
        await worker.setParameters?.({ tessedit_pageseg_mode: '7' })
        const parts = []
        for (let i = 0; i < unsure.length; i++) {
          onProgress?.({ stage: 'ocr', value: i / unsure.length })
          const { data } = await worker.recognize(nameCrop(bmp, unsure[i].cell))
          parts.push(data.text || '')
          const hit = matchName(data.text || '', names)
          if (hit) found.add(hit)
        }
        text = parts.join('\n')
      } finally {
        worker.terminate?.()
      }
    } catch {
      /* OCR 起不来就算了：头像那一路的结果照样能用 */
    }
  }

  bmp.close?.()
  onProgress?.({ stage: 'done', value: 1 })
  return { names: [...found], text }
}
