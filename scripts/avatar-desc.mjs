/* =========================================================================
 * 生成 / 增量更新 public/data/avatar-desc.js（头像指纹）
 * -------------------------------------------------------------------------
 * 挂在 package.json 的 prebuild 上：每次 npm run build 之前自动跑一次，
 * 所以**字典加了新角色，什么都不用做**，下次部署自动补上指纹。
 *
 * 逻辑：
 *   ① 读现有指纹文件 → 已经有哪些角色；
 *   ② 拉字典（src/config.js 里那个 IMAGE_DICT_URL）→ 字典里有哪些角色；
 *   ③ 只补「字典有、指纹没有」的角色。
 *      图源顺序**跟字典一致**：主源 lunaris（webp）优先，取不到才退 yatta（png）；
 *      条目带 alt: true 的（如夏洛蒂）先走备用源 —— 和页面上的取图规则同一条。
 *      实测两家的同一张图标算出来的指纹距离只有 0.3–2.4（不同角色之间是 100+），
 *      所以混着用不影响识别。
 *   没有任何新角色时 1 秒内退出；网络挂了就原样保留，绝不让构建失败。
 *
 * 指纹格式（和浏览器那边一致）：16×16 灰度、均值方差归一化、×40 量化成 int8，
 * 再 base64；掩码（透明格）用十六进制，每 4 格一个字符。
 * ========================================================================= */
import fs from 'node:fs'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)

const OUT = 'public/data/avatar-desc.js'
const S = 16
const Q = 40
const TIMEOUT = 20000

/* 解码：优先 sharp（webp / png 都吃）；没装成就退 pngjs（只能 png，等于只走 yatta） */
let decode = null
try {
  const sharp = (await import('sharp')).default
  sharp.cache(false)
  decode = async (buf) => {
    const { data, info } = await sharp(buf).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
    return { data, width: info.width, height: info.height }
  }
} catch {
  const { PNG } = require('pngjs')
  decode = async (buf) => {
    try {
      const im = PNG.sync.read(buf)
      return { data: im.data, width: im.width, height: im.height }
    } catch {
      return null
    }
  }
  console.log('[avatar-desc] 没装 sharp，只认 PNG（等于只用 yatta）')
}

function dictUrl() {
  try {
    const src = fs.readFileSync('src/config.js', 'utf8')
    const m = src.match(/IMAGE_DICT_URL\s*=\s*['"]([^'"]+)['"]/)
    return m ? m[1] : ''
  } catch {
    return ''
  }
}

async function grab(url, asText = false) {
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT)
  try {
    const res = await fetch(url, { signal: ctrl.signal, headers: { 'User-Agent': 'avatar-desc-bot' } })
    if (!res.ok) return null
    return asText ? await res.text() : Buffer.from(await res.arrayBuffer())
  } catch {
    return null
  } finally {
    clearTimeout(timer)
  }
}

/* 文件里只有一句 `window.AVATAR_DESC = {…}`，塞个空对象进去跑一下就行 */
function runInSandbox(src) {
  const scope = {}
  try {
    new Function('window', src)(scope)
  } catch {
    return null
  }
  return scope
}

function loadExisting() {
  try {
    const scope = runInSandbox(fs.readFileSync(OUT, 'utf8'))
    const d = scope && scope.AVATAR_DESC
    if (!d || !Array.isArray(d.items)) return null
    return { s: d.s || S, q: d.q || Q, items: d.items, skip: Array.isArray(d.skip) ? d.skip : [] }
  } catch {
    return null
  }
}

function descFromImage(im) {
  const vec = new Float32Array(S * S)
  const mask = new Uint8Array(S * S)
  const cw = im.width / S
  const ch = im.height / S
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      let sum = 0
      let n = 0
      let as = 0
      let an = 0
      for (let yy = Math.floor(y * ch); yy < Math.floor((y + 1) * ch); yy++) {
        for (let xx = Math.floor(x * cw); xx < Math.floor((x + 1) * cw); xx++) {
          const i = (yy * im.width + xx) * 4
          sum += 0.299 * im.data[i] + 0.587 * im.data[i + 1] + 0.114 * im.data[i + 2]
          n++
          as += im.data[i + 3]
          an++
        }
      }
      vec[y * S + x] = sum / Math.max(1, n)
      mask[y * S + x] = as / Math.max(1, an) > 120 ? 1 : 0
    }
  }
  let mu = 0
  let c = 0
  for (let i = 0; i < vec.length; i++) {
    if (mask[i]) {
      mu += vec[i]
      c++
    }
  }
  mu /= Math.max(1, c)
  let sd = 0
  for (let i = 0; i < vec.length; i++) if (mask[i]) sd += (vec[i] - mu) ** 2
  sd = Math.sqrt(sd / Math.max(1, c)) || 1

  const bytes = Buffer.alloc(S * S)
  for (let i = 0; i < vec.length; i++) {
    bytes[i] = Math.max(-127, Math.min(127, Math.round(((vec[i] - mu) / sd) * Q))) & 0xff
  }
  let hex = ''
  for (let i = 0; i < mask.length; i += 4) {
    hex += ((mask[i] | (mask[i + 1] << 1) | (mask[i + 2] << 2) | (mask[i + 3] << 3)) & 15).toString(16)
  }
  return [bytes.toString('base64'), hex]
}

function writeDesc(items, skips) {
  const head = [`  s: ${S}`, `  q: ${Q}`]
  if (skips && skips.size) head.push(`  skip: ${JSON.stringify([...skips])}`)
  const text = `window.AVATAR_DESC = {\n${head.join(',\n')},\n  items: [\n${items
    .map((it) => '    ' + JSON.stringify(it))
    .join(',\n')}\n  ]\n};\n`
  fs.mkdirSync('public/data', { recursive: true })
  fs.writeFileSync(OUT, text)
}

const url = dictUrl()
if (!url) {
  console.log('[avatar-desc] src/config.js 里没找到 IMAGE_DICT_URL，跳过')
  process.exit(0)
}

const src = await grab(url, true)
if (!src) {
  console.log('[avatar-desc] 字典拉不到，保留现有指纹')
  process.exit(0)
}

const scope = runInSandbox(src)
const dict = (scope && scope.IMAGE_DICT) || {}
const chars = dict.characters || {}
const cfg = (dict.config && dict.config.characters) || {}

/* 图源顺序跟字典一致：条目带 alt: true 的先备用源，其余主源优先，取不到再退备用源 */
function sourcesOf(item) {
  const primary = item.alt && cfg.alt ? cfg.alt : cfg
  const out = []
  for (const s of [primary, cfg.alt]) {
    if (!s || !s.prefix) continue
    const u = s.prefix + item.code + (s.ext || '')
    if (!out.includes(u)) out.push(u)
  }
  return out
}

const existing = loadExisting() || { s: S, q: Q, items: [], skip: [] }
const have = new Set(existing.items.map((it) => it[0]))
const skip = new Set(existing.skip)

/* 旅行者一家（order === 1）不进这个页面，不用给指纹 */
const missing = Object.entries(chars)
  .map(([k, v]) => ({ name: v.name || k, code: v.key || '', alt: !!v.alt, order: v.order }))
  .filter((x) => x.code && x.order !== 1 && !have.has(x.name) && !skip.has(x.name))

if (!missing.length) {
  console.log(`[avatar-desc] 没有新角色（已有 ${have.size} 个），跳过`)
  process.exit(0)
}

const added = []
const byHost = {}
for (const it of missing) {
  let done = false
  for (const iconSrc of sourcesOf(it)) {
    const buf = await grab(iconSrc)
    if (!buf) continue
    try {
      const im = await decode(buf)
      if (!im) continue
      const [b64, hex] = descFromImage(im)
      added.push([it.name, hex, b64])
      const host = iconSrc.replace(/^https?:\/\//, '').split('/')[0]
      byHost[host] = (byHost[host] || 0) + 1
      done = true
      break
    } catch {
      /* 这个源解不了，试下一个 */
    }
  }
  if (!done) {
    /* 两个源都没有这张图（还没实装的角色）→ 记下来，以后每次构建不再重试 */
    console.log(`[avatar-desc] 取不到图，记为跳过：${it.name}（${it.code}）`)
    skip.add(it.name)
  }
}

if (!added.length) {
  if (skip.size) writeDesc(existing.items, skip)
  console.log('[avatar-desc] 一个新角色的图都没取到，保留原样')
  process.exit(0)
}

writeDesc([...existing.items, ...added], skip)
const where = Object.entries(byHost).map(([h, n]) => `${h} ${n}`).join(' / ')
console.log(`[avatar-desc] 新增 ${added.length} 个（${where}）：${added.map((a) => a[0]).join('、')}`)
