import { createRouter, createWebHashHistory } from 'vue-router'
import Home from './views/Home.vue'
/* 全部静态引入：不分包。GitHub Pages 在国内时好时坏，分包一被墙
   就是「菜单点不动」—— 点一下才去拉那个分块，拉不到就什么都不发生。
   打进主包后，只要页面成功打开过一次，之后切菜单都不用再联网。 */
import Tales from './views/Tales.vue'
import GiftSet from './views/GiftSet.vue'
import TalesEditor from './views/TalesEditor.vue'
import GiftSetEditor from './views/GiftSetEditor.vue'

/* meta 用途：
   · label    → 进导航（首页卡片 + 侧栏菜单）
   · title    → 只做顶栏标题，不进导航
   · icon     → 顶栏与卡片图标
   · internal → 内部页：顶栏不显示菜单按钮
   注意：desc 不要写数量，数据更新时不想再改这里 */
const routes = [
  { path: '/', name: 'home', component: Home },
  {
    path: '/tales',
    name: 'tales',
    component: Tales,
    meta: { label: '游逸旅闻', desc: '查询与记录', icon: 'map-point' },
  },
  {
    path: '/gift-set',
    name: 'giftSet',
    component: GiftSet,
    meta: { label: '赠礼套装', desc: '套装进度', icon: 'gift' },
  },
  {
    path: '/tales-editor',
    name: 'talesEditor',
    component: TalesEditor,
    meta: { title: '游逸旅闻编辑器', icon: 'map-point', internal: true },
  },
  {
    path: '/gift-set-editor',
    name: 'giftSetEditor',
    component: GiftSetEditor,
    meta: { title: '尘歌壶赠礼套装编辑器', icon: 'gift', internal: true },
  },
  { path: '/:pathMatch(.*)*', redirect: '/' },
]

export const router = createRouter({
  history: createWebHashHistory(),
  routes,
})
