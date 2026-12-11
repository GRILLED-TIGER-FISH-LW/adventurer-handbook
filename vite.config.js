import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  /* 唯一不能写错的东西。GitHub Pages 的项目页挂在 /adventurer-handbook/；
     换到根域名（EdgeOne / Cloudflare 之类）时，构建环境里设 SITE_BASE=/ 即可，
     代码不用动 —— 和主仓库 genshin-guide 同一套写法。 */
  base: process.env.SITE_BASE || '/adventurer-handbook/',
  plugins: [vue(), tailwindcss()],
  build: {
    outDir: 'dist',
    target: 'es2020',
  },
})
