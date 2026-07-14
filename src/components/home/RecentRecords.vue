<script setup lang="ts">
import { EMPTY_RECORD_TEXT } from '@/config/content'
import type { DayRecordSummary } from '@/types/records'
defineProps<{records:DayRecordSummary[]}>()
</script>
<template>
  <section class="mx-auto max-w-content px-5 py-16 sm:px-8">
    <p class="text-xs uppercase tracking-[0.26em] text-gold">
      Recently
    </p><h2 class="mt-2 text-3xl font-semibold text-text">
      最近的我们
    </h2><div
      v-if="records.length"
      class="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
    >
      <RouterLink
        v-for="record in records"
        :key="record.id"
        class="group rounded-[1.5rem] border border-border bg-surface/70 p-6 shadow-card transition hover:-translate-y-1"
        :to="`/records/${record.id}`"
      >
        <p class="text-xs tracking-[0.15em] text-gold">
          {{ record.recordDate }} · DAY {{ record.relationshipDay }}
        </p><h3 class="mt-4 text-xl font-semibold text-text">
          {{ record.title||'这一天' }}
        </h3><p class="mt-3 line-clamp-3 whitespace-pre-line text-base leading-7 text-secondary">
          {{ record.content||'这一天还没有写下文字。' }}
        </p><div class="mt-5 flex flex-wrap gap-2">
          <span
            v-for="tag in record.tags.slice(0,3)"
            :key="tag.id"
            class="rounded-full bg-accent-soft/35 px-3 py-1 text-xs text-secondary"
          >{{ tag.name }}</span>
        </div><p class="mt-5 text-xs text-secondary">
          图片 {{ record.imageCount }} · 视频 {{ record.videoCount }} <span class="float-right text-accent">查看当天 →</span>
        </p>
      </RouterLink>
    </div><p
      v-else
      class="mt-8 rounded-[1.5rem] border border-dashed border-border p-10 text-center text-secondary"
    >
      {{ EMPTY_RECORD_TEXT }}
    </p>
  </section>
</template>
