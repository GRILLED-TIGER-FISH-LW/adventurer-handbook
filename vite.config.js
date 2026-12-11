import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'
import Components from 'unplugin-vue-components/vite'
import { ElementPlusResolver } from 'unplugin-vue-components/resolvers'

export default defineConfig({
  /* 唯一不能写错的东西。GitHub Pages 的项目页挂在 /adventurer-handbook/；
     换到根域名（EdgeOne / Cloudflare 之类）时，构建环境里设 SITE_BASE=/ 即可，
     代码不用动 —— 和主仓库 genshin-guide 同一套写法。 */
  base: process.env.SITE_BASE || '/adventurer-handbook/',
  plugins: [
    vue(),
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
