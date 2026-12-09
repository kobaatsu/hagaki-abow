import { load, YAMLException } from 'js-yaml'
import type { Plugin } from 'vite-plus'

const YAML_FILE = /\.ya?ml$/

/**
 * `.yml` / `.yaml` の import をビルド時に JS モジュールへ変換する。
 * YAML の内容は `export default` で受け取れる。
 */
export const yamlPlugin = (): Plugin => ({
  name: 'hagaki:yaml',
  transform: {
    filter: { id: YAML_FILE },
    handler(code, id) {
      let data: unknown
      try {
        data = load(code, { filename: id })
      } catch (error) {
        if (error instanceof YAMLException) {
          this.error(`YAML の読み込みに失敗しました: ${error.message}`)
        }
        throw error
      }
      return {
        // 大きなオブジェクトリテラルより JSON.parse の方がパースが速い
        code: `export default JSON.parse(${JSON.stringify(JSON.stringify(data))})`,
        map: { mappings: '' },
      }
    },
  },
})
