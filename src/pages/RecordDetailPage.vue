<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import DeleteConfirmDialog from '@/components/common/DeleteConfirmDialog.vue'
import ErrorState from '@/components/common/ErrorState.vue'
import LoadingSkeleton from '@/components/common/LoadingSkeleton.vue'
import MediaGallery from '@/components/media/MediaGallery.vue'
import { getAdjacentRecords } from '@/services/records/recordService'
import { useAuthStore } from '@/stores/auth'
import { useMediaStore } from '@/stores/media'
import { useRecordsStore } from '@/stores/records'
import type { AdjacentRecords } from '@/types/records'
import { getWeekdayText } from '@/utils/relationshipDay'

const store = useRecordsStore(); const auth = useAuthStore(); const route = useRoute(); const router = useRouter()
const media = useMediaStore()
const adjacent = ref<AdjacentRecords>({ previous: null, next: null }); const showDelete = ref(false)
const id = computed(() => String(route.params.id)); const record = computed(() => store.currentRecord?.id === id.value ? store.currentRecord : null)
const formatTimestamp = (value: string): string => new Intl.DateTimeFormat('zh-CN', { timeZone: 'Asia/Shanghai', dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value))
const creator = computed(() => record.value?.createdBy === auth.user?.id ? (auth.allowedUser?.role === 'owner' ? '菜卷' : '笑笑') : (auth.allowedUser?.role === 'owner' ? '笑笑' : '菜卷'))
const load = async (): Promise<void> => { const loaded = await store.fetchRecordDetail(id.value); if (loaded) await media.loadRecordMedia(id.value); adjacent.value = loaded ? await getAdjacentRecords(loaded.recordDate) : { previous: null, next: null } }
onMounted(() => void load()); watch(id, () => void load())
const remove = async (): Promise<void> => {
  const month = record.value?.recordDate.slice(0, 7)
  if (!(await store.deleteRecord(id.value))) return
  showDelete.value = false
  await router.replace({ name: 'home', query: month ? { month } : {} })
}
</script>
<template>
  <section class="diary-page mx-auto max-w-5xl px-5 py-8 sm:px-8 sm:py-14">
    <LoadingSkeleton
      v-if="store.detailLoading"
      class="mx-auto max-w-3xl"
    />
    <ErrorState
      v-else-if="!record"
      class="mx-auto max-w-3xl"
      :message="store.error || '没有找到这条记录。'"
      @retry="load"
    />
    <article v-else>
      <RouterLink
        class="secondary-link"
        :to="{ name: 'home', query: { month: record.recordDate.slice(0, 7) } }"
      >
        ← 返回日历
      </RouterLink>

      <header class="mx-auto max-w-3xl border-b border-border pb-10 pt-12 text-center sm:pb-14 sm:pt-16">
        <p class="eyebrow">
          Love Diary · {{ record.recordDate }}
        </p>
        <p class="mt-5 text-5xl font-semibold tracking-[-0.04em] text-accent sm:text-7xl">
          Day {{ record.relationshipDay }}
        </p>
        <p class="mt-4 text-sm tracking-[0.12em] text-secondary sm:text-base">
          {{ record.recordDate.replaceAll('-', '.') }} · {{ getWeekdayText(record.recordDate) }}
        </p>
        <h1 class="mt-8 break-words text-3xl font-semibold leading-tight text-ink sm:text-5xl">
          {{ record.title || '这一天' }}
        </h1>
      </header>

      <div class="diary-reading mx-auto max-w-3xl py-10 sm:py-14">
        <p class="whitespace-pre-line break-words text-base leading-8 text-ink sm:text-lg sm:leading-9">
          {{ record.content || '这一天还没有写下文字。' }}
        </p>
        <div
          v-if="record.tags.length"
          class="mt-9 flex flex-wrap gap-2"
          aria-label="记录标签"
        >
          <span
            v-for="tag in record.tags"
            :key="tag.id"
            class="rounded-full bg-cappuccino/15 px-3 py-1.5 text-sm text-muted"
          ># {{ tag.name }}</span>
        </div>
        <dl class="mt-10 grid gap-px overflow-hidden rounded-3xl border border-border bg-border sm:grid-cols-2">
          <div class="bg-surface/90 p-5">
            <dt class="setting-label">
              天气
            </dt>
            <dd class="mt-1.5 text-ink">
              {{ record.weather || '未记录' }}
            </dd>
          </div>
          <div class="bg-surface/90 p-5">
            <dt class="setting-label">
              地点
            </dt>
            <dd class="mt-1.5 break-words text-ink">
              {{ record.location || '未记录' }}
            </dd>
          </div>
        </dl>
      </div>

      <section
        class="mx-auto max-w-4xl border-t border-border py-10 sm:py-14"
        aria-labelledby="media-title"
      >
        <div class="mb-7 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p class="eyebrow">
              Photos & Videos
            </p>
            <h2
              id="media-title"
              class="mt-2 text-2xl font-semibold text-ink sm:text-3xl"
            >
              这一天的画面
            </h2>
          </div>
          <p class="text-sm text-muted">
            图片 {{ record.imageCount }} · 视频 {{ record.videoCount }}
          </p>
        </div>
        <p
          v-if="media.signedUrlLoading"
          class="archive-card text-sm text-muted"
          role="status"
        >
          正在生成临时访问地址…
        </p>
        <MediaGallery
          v-else-if="(media.mediaByRecordId[id] || []).length"
          :items="media.mediaByRecordId[id] || []"
          :record-title="record.title"
          :record-date="record.recordDate"
        />
        <p
          v-else
          class="rounded-3xl border border-dashed border-border px-6 py-12 text-center text-sm text-muted"
        >
          这一天还没有留下照片或视频。
        </p>
      </section>

      <nav
        class="mx-auto grid max-w-4xl gap-3 border-t border-border py-10 sm:grid-cols-2 sm:py-12"
        aria-label="相邻记录"
      >
        <RouterLink
          v-if="adjacent.previous"
          class="diary-turn"
          :to="`/records/${adjacent.previous.id}`"
        >
          <span class="text-xs text-secondary">← 上一篇</span>
          <strong class="mt-2 block truncate font-medium">Day {{ adjacent.previous.relationshipDay }} · {{ adjacent.previous.title || adjacent.previous.recordDate }}</strong>
        </RouterLink>
        <span
          v-else
          class="diary-turn opacity-55"
          aria-disabled="true"
        ><span class="text-xs text-secondary">← 上一篇</span><strong class="mt-2 block font-medium">没有更早的记录</strong></span>
        <RouterLink
          v-if="adjacent.next"
          class="diary-turn text-right"
          :to="`/records/${adjacent.next.id}`"
        >
          <span class="text-xs text-secondary">下一篇 →</span>
          <strong class="mt-2 block truncate font-medium">Day {{ adjacent.next.relationshipDay }} · {{ adjacent.next.title || adjacent.next.recordDate }}</strong>
        </RouterLink>
        <span
          v-else
          class="diary-turn text-right opacity-55"
          aria-disabled="true"
        ><span class="text-xs text-secondary">下一篇 →</span><strong class="mt-2 block font-medium">没有更新的记录</strong></span>
      </nav>

      <footer class="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-4 border-t border-border py-8 text-xs text-muted">
        <p>
          由 {{ creator }} 记录 · 更新于 {{ formatTimestamp(record.updatedAt) }}
        </p>
        <div class="flex gap-2">
          <RouterLink
            class="secondary-action"
            :to="`/records/${record.id}/edit`"
          >
            编辑记录
          </RouterLink>
          <button
            class="danger-action"
            type="button"
            @click="showDelete = true"
          >
            删除记录
          </button>
        </div>
      </footer>
    </article>
    <DeleteConfirmDialog
      v-if="showDelete"
      :busy="store.deleting"
      @close="showDelete = false"
      @confirm="remove"
    />
  </section>
</template>
