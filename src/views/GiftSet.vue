<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { ArrowDown, ArrowUp, Delete, Download, Search, Upload } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import { charAvatarUrl, loadGlobalScript, loadGiftSetData, recognizeCharacters } from '../composables/useData.js'
import { IMAGE_DICT_URL } from '../config.js'

const KEY_OWNED = 'genshin_homeworld_gift_sets_owned_v1'
const KEY_COMPLETED = 'genshin_homeworld_gift_sets_completed_v1'
const KEY_UID = 'genshin_homeworld_gift_sets_uid_v1'

/* 旅行者一家（本体 + 冰 / 火 / 雷 …各元素变体）不进这个页面。
   字典里 order === 1 的就是它们（见下方枚举 dict.characters 那行），
   这里按名字前缀兜底 —— 存档里可能还留着旧的「旅行者·冰」，得一并滤掉。 */
const EXCLUDED = /^(旅行者|奇偶)/

const loading = ref(true)
const errorMsg = ref('')
const sets = ref([])
const regions = ref([])
let imageConfig = null

const charByName = reactive(new Map())
const charAvatar = reactive(new Map())
const charDescNames = ref([])

const owned = ref([])
const completed = ref({})
const uid = ref('')

const search = ref('')
const charSearch = ref('')
const regionFilter = ref('all')
const typeFilter = ref('all')
const statusFilter = ref('all')

const expandedKeys = reactive(new Set())

const charCollapsed = ref(false)
const recommendCollapsed = ref(false)
const allCollapsed = ref(false)

/* el-collapse 用「展开项的 name 数组」表达状态，这里跟上面三个布尔值互转，
   脚本里那几处 charCollapsed.value = ... 不用改 */
const COLLAPSE_KEYS = [
  ['char', charCollapsed],
  ['recommend', recommendCollapsed],
  ['all', allCollapsed],
]
const activeCollapse = computed(() =>
  COLLAPSE_KEYS.filter(([, c]) => !c.value).map(([k]) => k),
)
function onCollapseChange(names) {
  for (const [k, c] of COLLAPSE_KEYS) c.value = !names.includes(k)
}

const resetOpen = ref(false)
const fileInput = ref(null)

const STATUS_OPTIONS = [
  { value: 'all', label: '全部状态' },
  { value: 'done', label: '已完成' },
  { value: 'achieved', label: '已送完' },
  { value: 'incomplete', label: '未完成' },
]

const regionOptions = computed(() => [
  { value: 'all', label: '全部地区' },
  ...regions.value.map((r) => ({ value: r, label: r })),
])

const typeOptions = [
  { value: 'all', label: '全部类型' },
  { value: 'interior', label: '室内' },
  { value: 'exterior', label: '室外' },
]

const pad2 = (n) => String(n).padStart(2, '0')
const todayStr = () => {
  const d = new Date()
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`
}
const todayFileStr = () => todayStr().replace(/-/g, '')
const typeLabel = (t) => (t === 'exterior' ? '室外' : t === 'interior' ? '室内' : '?')
const getOrder = (name) => charByName.get(name)?.order ?? 9999

const sanitizeOwned = (list) =>
  Array.isArray(list) ? list.filter((x) => typeof x === 'string' && !EXCLUDED.test(x)) : []

const cardMap = computed(() => {
  const ownedSet = new Set(owned.value)
  const map = new Map()

  for (const set of sets.value) {
    const chars = (Array.isArray(set.preferredCharacters) ? set.preferredCharacters : [])
      .filter((c) => !EXCLUDED.test(c))
      .slice()
      .sort((a, b) => getOrder(a) - getOrder(b))

    const doneArr = completed.value[set.key] || []
    const ownedChars = chars.filter((c) => ownedSet.has(c))
    let progress

    if (!ownedChars.length) {
      progress = { status: 'unowned', text: '未拥有角色', completed: false }
    } else {
      const doneOwned = ownedChars.filter((c) => doneArr.includes(c))
      const allDone = doneOwned.length === ownedChars.length
      if (allDone && ownedChars.length === chars.length)
        progress = { status: 'done', text: '已完成', completed: true }
      else if (allDone) progress = { status: 'achieved', text: '已送完', completed: true }
      else
        progress = {
          status: 'incomplete',
          text: `${doneOwned.length} / ${ownedChars.length}`,
          completed: false,
        }
    }

    map.set(set.key, {
      chars,
      progress,
      done: doneArr,
      thumb: set.key && imageConfig ? imageConfig.prefix + set.key + imageConfig.ext : '',
    })
  }
  return map
})

const recommendations = computed(() => {
  const ownedSet = new Set(owned.value)
  if (!ownedSet.size) return []

  const candidates = []
  for (const set of sets.value) {
    const info = cardMap.value.get(set.key)
    if (!info || !info.chars.length) continue

    const ownedInSet = info.chars.filter((c) => ownedSet.has(c))
    if (!ownedInSet.length) continue

    const pending = ownedInSet.filter((c) => !info.done.includes(c))
    if (!pending.length) continue

    candidates.push({
      set,
      pendingCount: pending.length,
      ratio: ownedInSet.length / info.chars.length,
    })
  }

  candidates.sort((a, b) => {
    if (b.pendingCount !== a.pendingCount) return b.pendingCount - a.pendingCount
    if (b.ratio !== a.ratio) return b.ratio - a.ratio
    return (a.set.id ?? 0) - (b.set.id ?? 0)
  })

  return candidates.slice(0, 5).map((c) => c.set)
})

const filteredSets = computed(() => {
  const kw = search.value.trim().toLowerCase()
  const out = []

  for (const s of sets.value) {
    if (regionFilter.value !== 'all' && s.region !== regionFilter.value) continue
    if (typeFilter.value !== 'all' && s.type !== typeFilter.value) continue

    const info = cardMap.value.get(s.key)
    if (statusFilter.value !== 'all' && info?.progress.status !== statusFilter.value) continue

    if (kw) {
      const chars = s.preferredCharacters || []
      const hitName = (s.name || '').toLowerCase().includes(kw)
      const hitChar = chars.some((c) => c.toLowerCase().includes(kw))
      if (!hitName && !hitChar) continue
    }
    out.push(s)
  }

  return out.sort((a, b) => (a.id ?? 0) - (b.id ?? 0))
})

const visibleCharNames = computed(() => {
  const q = charSearch.value.trim().toLowerCase()
  return charDescNames.value.filter((n) => !q || n.toLowerCase().includes(q))
})

function loadStored() {
  try {
    const o = localStorage.getItem(KEY_OWNED)
    owned.value = sanitizeOwned(o ? JSON.parse(o) : [])
  } catch {
    owned.value = []
  }

  try {
    const raw = localStorage.getItem(KEY_COMPLETED)
    const obj = raw ? JSON.parse(raw) : {}
    const out = {}
    if (obj && typeof obj === 'object' && !Array.isArray(obj)) {
      for (const k in obj) {
        if (Array.isArray(obj[k])) out[k] = sanitizeOwned(obj[k])
      }
    }
    completed.value = out
  } catch {
    completed.value = {}
  }

  try {
    uid.value = localStorage.getItem(KEY_UID) || ''
  } catch {
    uid.value = ''
  }
}

function saveOwned() {
  try {
    localStorage.setItem(KEY_OWNED, JSON.stringify(owned.value))
  } catch {}
}
function saveCompleted() {
  try {
    localStorage.setItem(KEY_COMPLETED, JSON.stringify(completed.value))
  } catch {}
}
function saveUid() {
  try {
    if (uid.value) localStorage.setItem(KEY_UID, uid.value)
    else localStorage.removeItem(KEY_UID)
  } catch {}
}

function toggleOwned(name) {
  if (!name || EXCLUDED.test(name)) return
  const i = owned.value.indexOf(name)
  if (i >= 0) owned.value.splice(i, 1)
  else owned.value.push(name)
  saveOwned()
}

function toggleExpand(key) {
  if (!key) return
  if (expandedKeys.has(key)) expandedKeys.delete(key)
  else expandedKeys.add(key)
}

function toggleSetChar(set, name) {
  if (!set?.key || !name || EXCLUDED.test(name)) return

  if (!owned.value.includes(name)) {
    ElMessage.error(`未拥有「${name}」，先去上面的角色栏勾选`)
    return
  }
  if (!(set.preferredCharacters || []).includes(name)) return

  const cur = completed.value[set.key] ? [...completed.value[set.key]] : []
  const i = cur.indexOf(name)
  if (i >= 0) cur.splice(i, 1)
  else cur.push(name)

  const next = { ...completed.value }
  if (cur.length) next[set.key] = cur
  else delete next[set.key]
  completed.value = next

  saveCompleted()
}

function onUidInput(val) {
  const cleaned = val.replace(/\D/g, '').slice(0, 15)
  uid.value = cleaned
  saveUid()
}

function exportArchive() {
  if (!owned.value.length && !Object.keys(completed.value).length) {
    ElMessage.error('还没有可导出的记录')
    return
  }

  const validKeys = new Set(sets.value.map((s) => s.key))
  const filteredCompleted = {}
  for (const key in completed.value) {
    if (!validKeys.has(key)) continue
    const arr = completed.value[key]
    if (arr?.length) filteredCompleted[key] = arr.slice()
  }

  const payload = {
    schema: 'genshin-homeworld-gift-sets',
    uid: uid.value.trim(),
    exportedAt: todayStr(),
    owned: owned.value.slice(),
    completed: filteredCompleted,
  }

  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json;charset=utf-8',
  })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = uid.value.trim()
    ? `赠礼套装存档记录-${uid.value.trim()}-${todayFileStr()}.json`
    : `赠礼套装存档记录-${todayFileStr()}.json`
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)

  ElMessage.success('已导出存档')
}

function importData(text) {
  let data
  try {
    data = JSON.parse(text)
  } catch {
    throw new Error('JSON 格式错误')
  }
  if (!data || typeof data !== 'object') throw new Error('存档格式无效')
  if (data.schema && data.schema !== 'genshin-homeworld-gift-sets')
    throw new Error('存档 schema 不匹配')
  if (!Array.isArray(data.owned)) throw new Error('缺少 owned 数组')
  if (data.completed && (typeof data.completed !== 'object' || Array.isArray(data.completed)))
    throw new Error('completed 格式错误')

  const validKeys = new Set(sets.value.map((s) => s.key))

  owned.value = sanitizeOwned(data.owned)

  const next = {}
  if (data.completed) {
    for (const key in data.completed) {
      if (!validKeys.has(key)) continue
      if (!Array.isArray(data.completed[key])) continue
      next[key] = sanitizeOwned(data.completed[key])
    }
  }
  completed.value = next

  uid.value = typeof data.uid === 'string' ? data.uid : ''

  saveOwned()
  saveCompleted()
  saveUid()

  search.value = ''
  regionFilter.value = 'all'
  typeFilter.value = 'all'
  statusFilter.value = 'all'
  charSearch.value = ''
  charCollapsed.value = owned.value.length > 0

  ElMessage.success(`已导入：${owned.value.length} 个角色`)
}

function onImportFile(ev) {
  const file = ev.target.files?.[0]
  if (!file) return
  const reader = new FileReader()
  reader.onload = () => {
    try {
      importData(reader.result)
    } catch (err) {
      ElMessage.error(`导入失败：${err.message}`)
    }
    ev.target.value = ''
  }
  reader.readAsText(file)
}

/* el-dialog 的按钮不会自己关弹窗（原来 Modal 组件会），确认后补一下 */
function confirmReset() {
  doReset()
  resetOpen.value = false
}

function doReset() {
  owned.value = []
  completed.value = {}
  uid.value = ''
  expandedKeys.clear()

  saveOwned()
  saveCompleted()
  saveUid()

  search.value = ''
  regionFilter.value = 'all'
  typeFilter.value = 'all'
  statusFilter.value = 'all'
  charSearch.value = ''
  charCollapsed.value = false

  ElMessage.success('已重置')
}

/* ---------------- 米游社角色图导入 ---------------- */
const importOpen = ref(false)
const importInput = ref(null)
const importing = ref(false)
const importProgress = ref(0)
const importResult = ref([])
const importPicked = ref([])

function openImport() {
  importResult.value = []
  importPicked.value = []
  importProgress.value = 0
  importing.value = false
  importOpen.value = true
}

function toggleImportPick(name) {
  const i = importPicked.value.indexOf(name)
  if (i >= 0) importPicked.value.splice(i, 1)
  else importPicked.value.push(name)
}

async function onImportImage(e) {
  const file = e.target.files?.[0]
  e.target.value = ''
  if (!file) return
  importing.value = true
  importProgress.value = 0
  try {
    /* 白名单 = 字典里的角色（旅行者一家已经在 charDescNames 里排除了） */
    const list = charDescNames.value.slice()
    const res = await recognizeCharacters(file, list, (p) => {
      /* 先头像比对（快），拿不准的才走 OCR */
      if (p.stage === 'match') importProgress.value = Math.min(0.6, p.value * 0.6)
      else if (p.stage === 'ocr') importProgress.value = Math.min(0.95, 0.6 + p.value * 0.35)
    })
    if (!res.names.length) {
      ElMessage.warning('没认出角色名 —— 换米游社「分享角色图」生成的那张原图再试')
      return
    }
    importResult.value = list.filter((n) => res.names.includes(n))
    importPicked.value = importResult.value.slice()
    ElMessage.success(`认出 ${res.names.length} 个角色`)
  } catch (err) {
    ElMessage.error('识别失败：' + (err?.message || '未知错误'))
  } finally {
    importing.value = false
    importProgress.value = 1
  }
}

function applyImport(mode) {
  const picked = sanitizeOwned(importPicked.value.slice())
  if (!picked.length) return
  const next = mode === 'replace' ? picked : sanitizeOwned([...owned.value, ...picked])
  owned.value = next
  saveOwned()
  charCollapsed.value = true
  importOpen.value = false
  ElMessage.success(mode === 'replace' ? `已替换为 ${picked.length} 个角色` : `已加入 ${picked.length} 个角色`)
}

onMounted(async () => {
  try {
    const data = await loadGiftSetData()
    const dict = await loadGlobalScript(IMAGE_DICT_URL, 'IMAGE_DICT').catch(() => null)

    imageConfig = data?.config?.image || null
    sets.value = Array.isArray(data?.sets) ? data.sets.slice() : []
    regions.value = Array.isArray(data?.regions) ? data.regions.slice() : []

    if (dict?.characters) {
      const cfg = dict.config?.characters
      const tmp = new Map()
      for (const [key, item] of Object.entries(dict.characters)) {
        if (!item?.name || item.order === 1) continue
        tmp.set(item.name, { key, order: item.order ?? 9999 })

        const url = charAvatarUrl(item, cfg)
        if (url) charAvatar.set(item.name, url)
      }
      tmp.forEach((v, k) => charByName.set(k, v))
      charDescNames.value = Array.from(tmp.entries())
        .sort((a, b) => a[1].order - b[1].order)
        .map(([name]) => name)
        /* 倒序：新角色排在前面（字典 order 是升序，老角色在前） */
        .reverse()
    }

    loadStored()
    charCollapsed.value = owned.value.length > 0
    loading.value = false
  } catch (e) {
    errorMsg.value = e?.message || '未知错误'
    loading.value = false
  }
})
</script>

<template>
  <el-container class="ah-shell" direction="vertical">
    <el-header class="ah-shell__bar ah-shell__bar--row">
      <el-input
        v-model="uid"
        aria-label="UID"
        placeholder="UID"
        inputmode="numeric"
        maxlength="15"
        spellcheck="false"
        class="ah-uid shrink-0"
        @input="onUidInput"
      />
      <div class="flex flex-1 justify-end gap-2">
        <el-button size="small" @click="exportArchive">
          <el-icon><Download /></el-icon>
          <span>导出</span>
        </el-button>
        <el-button size="small" @click="fileInput?.click()">
          <el-icon><Upload /></el-icon>
          <span>导入</span>
        </el-button>
      </div>
      <input
        ref="fileInput"
        type="file"
        accept=".json,application/json"
        class="hidden"
        aria-hidden="true"
        tabindex="-1"
        @change="onImportFile"
      />
    </el-header>

    <el-scrollbar class="min-h-0 flex-1">
      <div>
      <el-skeleton v-if="loading" class="p-3" :rows="3" animated />

      <div v-else-if="errorMsg" class="grid justify-items-center gap-3 p-8 text-center">
        <el-text class="ah-text-danger font-semibold ah-text-block">数据加载失败</el-text>
        <el-text size="small" class="ah-text-muted ah-text-block">{{ errorMsg }}</el-text>
        <el-button size="small" @click="() => location.reload()">
          <span>重新加载</span>
        </el-button>
      </div>

      <template v-else>
        <el-collapse
          :model-value="activeCollapse"
          @change="onCollapseChange"
          class="ah-gift__collapse"
        >
          <el-collapse-item name="char">
            <template #title>
              <el-text class="ah-text-ink font-semibold">我的角色</el-text>
              <el-text size="small" class="ah-text-muted ah-text-gap">{{ owned.length }}</el-text>
            </template>
            <div class="grid gap-2">
            <div class="flex items-center gap-2">
              <el-input
                v-model="charSearch"
                placeholder="搜索角色"
                aria-label="搜索角色"
                clearable
                class="min-w-0 flex-1"
                autocomplete="off"
                spellcheck="false"
              >
                <template #prefix>
                  <el-icon><Search /></el-icon>
                </template>
              </el-input>

              <el-button class="shrink-0" title="从米游社角色图导入" @click="openImport">
                <el-icon class="mr-1"><Upload /></el-icon>
                <span>导入角色图</span>
              </el-button>
            </div>

            <div class="grid grid-cols-[repeat(auto-fit,minmax(48px,1fr))] gap-2">
              <el-check-tag
                v-for="name in visibleCharNames"
                :key="name"
                :checked="owned.includes(name)"
                class="ah-gift__char"
                :class="{ 'opacity-50': !owned.includes(name) }"
                :title="name"
                @change="toggleOwned(name)"
              >
                <span
                  class="relative grid size-8 place-items-center overflow-hidden rounded-ctl bg-thumb text-[10px] font-semibold text-muted"
                >
                  <span aria-hidden="true">{{ name.charAt(0) }}</span>
                  <img
                    v-if="charAvatar.get(name)"
                    :src="charAvatar.get(name)"
                    alt=""
                    loading="lazy"
                    class="absolute inset-0 size-full object-cover"
                    @error="(ev) => ev.target.remove()"
                  />
                </span>
                <span class="w-full break-all text-center text-[10px] leading-tight text-muted">
                  {{ name }}
                </span>
              </el-check-tag>
            </div>
          </div>
          </el-collapse-item>

          <el-collapse-item v-if="recommendations.length" name="recommend">
            <template #title>
              <el-text class="ah-text-ink font-semibold">推荐套装</el-text>
              <el-text size="small" class="ah-text-muted ah-text-gap">前 {{ recommendations.length }}</el-text>
            </template>
            <div class="grid gap-2">
            <article
              v-for="s in recommendations"
              :key="`r-${s.key}`"
              class="rounded-panel border border-line bg-surface"
            >
              <div
                role="button"
                tabindex="0"
                class="flex w-full items-center gap-2 p-2 text-left focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent"
                :aria-expanded="expandedKeys.has(s.key)"
                @click="toggleExpand(s.key)"
                @keydown.enter.prevent="toggleExpand(s.key)"
                @keydown.space.prevent="toggleExpand(s.key)"
              >

                <span
                  class="relative h-9 shrink-0 overflow-hidden rounded-ctl bg-thumb"
                  style="aspect-ratio: 2 / 1"
                >
                  <img
                    v-if="cardMap.get(s.key)?.thumb"
                    :src="cardMap.get(s.key).thumb"
                    alt=""
                    loading="lazy"
                    class="size-full object-contain"
                  />
                  <el-tag size="small" type="danger" effect="dark" class="absolute left-0 top-0">
                    推荐
                  </el-tag>
                </span>

                <span class="grid min-w-0 flex-1 gap-1">
                  <span class="truncate text-sm font-medium text-ink">{{ s.name }}</span>
                  <el-text size="small" class="ah-text-muted">{{ s.region }} · {{ typeLabel(s.type) }}</el-text>
                </span>

                <span class="shrink-0 text-xs tabular-nums text-muted">
                  {{ cardMap.get(s.key)?.progress.text }}
                </span>

                <el-icon class="shrink-0 text-muted">
                  <ArrowUp v-if="expandedKeys.has(s.key)" />
                  <ArrowDown v-else />
                </el-icon>
              </div>

              <div v-if="expandedKeys.has(s.key)" class="grid gap-2 border-t border-line p-2">
                <div class="grid grid-cols-[repeat(auto-fit,minmax(48px,1fr))] gap-2">
                  <el-check-tag
                    v-for="name in cardMap.get(s.key)?.chars || []"
                    :key="`${s.key}-${name}`"
                    :checked="(cardMap.get(s.key)?.done || []).includes(name)"
                    class="ah-gift__char"
                    :class="{ 'opacity-50': !owned.includes(name) }"
                    :title="name"
                    @change="toggleSetChar(s, name)"
                  >
                    <span
                      class="relative grid size-8 place-items-center overflow-hidden rounded-ctl bg-thumb text-[10px] font-semibold text-muted"
                    >
                      <span aria-hidden="true">{{ name.charAt(0) }}</span>
                      <img
                        v-if="charAvatar.get(name)"
                        :src="charAvatar.get(name)"
                        alt=""
                        loading="lazy"
                        class="absolute inset-0 size-full object-cover"
                        @error="(ev) => ev.target.remove()"
                      />
                    </span>
                    <span class="w-full break-all text-center text-[10px] leading-tight text-muted">
                      {{ name }}
                    </span>
                  </el-check-tag>
                </div>
              </div>
            </article>
          </div>
          </el-collapse-item>

          <el-collapse-item name="all">
            <template #title>
              <el-text class="ah-text-ink font-semibold">全部套装</el-text>
              <el-text size="small" class="ah-text-muted ah-text-gap">{{ filteredSets.length }} / {{ sets.length }}</el-text>
            </template>
            <div class="grid gap-2">
            <el-input
              v-model="search"
              placeholder="搜索套装名 / 角色名"
              aria-label="搜索套装名 / 角色名"
              clearable
              class="min-w-0"
              autocomplete="off"
              spellcheck="false"
            >
              <template #prefix>
                <el-icon><Search /></el-icon>
              </template>
            </el-input>

            <div class="grid grid-cols-3 gap-2">
              <el-select v-model="regionFilter" placeholder="地区" aria-label="地区" class="w-full">
                <el-option
                  v-for="o in regionOptions"
                  :key="o.value"
                  :label="o.label"
                  :value="o.value"
                />
              </el-select>
              <el-select v-model="typeFilter" placeholder="类型" aria-label="类型" class="w-full">
                <el-option
                  v-for="o in typeOptions"
                  :key="o.value"
                  :label="o.label"
                  :value="o.value"
                />
              </el-select>
              <el-select v-model="statusFilter" placeholder="状态" aria-label="状态" class="w-full">
                <el-option
                  v-for="o in STATUS_OPTIONS"
                  :key="o.value"
                  :label="o.label"
                  :value="o.value"
                />
              </el-select>
            </div>

            <el-empty
              v-if="!filteredSets.length"
              :description="sets.length ? '没有匹配的套装' : '套装数据未加载，请检查 data.js'"
            />

            <article
              v-for="s in filteredSets"
              :key="s.key"
              class="rounded-panel border"
              :class="
                cardMap.get(s.key)?.progress.completed
                  ? 'border-accent bg-sunken/50 opacity-70'
                  : 'border-line bg-surface'
              "
            >
              <div
                role="button"
                tabindex="0"
                class="flex w-full items-center gap-2 p-2 text-left focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent"
                :aria-expanded="expandedKeys.has(s.key)"
                @click="toggleExpand(s.key)"
                @keydown.enter.prevent="toggleExpand(s.key)"
                @keydown.space.prevent="toggleExpand(s.key)"
              >

                <span
                  class="h-9 shrink-0 overflow-hidden rounded-ctl bg-thumb"
                  style="aspect-ratio: 2 / 1"
                >
                  <img
                    v-if="cardMap.get(s.key)?.thumb"
                    :src="cardMap.get(s.key).thumb"
                    alt=""
                    loading="lazy"
                    class="size-full object-contain"
                  />
                </span>

                <span class="grid min-w-0 flex-1 gap-1">
                  <span class="truncate text-sm font-medium text-ink">
                    {{ s.name || '(未命名)' }}
                  </span>
                  <el-text size="small" class="ah-text-muted">{{ s.region }} · {{ typeLabel(s.type) }}</el-text>
                </span>

                <span
                  class="shrink-0 text-xs tabular-nums"
                  :class="
                    cardMap.get(s.key)?.progress.completed ? 'text-accent-strong' : 'text-muted'
                  "
                >
                  {{ cardMap.get(s.key)?.progress.text }}
                </span>

                <el-icon class="shrink-0 text-muted">
                  <ArrowUp v-if="expandedKeys.has(s.key)" />
                  <ArrowDown v-else />
                </el-icon>
              </div>

              <div v-if="expandedKeys.has(s.key)" class="grid gap-2 border-t border-line p-2">
                <div v-if="!cardMap.get(s.key)?.chars.length" class="p-2 text-xs text-muted">
                  无偏好角色数据
                </div>
                <div v-else class="grid grid-cols-[repeat(auto-fit,minmax(48px,1fr))] gap-2">
                  <el-check-tag
                    v-for="name in cardMap.get(s.key).chars"
                    :key="`${s.key}-${name}`"
                    :checked="cardMap.get(s.key).done.includes(name)"
                    class="ah-gift__char"
                    :class="{ 'opacity-50': !owned.includes(name) }"
                    :title="name"
                    @change="toggleSetChar(s, name)"
                  >
                    <span
                      class="relative grid size-8 place-items-center overflow-hidden rounded-ctl bg-thumb text-[10px] font-semibold text-muted"
                    >
                      <span aria-hidden="true">{{ name.charAt(0) }}</span>
                      <img
                        v-if="charAvatar.get(name)"
                        :src="charAvatar.get(name)"
                        alt=""
                        loading="lazy"
                        class="absolute inset-0 size-full object-cover"
                        @error="(ev) => ev.target.remove()"
                      />
                    </span>
                    <span class="w-full break-all text-center text-[10px] leading-tight text-muted">
                      {{ name }}
                    </span>
                  </el-check-tag>
                </div>
              </div>
            </article>
          </div>
          </el-collapse-item>
        </el-collapse>
      </template>
    </div>
    </el-scrollbar>

    <el-footer class="ah-shell__bar ah-shell__bar--bottom safe-bottom">
      <el-button type="danger" class="w-full" @click="resetOpen = true">
        <el-icon><Delete /></el-icon>
        <span>重置全部数据</span>
      </el-button>
    </el-footer>

    <el-dialog
      v-model="resetOpen"
      title="重置全部数据"
      width="min(420px, 88vw)"
      :close-on-click-modal="false"
      :close-on-press-escape="false"
    >
      <el-text size="large" class="ah-text-block">将清空「我拥有的角色」和所有完成记录，此操作不可撤销。</el-text>
      <template #footer>
        <el-button @click="resetOpen = false">取消</el-button>
        <el-button type="danger" @click="confirmReset">重置</el-button>
      </template>
    </el-dialog>

    <!-- 米游社角色图导入 -->
    <el-dialog v-model="importOpen" title="从米游社角色图导入" width="min(560px, 92vw)" :close-on-click-modal="false">
      <div class="grid gap-3">
        <el-text size="small" class="ah-text-muted ah-text-block">
          米游社 → 我的角色 → 分享，把生成的那张长图传上来（多高都行）。按头像比对，认不准的才读名字；全程在本机完成，图片不会上传。
        </el-text>
        <input ref="importInput" type="file" accept="image/*" class="sr-only" @change="onImportImage" />
        <el-button type="primary" :loading="importing" @click="importInput?.click()">
          {{ importing ? '正在识别…' : '选择图片' }}
        </el-button>
        <el-progress v-if="importing" :percentage="Math.round(importProgress * 100)" :stroke-width="6" />
        <template v-if="importResult.length">
          <el-text class="ah-text-ink font-semibold">认出 {{ importResult.length }} 个角色（点掉不要的）</el-text>
          <div class="grid max-h-[40vh] grid-cols-[repeat(auto-fit,minmax(56px,1fr))] gap-2 overflow-y-auto">
            <el-check-tag
              v-for="name in importResult"
              :key="name"
              :checked="importPicked.includes(name)"
              class="ah-gift__char"
              :title="name"
              @change="toggleImportPick(name)"
            >
              <span class="relative grid size-8 place-items-center overflow-hidden rounded-ctl bg-thumb text-[10px] font-semibold text-muted">
                <span aria-hidden="true">{{ name.charAt(0) }}</span>
                <img v-if="charAvatar.get(name)" :src="charAvatar.get(name)" alt="" class="absolute inset-0 size-full object-cover" />
              </span>
              <span class="text-[11px]">{{ name }}</span>
            </el-check-tag>
          </div>
        </template>
      </div>
      <template #footer>
        <el-button @click="importOpen = false">取消</el-button>
        <el-button :disabled="!importPicked.length" @click="applyImport('merge')">合并到已有</el-button>
        <el-button type="primary" :disabled="!importPicked.length" @click="applyImport('replace')">替换全部</el-button>
      </template>
    </el-dialog>
  </el-container>
</template>

<style scoped>
/* 角色格：el-check-tag 天生就是「可点亮的块」（button + aria-pressed + 空格切换），
   这里只把它从「文字胶囊」改成「头像 + 名字」的竖格；选中底色走站点强调色 */
.ah-gift__char {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  width: 100%;
  padding: 4px 0;
  background-color: transparent;
  color: inherit;
  font-size: inherit;
  font-weight: inherit;
  line-height: inherit;
}

.ah-gift__char.is-checked {
  background-color: var(--color-accent-soft);
  color: var(--color-accent-strong);
}

.ah-gift__char:focus-visible {
  outline: 2px solid var(--el-color-primary);
  outline-offset: 1px;
}

/* EP collapse 内容默认只有 padding-bottom:25px，没有左右内边距，
   筛选行会顶到页面边缘 */
.ah-gift__collapse :deep(.el-collapse-item__header) {
  padding: 0 16px;
}

.ah-gift__collapse :deep(.el-collapse-item__content) {
  padding: 12px 16px;
}

/* EP 给 .el-select 带了 margin-right:8px（input-group 那条还带 margin:0 -20px），
   在 grid-cols-3 里会把下拉框推出格子，弹窗跟着偏 */
.ah-gift__collapse :deep(.el-select) {
  margin: 0;
}

/* 推荐角标：只留右下角圆角（左上角跟着缩略图走），再缩小一圈 */
.ah-gift__collapse :deep(.el-tag) {
  border-radius: 0 0 4px 0;
  padding: 0 4px;
  height: 16px;
  line-height: 16px;
  font-size: 10px;
}
</style>
