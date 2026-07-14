<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { onBeforeRouteLeave, useRoute, useRouter } from 'vue-router'
import ErrorState from '@/components/common/ErrorState.vue'
import LoadingSkeleton from '@/components/common/LoadingSkeleton.vue'
import RecordEditor from '@/components/records/RecordEditor.vue'
import MediaGallery from '@/components/media/MediaGallery.vue'
import { appConfig } from '@/config/app'
import { useRecordsStore } from '@/stores/records'
import { useMediaStore } from '@/stores/media'
import type { DayRecordFormInput } from '@/types/records'

const store = useRecordsStore(); const route = useRoute(); const router = useRouter(); const dirty = ref(false)
const media=useMediaStore()
const id = String(route.params.id)
const initial = computed<DayRecordFormInput | null>(() => store.currentRecord ? ({ recordDate: store.currentRecord.recordDate, title: store.currentRecord.title, content: store.currentRecord.content, weather: store.currentRecord.weather ?? '', location: store.currentRecord.location ?? '', tagIds: store.currentRecord.tags.map((tag) => tag.id), newTagNames: [] }) : null)
const load = async (): Promise<void> => { await Promise.all([store.fetchRecordDetail(id), store.fetchTags()]) }
const beforeUnload = (event: BeforeUnloadEvent): void => { if (dirty.value) event.preventDefault() }
onMounted(() => { window.addEventListener('beforeunload', beforeUnload); void load();void media.loadRecordMedia(id) })
onBeforeUnmount(() => window.removeEventListener('beforeunload', beforeUnload))
onBeforeRouteLeave(() => (!dirty.value&&!media.uploading&&media.uploadQueue.length===0) || window.confirm('还有未保存或未完成上传的修改，确定离开吗？'))
const save = async (value: DayRecordFormInput): Promise<void> => {
  if (!store.currentRecord) return
  const record = await store.updateRecord({ ...value, id, originalUpdatedAt: store.currentRecord.updatedAt })
  if (record) { const result=await media.uploadQueueItems(id);if(result.failures.length===0){dirty.value=false;media.clearUploadQueue();await router.replace({name:'record-detail',params:{id}})} }
}
</script>
<template>
  <section class="editor-page mx-auto max-w-4xl px-5 py-8 sm:px-8 sm:py-14">
    <RouterLink
      class="secondary-link"
      :to="`/records/${id}`"
    >
      ← 返回详情
    </RouterLink><LoadingSkeleton
      v-if="store.detailLoading"
      class="mt-8"
    /><ErrorState
      v-else-if="!initial"
      class="mt-8"
      :message="store.error || '没有找到这条记录。'"
      @retry="load"
    /><template v-else>
      <header class="mb-9 mt-9 border-b border-border pb-8 sm:mb-12 sm:mt-12">
        <p class="eyebrow">
          Edit Entry
        </p>
        <h1 class="mt-3 text-4xl font-semibold text-ink sm:text-5xl">
          修改这一天的故事
        </h1>
        <p class="mt-4 max-w-xl text-base leading-7 text-muted">
          文字和画面都可以慢慢补充，故事不需要一次写完。
        </p>
      </header>
      <p
        v-if="store.error"
        class="mb-5 rounded-2xl border border-danger/25 bg-danger/5 p-4 text-sm text-danger"
        role="alert"
      >
        {{ store.error }}
      </p><RecordEditor
        :initial-value="initial"
        :tags="store.availableTags"
        :busy="store.saving"
        submit-label="保存修改"
        :min-date="appConfig.relationshipStartDate"
        :record-id="id"
        @dirty="dirty = $event"
        @submit="save"
      />
      <section class="editor-section mt-8">
        <p class="eyebrow">
          Saved Media
        </p>
        <h2 class="mb-5 mt-2 text-xl font-semibold">
          已保存的照片和视频
        </h2>
        <MediaGallery
          :items="media.mediaByRecordId[id] || []"
          :record-title="store.currentRecord?.title || ''"
          :record-date="store.currentRecord?.recordDate || ''"
          editable
        />
      </section>
    </template>
  </section>
</template>
