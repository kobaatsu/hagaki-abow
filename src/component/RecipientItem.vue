<script setup lang="ts">
import { computed, ref } from 'vue'

import { displayName, isCompanyContact } from '@/lib/name'
import { defaultHonorific, resolveHonorific } from '@/lib/recipient'

import type { RecipientEntry } from '@/types/Recipient'

const currentId = defineModel<number | null>('currentId', { required: true })
const { recipient } = defineProps<{ recipient: RecipientEntry }>()

const emit = defineEmits<{
  /** 宛先を印刷対象にするかを変えた */
  setChecked: [id: number, checked: boolean]
  /** 関連名 (連名) を宛名に入れるかを変えた。index は contact.relatedNames の位置 */
  setRelatedName: [id: number, index: number, checked: boolean]
  /** 本人の行に付ける敬称を変えた */
  setHonorific: [id: number, honorific: string]
  /** 所属を印刷するかを変えた */
  setPrintOrg: [id: number, checked: boolean]
}>()

const menu = ref(false)

const name = computed(() => displayName(recipient.contact))

/** 一覧に出す名前。敬称を初期値から変えていれば、名前のあとに添える */
const title = computed(() => {
  const honorific = resolveHonorific(recipient.contact, recipient.honorific)
  return honorific === defaultHonorific(recipient.contact)
    ? name.value
    : `${name.value} [${honorific}]`
})

/** 所属および選んだ連名 */
const subtitle = computed(() => {
  const orgName =
    recipient.printOrg && recipient.contact.organization
      ? '<' + recipient.contact.organization + '>'
      : ''
  const relatedNames = recipient.contact.relatedNames
    .filter((member, i) => recipient.relatedNameIndexes.includes(i) && member.value.trim() !== '')
    .map((member) => member.value)
    .join(' / ')
  return [orgName, relatedNames].filter((v) => v).join(' ')
})
</script>

<template>
  <v-list-item
    :active="recipient.id === currentId"
    :title="title"
    :subtitle="subtitle || undefined"
    color="primary"
    @click="currentId = recipient.id"
  >
    <template #prepend>
      <v-checkbox-btn
        :aria-label="`${name} を印刷対象にする`"
        :model-value="recipient.checked"
        density="compact"
        @click.stop
        @update:model-value="emit('setChecked', recipient.id, $event === true)"
      />
    </template>
    <template #append>
      <v-menu v-model="menu" :close-on-content-click="false" location="end">
        <template v-slot:activator="{ props }">
          <v-icon-btn
            :aria-label="`${name} の詳細設定を開く`"
            icon="mdi-information"
            v-bind="props"
          />
        </template>
        <v-card min-width="300">
          <v-card-text>
            <v-text-field
              :model-value="recipient.honorific"
              label="敬称"
              @update:model-value="emit('setHonorific', recipient.id, $event)"
            >
              <v-tooltip activator="parent" location="bottom"> 敬称は最初の宛名のみ適用 </v-tooltip>
            </v-text-field>
            <div v-if="!isCompanyContact(recipient.contact) && recipient.contact.organization">
              <v-switch
                :label="`所属 &quot;${recipient.contact.organization}&quot; を印刷する`"
                :model-value="recipient.printOrg"
                color="primary"
                size="small"
                @update:model-value="emit('setPrintOrg', recipient.id, $event === true)"
              />
            </div>
          </v-card-text>
          <v-list v-if="recipient.contact.relatedNames.length">
            <v-list-item
              v-for="(member, i) in recipient.contact.relatedNames"
              :key="i"
              :subtitle="member.label"
              :title="member.value"
            >
              <template #prepend>
                <v-checkbox-btn
                  :aria-label="`${recipient.contact.familyName} ${member.value} を印刷対象にする`"
                  :model-value="recipient.relatedNameIndexes.includes(i)"
                  density="compact"
                  @update:model-value="emit('setRelatedName', recipient.id, i, $event === true)"
                />
              </template>
            </v-list-item>
          </v-list>
        </v-card>
      </v-menu>
    </template>
  </v-list-item>
</template>
