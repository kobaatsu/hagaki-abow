import { formats } from '@/formats'
import { isTemplate, resolveTemplate } from '@/lib/template'
import type { Elements, Layout } from '@/types/Templates'

import hagakiKanseiHorizontal from './hagaki-kansei-horizontal.yml'
import hagakiKansei from './hagaki-kansei.yml'
import hagakiNenga from './hagaki-nenga.yml'

export interface TemplateEntry {
  /** 選択肢に表示する名前 */
  name: string
  /** テンプレートの識別子。YAML のファイル名と同じ */
  profile: string
  /** 用紙に印刷済みの要素 (用紙の共通定義にテンプレートの差分をマージ済み) */
  layout: Layout
  /** データを流し込む位置 (用紙の共通定義にテンプレートの差分をマージ済み) */
  elements: Elements
}

/** テンプレートを検証し、用紙の共通定義とマージしたレイアウトを返す */
const toResolved = (profile: string, data: unknown): Pick<TemplateEntry, 'layout' | 'elements'> => {
  if (!isTemplate(data)) {
    throw new Error(`テンプレート ${profile}.yml の形式が正しくありません`)
  }
  return resolveTemplate(formats, data)
}

export const templates: TemplateEntry[] = [
  {
    name: '官製はがき',
    profile: 'hagaki-kansei',
    ...toResolved('hagaki-kansei', hagakiKansei),
  },
  {
    name: '官製はがき(横書き)',
    profile: 'hagaki-kansei-horizontal',
    ...toResolved('hagaki-kansei-horizontal', hagakiKanseiHorizontal),
  },
  {
    name: '年賀はがき',
    profile: 'hagaki-nenga',
    ...toResolved('hagaki-nenga', hagakiNenga),
  },
]
