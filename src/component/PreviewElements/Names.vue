<script setup lang="ts">
import jaconv from 'jaconv'
import { computed } from 'vue'

import { fitFontSize, fontToStyle, frameToStyle, mm } from '@/lib/style'

import type { PersonName } from '@/types/Name'
import type { Frame, TextElement } from '@/types/Templates'

/** QR コードとの間に空ける余白 (mm) */
const QR_GAP = 4
/** 所属の文字サイズ。名前の文字サイズに対する倍率 */
const ORGANIZATION_SCALE = 0.8
/** 名前の欄どうしの間隔 (em)。.name-slot の margin と合わせる */
const SLOT_GAP = 0.5

const {
  element,
  honorifics,
  isRecipient,
  names = [],
  organization,
  qrFrame,
} = defineProps<{
  element?: TextElement
  honorifics?: string[]
  isRecipient?: boolean
  /** 1 要素が 1 行。姓が空の行は姓の欄を空けて名を揃える */
  names?: PersonName[]
  organization?: string | null
  /** 印刷する QR コードの枠。縦書きの差出人名はこの枠の手前で終わるよう上に移動する */
  qrFrame?: Frame
}>()

const positionStyle = computed(() => {
  if (element?.frame) {
    const base = frameToStyle(element.frame)
    if (!isRecipient && qrFrame && element.direction !== 'horizontal') {
      base.top = mm(qrFrame.top - QR_GAP - element.frame.height)
    }
    return base
  }
  return {}
})
const lineAlign = computed(() => {
  if (!isRecipient) return element?.align ?? 'end'
  return element?.align ? element.align : 'left'
})

/** 各行の中で最も長い文字数を欄の幅にする。0 なら欄を出さず、1 以上なら全行で欄を確保して揃える */
const maxLength = (values: string[]): number => Math.max(0, ...values.map((v) => v.length))

const familyNameMax = computed(() => maxLength(names.map((n) => n.familyName)))
const givenNameMax = computed(() => maxLength(names.map((n) => n.givenName)))
const honorificMax = computed(() => maxLength(honorifics ?? []))

const familyNameLength = computed(() => `${familyNameMax.value}em`)
const nameLength = computed(() => `${givenNameMax.value}em`)
const honorificLength = computed(() =>
  honorificMax.value > 0 ? `${honorificMax.value}em` : undefined,
)

/** 枠の行方向の長さ (mm)。縦書きなら高さ、横書きなら幅 */
const lineLength = computed(() => {
  if (!element?.frame) return 0
  return element.direction === 'horizontal' ? element.frame.width : element.frame.height
})

/** 名前の 1 行に必要な長さ (em)。テンプレートと同じく、出す欄の幅と欄どうしの間隔を足す */
const nameLineEms = computed(() => {
  const slots = [
    ...(familyNameMax.value > 0 ? [familyNameMax.value] : []),
    ...(givenNameMax.value > 0 ? [givenNameMax.value] : []),
    ...(honorifics?.length ? [honorificMax.value] : []),
  ]
  if (slots.length === 0) return 0
  return slots.reduce((sum, v) => sum + v, 0) + SLOT_GAP * (slots.length - 1)
})

/** 名前の文字サイズ (mm)。1 行が枠に収まらなければ縮める */
const nameFontSize = computed(() =>
  element?.font ? fitFontSize(element.font.size, lineLength.value, nameLineEms.value) : undefined,
)

/** 所属の文字サイズ。縮めた後の名前より一回り小さくし、1 行が枠に収まらなければさらに縮める */
const organizationFontSize = computed(() => {
  if (nameFontSize.value === undefined || !organization) return `${ORGANIZATION_SCALE}em`
  // 0.01mm 単位に丸め、浮動小数の誤差 (4.11 * 0.8 = 3.2880000000000003) を残さない
  const size = Math.round(nameFontSize.value * ORGANIZATION_SCALE * 100) / 100
  return mm(fitFontSize(size, lineLength.value, Array.from(organization).length))
})

const baseStyle = computed(() => {
  if (!element?.font || nameFontSize.value === undefined) return {}
  return { ...fontToStyle(element.font), fontSize: mm(nameFontSize.value) }
})
</script>

<template>
  <div
    :class="element?.direction !== 'horizontal' ? 'is-vertical' : 'is-horizontal'"
    class="names"
    :style="[baseStyle, positionStyle]"
  >
    <div v-if="organization" class="organization-line" :style="{ fontSize: organizationFontSize }">
      {{ organization }}
    </div>
    <div v-for="(name, i) in names" :key="i" class="name-line">
      <span v-if="familyNameMax > 0" class="name-slot family-name">{{
        jaconv.toZen(name.familyName)
      }}</span>
      <span v-if="givenNameMax > 0" class="name-slot name">{{ jaconv.toZen(name.givenName) }}</span>
      <span v-if="honorifics?.length" class="name-slot honorific">{{
        jaconv.toZen(honorifics[i] ?? '')
      }}</span>
    </div>
  </div>
</template>

<style scoped>
.names {
  position: absolute;
  display: flex;
  flex-direction: column;
  justify-content: center;
  line-height: 1.2;
}

.organization-line {
  text-align: left;
  white-space: nowrap;
}

.name-line {
  text-align: v-bind(lineAlign);
  white-space: nowrap;
}

.name-slot {
  display: inline-block;
  & + & {
    margin-inline-start: 0.5em;
  }
}

.family-name {
  inline-size: v-bind(familyNameLength);
}

.name {
  inline-size: v-bind(nameLength);
}

.honorific {
  inline-size: v-bind(honorificLength);
}
</style>
