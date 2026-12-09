<script setup lang="ts"></script>

<template>
  <section>
    <v-card title="宛先">
      <v-card-text>
        <v-expansion-panels>
          <v-expansion-panel title="vCardファイルの選択">
            <v-expansion-panel-text>
              <v-file-upload
                browse-text="vCard(.vcf)ファイルを選択"
                divider-text="または"
                icon="mdi-card-account-details"
                title="vCard(.vcf)をドロップ"
              />
            </v-expansion-panel-text>
          </v-expansion-panel>
        </v-expansion-panels>
      </v-card-text>
    </v-card>
  </section>
</template>
