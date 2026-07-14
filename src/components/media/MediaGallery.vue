<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import ImageLightbox from './ImageLightbox.vue'
import { useMediaStore } from '@/stores/media'
import type { MediaItemViewModel } from '@/types/media'

const props = defineProps<{ items: MediaItemViewModel[]; recordTitle: string; recordDate: string; editable?: boolean }>()
const store = useMediaStore()
const lightbox = ref<number | null>(null)
const videos = new Map<string, HTMLVideoElement>()
const failedImages = ref(new Set<string>())
const images = computed(() => props.items.filter(item => item.mediaType === 'image' && item.signedUrl).map((item, index) => ({ url: item.signedUrl!, alt: `${props.recordDate} ${props.recordTitle || '这一天'} 的第 ${index + 1} 张图片` })))
const setVideoRef = (id: string, element: unknown): void => {
  if (element instanceof HTMLVideoElement) videos.set(id, element)
  else videos.delete(id)
}
const play = (event: Event): void => {
  const current = event.currentTarget
  if (!(current instanceof HTMLVideoElement)) return
  videos.forEach((video) => { if (video !== current) video.pause() })
}
const markImageFailed = (id: string): void => { failedImages.value = new Set([...failedImages.value, id]) }
const openImage = (url: string): void => { const index = images.value.findIndex(image => image.url === url); if (index >= 0) lightbox.value = index }
const remove = async (item: MediaItemViewModel): Promise<void> => {
  if (confirm('确认删除这张照片或视频吗？\n\n删除后将同时移除数据库记录和私有存储文件，且无法恢复。')) await store.deleteMedia(item)
}
onBeforeUnmount(() => {
  videos.forEach((video) => { video.pause(); video.removeAttribute('src'); video.load() })
  videos.clear()
})
</script>
<template>
  <div class="grid min-w-0 gap-4 sm:grid-cols-2 sm:gap-5">
    <article
      v-for="(item, index) in items"
      :key="item.id"
      class="media-card min-w-0 overflow-hidden rounded-3xl border border-border bg-surface/70 p-2 shadow-card sm:p-3"
    >
      <button
        v-if="item.mediaType === 'image' && item.signedUrl && !failedImages.has(item.id)"
        class="block w-full overflow-hidden rounded-2xl bg-accent-soft/15"
        type="button"
        :aria-label="`全屏查看 ${recordDate} ${recordTitle || '这一天'} 的第 ${index + 1} 张图片`"
        @click="openImage(item.signedUrl)"
      >
        <img
          :src="item.signedUrl"
          :alt="`${recordDate} ${recordTitle || '这一天'} 的第 ${index + 1} 张图片`"
          loading="lazy"
          class="max-h-[36rem] w-full object-contain transition duration-300 hover:scale-[1.01]"
          @error="markImageFailed(item.id)"
        >
      </button>
      <video
        v-else-if="item.mediaType === 'video' && item.signedUrl"
        :ref="element => setVideoRef(item.id, element)"
        :src="item.signedUrl"
        controls
        preload="metadata"
        playsinline
        class="max-h-[36rem] w-full rounded-2xl bg-black object-contain"
        :aria-label="`${recordDate} ${recordTitle || '这一天'} 的第 ${index + 1} 个视频`"
        @play="play"
      />
      <div
        v-else
        class="grid min-h-48 place-items-center rounded-2xl bg-accent-soft/15 px-4 text-center text-sm text-muted"
        role="status"
      >
        这项媒体暂时无法加载
      </div>
      <div
        v-if="editable"
        class="mt-3 flex flex-wrap justify-end gap-2 border-t border-border pt-3"
      >
        <button
          type="button"
          class="secondary-action"
          :disabled="index === 0"
          @click="store.moveMedia(item.recordId, index, -1)"
        >
          上移
        </button>
        <button
          type="button"
          class="secondary-action"
          :disabled="index === items.length - 1"
          @click="store.moveMedia(item.recordId, index, 1)"
        >
          下移
        </button>
        <button
          type="button"
          class="danger-action"
          @click="remove(item)"
        >
          删除
        </button>
      </div>
    </article>
  </div>
  <ImageLightbox
    v-if="lightbox !== null && images.length"
    :images="images"
    :index="lightbox"
    @close="lightbox = null"
    @change="delta => lightbox = ((lightbox ?? 0) + delta + images.length) % images.length"
  />
</template>
