import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath, URL } from 'node:url'
import { defineConfig, type Plugin } from 'vite'
import vue from '@vitejs/plugin-vue'

// 内部排障开关：INTERNAL_DEBUG=1 时生成调试映射。
const internalDebug = ['1', 'true'].includes((process.env.INTERNAL_DEBUG ?? '').toLowerCase())

// 私有排障产物目录（相对 frontend 根）：调试映射只落在这里，绝不进入发布目录 dist/。
// 旧版本的映射不清空，重办候选时已有故障单记录的版本凭据仍然有效。
const PRIVATE_MAP_DIR = 'debug-maps'

// 把本批构建生成的 .map 从发布产物中截留到私有目录：
// - 发布目录始终保持 0 份调试映射，公开脚本也不带 sourceMappingURL 引用；
// - 映射文件名与发布资源共用同一内容哈希（版本凭据），值班人员按故障来自的
//   入口和版本即可在私有目录里找到对应映射，定位到原始位置；
// - 映射内嵌 sourcesContent，私有侧单独交接即可用，不依赖源码仓库。
function keepSourcemapsPrivate(): Plugin {
  const stashed = new Map<string, string>()
  return {
    name: 'keep-sourcemaps-private',
    apply: 'build',
    generateBundle: {
      order: 'post',
      handler(_options, bundle) {
        for (const fileName of Object.keys(bundle)) {
          if (!fileName.endsWith('.map')) continue
          const item = bundle[fileName]
          if (item.type !== 'asset') continue
          const source = item.source
          stashed.set(fileName, typeof source === 'string' ? source : String(source))
          delete bundle[fileName]
        }
      },
    },
    closeBundle() {
      if (stashed.size === 0) return
      const root = fileURLToPath(new URL('.', import.meta.url))
      for (const [fileName, source] of stashed) {
        // 保留 assets/ 相对结构，映射里的 sources 相对路径依然指向 src/ 原始位置
        const target = resolve(root, PRIVATE_MAP_DIR, fileName)
        mkdirSync(dirname(target), { recursive: true })
        writeFileSync(target, source)
      }
      stashed.clear()
    },
  }
}

// 各页面从本地数据服务读取记录，入口位于 src/api/local-service.ts。
export default defineConfig({
  plugins: [vue(), ...(internalDebug ? [keepSourcemapsPrivate()] : [])],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    host: '127.0.0.1',
    port: 5173,
    // 关掉自动打开页面：起服务时只打印地址，不拉起浏览器
    open: false,
    strictPort: false,
  },
  build: {
    outDir: 'dist',
    rollupOptions: { input: { app: 'index.html', desk: 'desk.html' } },
    // hidden：公开脚本不携带调试引用；映射由 keepSourcemapsPrivate 截留到私有目录
    sourcemap: internalDebug ? 'hidden' : false,
  },
})
