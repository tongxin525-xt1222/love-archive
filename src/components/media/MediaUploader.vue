<script setup lang="ts">
import { computed, ref } from 'vue'
import { MEDIA_ACCEPT } from '@/config/media'
import { useMediaStore } from '@/stores/media'
const props=defineProps<{recordId?:string}>();const store=useMediaStore();const input=ref<HTMLInputElement|null>(null);const completed=computed(()=>store.uploadQueue.filter(i=>i.status==='success').length)
const choose=(files:FileList|null)=>{if(files)void store.addFilesToQueue([...files])};const status=(v:string)=>({queued:'等待上传',validating:'读取信息',uploading:'正在上传',saving:'正在保存',success:'上传成功',error:'上传失败',cancelled:'已取消'}[v]??v)
</script>
<template>
  <section class="rounded-3xl border border-dashed border-border bg-surface/45 p-4 sm:p-5">
    <input
      ref="input"
      class="sr-only"
      type="file"
      multiple
      :accept="MEDIA_ACCEPT"
      @change="choose(($event.target as HTMLInputElement).files)"
    ><button
      class="grid min-h-28 w-full place-items-center rounded-2xl bg-white/45 px-4 text-center transition hover:bg-white/70"
      type="button"
      aria-label="选择或拖入照片和视频"
      @click="input?.click()"
      @keydown.enter.prevent="input?.click()"
      @dragover.prevent
      @drop.prevent="choose($event.dataTransfer?.files??null)"
    >
      <span><strong class="block font-medium">选择照片或视频</strong><span class="mt-1 block text-sm text-muted">支持点击、手机相册或拖放</span></span>
    </button><div
      v-if="store.validationErrors.length"
      class="mt-3 rounded-2xl border border-danger/25 bg-danger/5 p-3"
      role="alert"
    >
      <p
        v-for="e in store.validationErrors"
        :key="e"
        class="text-sm text-danger"
      >
        {{ e }}
      </p>
    </div><div
      v-if="store.uploadQueue.length"
      class="mt-4 space-y-3"
      aria-live="polite"
    >
      <p class="text-sm text-muted">
        完成 {{ completed }}/{{ store.uploadQueue.length }} · {{ store.overallProgress }}%（按文件状态）
      </p><article
        v-for="(item,index) in store.uploadQueue"
        :key="item.id"
        class="flex min-w-0 gap-3 rounded-2xl border border-border bg-white/55 p-3"
      >
        <img
          v-if="item.mediaType==='image'&&item.previewUrl"
          :src="item.previewUrl"
          :alt="`待上传：${item.file.name}`"
          class="h-16 w-16 rounded-xl object-cover"
        ><div
          v-else
          class="grid h-16 w-16 shrink-0 place-items-center rounded-xl bg-ink/10 text-xs"
        >
          视频
        </div><div class="min-w-0 flex-1">
          <p class="truncate text-sm">
            {{ item.file.name }}
          </p><p class="text-xs text-muted">
            {{ status(item.status) }} · {{ (item.file.size/1048576).toFixed(1) }}MB
          </p><p
            v-if="item.error"
            class="mt-1 text-xs text-danger"
            role="alert"
          >
            {{ item.error }}
          </p><div class="mt-2 flex flex-wrap gap-x-4 gap-y-2">
            <button
              type="button"
              class="min-h-10 text-xs disabled:opacity-40"
              :disabled="index===0||store.uploading"
              @click="[store.uploadQueue[index-1],store.uploadQueue[index]]=[store.uploadQueue[index]!,store.uploadQueue[index-1]!]"
            >
              上移
            </button><button
              type="button"
              class="min-h-10 text-xs disabled:opacity-40"
              :disabled="index===store.uploadQueue.length-1||store.uploading"
              @click="[store.uploadQueue[index+1],store.uploadQueue[index]]=[store.uploadQueue[index]!,store.uploadQueue[index+1]!]"
            >
              下移
            </button><button
              v-if="item.status==='error'&&props.recordId"
              type="button"
              class="min-h-10 text-xs text-rose"
              @click="store.retryQueueItem(item.id,props.recordId)"
            >
              重试
            </button><button
              v-if="item.status!=='success'"
              type="button"
              class="min-h-10 text-xs text-danger"
              @click="store.removeQueueItem(item.id)"
            >
              移除
            </button>
          </div>
        </div>
      </article>
    </div>
  </section>
</template>
