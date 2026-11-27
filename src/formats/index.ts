import { isFormat } from '@/lib/template'
import type { Format, Formats } from '@/types/Templates'

import hagaki from './hagaki.yml'

const toFormat = (name: string, data: unknown): Format => {
  if (!isFormat(data)) {
    throw new Error(`用紙定義 ${name}.yml の形式が正しくありません`)
  }
  return data
}

export const formats: Formats = {
  hagaki: toFormat('hagaki', hagaki),
}
