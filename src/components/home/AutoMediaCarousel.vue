<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { EMPTY_MEDIA_TEXT } from '@/config/content'
import { useUiStore } from '@/stores/ui'
import type { HomeMediaItem } from '@/types/media'

const props=defineProps<{items:HomeMediaItem[];loading:boolean}>();const ui=useUiStore();const paused=ref(false);const pageVisible=ref(true);const failedImages=ref(new Set<string>())
const auto=computed(()=>props.items.length>3&&ui.autoMediaScrollEnabled&&!ui.effectiveReduceMotion&&pageVisible.value)
const rows=computed(()=>[props.items.filter((_i,n)=>n%2===0),props.items.filter((_i,n)=>n%2===1)])
const display=(row:HomeMediaItem[])=>auto.value?[...row,...row]:row
const canShowImage=(item:HomeMediaItem):boolean=>item.mediaType==='image'&&Boolean(item.signedUrl)&&!failedImages.value.has(item.id)
const markImageFailed=(id:string):void=>{failedImages.value=new Set([...failedImages.value,id])}
const visibility=()=>{pageVisible.value=!document.hidden}
onMounted(()=>document.addEventListener('visibilitychange',visibility));onBeforeUnmount(()=>document.removeEventListener('visibilitychange',visibility))
</script>
<template>
  <section
    aria-labelledby="film-title"
    class="overflow-hidden py-14 sm:py-20"
    @mouseenter="paused=true"
    @mouseleave="paused=false"
    @focusin="paused=true"
    @focusout="paused=false"
    @touchstart.passive="paused=true"
    @touchend.passive="paused=false"
  >
    <div class="mx-auto mb-8 max-w-content px-5 sm:px-8">
      <p class="qixi-section-rule">
        Qixi Film Archive
      </p><h2
        id="film-title"
        class="mt-2 text-3xl font-semibold text-text sm:text-4xl"
      >
        红线串起的每一帧
      </h2>
    </div>
    <div
      v-if="loading"
      class="mx-auto h-72 max-w-content animate-pulse rounded-[2rem] bg-accent-soft/25"
      role="status"
      aria-label="正在加载照片墙"
    />
    <div
      v-else-if="!items.length"
      class="mx-auto max-w-content px-5"
    >
      <p class="rounded-[2rem] border border-dashed border-border bg-surface/50 px-6 py-16 text-center text-secondary">
        {{ EMPTY_MEDIA_TEXT }}
      </p>
    </div>
    <div
      v-else
      class="space-y-4"
    >
      <div
        v-for="(row,rowIndex) in rows"
        :key="rowIndex"
        class="overflow-x-auto px-4 [scrollbar-width:none]"
        :class="auto?'overflow-hidden':''"
      >
        <div
          class="film-track flex w-max gap-4"
          :class="[{reverse:rowIndex===1,'is-paused':paused||!auto},!auto?'!animate-none !transform-none':'']"
        >
          <RouterLink
            v-for="(item,index) in display(row)"
            :key="`${rowIndex}-${item.id}-${index}`"
            class="qixi-film-card group block w-56 shrink-0 rounded-[1.25rem] border border-white/80 bg-surface p-2 shadow-card sm:w-72"
            :to="`/records/${item.recordId}`"
            :aria-label="`查看 ${item.recordDate} Day ${item.relationshipDay} 的记录`"
          >
            <span class="qixi-film-heart" aria-hidden="true">♥</span>
            <div class="relative aspect-[4/3] overflow-hidden rounded-[.9rem] bg-accent-soft/20">
              <img
                v-if="canShowImage(item)"
                :src="item.signedUrl"
                :alt="`${item.recordDate} ${item.recordTitle||'这一天'} 的照片`"
                :loading="index<2&&rowIndex===0?'eager':'lazy'"
                class="h-full w-full object-cover transition duration-300 group-hover:scale-[1.02]"
                @error="markImageFailed(item.id)"
              >
              <div
                v-else-if="item.mediaType==='video'"
                class="grid h-full place-items-center text-secondary"
              >
                <span class="grid h-12 w-12 place-items-center rounded-full border border-border bg-surface/80">▶</span><span class="absolute bottom-3 left-3 text-xs">视频 · 不自动播放</span>
              </div>
              <div
                v-else
                class="grid h-full place-items-center text-sm text-secondary"
              >
                画面暂时无法加载
              </div>
            </div>
            <div class="flex items-end justify-between gap-3 px-2 pb-1 pt-3">
              <div class="min-w-0">
                <p class="truncate text-sm text-text">
                  {{ item.recordTitle||'这一天' }}
                </p><p class="mt-1 text-xs text-secondary">
                  {{ item.recordDate }}
                </p>
              </div><span class="shrink-0 text-xs tracking-wider text-gold">Day {{ item.relationshipDay }}</span>
            </div>
          </RouterLink>
        </div>
      </div>
    </div>
    <p
      v-if="items.length>3"
      class="mx-auto mt-5 max-w-content px-5 text-xs text-secondary"
    >
      {{ auto?'悬停、聚焦或触摸即可暂停':'已关闭自动滚动，可左右滑动查看' }}
    </p>
  </section>
</template>

<style scoped>
.qixi-film-card { position: relative; border-color: rgba(181,22,50,.16); background: rgba(255,250,250,.9); transition: border-color .25s ease, transform .25s ease; }
.qixi-film-card:hover { border-color: rgba(181,22,50,.36); }
.qixi-film-heart { position: absolute; z-index: 2; top: .85rem; right: .85rem; display: grid; height: 1.6rem; width: 1.6rem; place-items: center; border-radius: 999px; background: rgba(255,255,255,.88); color: var(--color-accent); font-size: .65rem; box-shadow: 0 6px 18px rgba(103,20,36,.14); }
</style>
