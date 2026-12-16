import { fileURLToPath } from 'node:url'
import { configDefaults, defineConfig, mergeConfig } from 'vite-plus'
import viteConfig from './vite.config.ts'

export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      environment: 'jsdom',
      exclude: [...configDefaults.exclude, 'e2e/**', '.temp/**'],
      root: fileURLToPath(new URL('./', import.meta.url)),
      // Vuetify は各コンポーネントで CSS を import するため、Vite で変換させる
      server: { deps: { inline: ['vuetify'] } },
      setupFiles: ['./src/test/setup.ts'],
    },
  }),
)
