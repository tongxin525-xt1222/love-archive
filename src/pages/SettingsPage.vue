<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { APP_ENGLISH_TITLE, INITIAL_VERSION, QIXI_DATE, QIXI_EDITION } from '@/config/content'
import { useAuthStore } from '@/stores/auth'
import { useUiStore } from '@/stores/ui'

const auth=useAuthStore();const ui=useUiStore();const router=useRouter();const nickname=computed(()=>auth.allowedUser?.role==='owner'?'菜卷':'笑笑')
const signOut=async()=>{await auth.signOut();await router.replace({name:'login'})}
</script>
<template>
  <section class="mx-auto max-w-3xl px-5 py-12 sm:px-8 sm:py-20">
    <p class="text-xs uppercase tracking-[0.25em] text-gold">
      Preferences
    </p><h1 class="mt-3 text-4xl font-semibold text-text">
      设置
    </h1>
    <div class="mt-10 space-y-6">
      <section class="settings-card">
        <h2 class="settings-title">
          账户
        </h2><dl class="mt-5 grid gap-5 sm:grid-cols-2">
          <div>
            <dt class="setting-label">
              昵称
            </dt><dd class="mt-1 text-text">
              {{ nickname }}
            </dd>
          </div><div>
            <dt class="setting-label">
              角色
            </dt><dd class="mt-1 text-text">
              {{ auth.allowedUser?.role==='owner'?'所有者':'伴侣' }}
            </dd>
          </div><div class="sm:col-span-2">
            <dt class="setting-label">
              邮箱
            </dt><dd class="mt-1 break-all text-text">
              {{ auth.allowedUser?.email }}
            </dd>
          </div>
        </dl><button
          class="mt-6 min-h-11 rounded-full border border-danger/40 px-5 text-sm text-danger"
          type="button"
          :disabled="auth.busy"
          @click="signOut"
        >
          退出登录
        </button>
      </section>
      <section class="settings-card">
        <h2 class="settings-title">
          体验
        </h2><div class="mt-4 divide-y divide-border">
          <label class="setting-row"><span><strong>欢迎动画</strong><small>下次进入时再次播放</small></span><input
            :checked="ui.playIntroNextVisit"
            type="checkbox"
            @change="ui.setIntroNextVisit(($event.target as HTMLInputElement).checked)"
          ></label>
          <div class="setting-row">
            <span><strong>立即重新播放</strong><small>无需退出登录</small></span><button
              class="rounded-full border border-border px-4 py-2 text-sm"
              type="button"
              @click="ui.replayIntro"
            >
              播放
            </button>
          </div>
          <label class="setting-row"><span><strong>照片自动滚动</strong><small>关闭后仍可手动横向浏览</small></span><input
            :checked="ui.autoMediaScrollEnabled"
            type="checkbox"
            @change="ui.setAutoMediaScroll(($event.target as HTMLInputElement).checked)"
          ></label>
          <label class="setting-row"><span><strong>减少动效</strong><small>{{ ui.systemReduceMotion?'系统已要求减少动效':'关闭位移和自动动画' }}</small></span><input
            :checked="ui.reduceMotionEnabled"
            type="checkbox"
            @change="ui.setReduceMotion(($event.target as HTMLInputElement).checked)"
          ></label>
          <label class="setting-row"><span><strong>舒适媒体模式</strong><small>偏好更克制的媒体展示</small></span><input
            :checked="ui.mediaComfortMode"
            type="checkbox"
            @change="ui.setMediaComfortMode(($event.target as HTMLInputElement).checked)"
          ></label>
        </div>
      </section>
      <section class="settings-card text-center">
        <div class="qixi-brand-heart mx-auto mb-5 text-sm" aria-hidden="true">
          ♥
        </div>
        <p class="text-xs uppercase tracking-[0.22em] text-gold">
          {{ APP_ENGLISH_TITLE }}
        </p><p class="mt-3 text-2xl font-semibold text-text">
          Version {{ INITIAL_VERSION }}
        </p><p class="mt-3 text-secondary">
          这里只保存属于我们的故事。
        </p><p class="mt-4 text-xs tracking-[0.14em] text-accent">
          {{ QIXI_EDITION }} · {{ QIXI_DATE }}
        </p>
      </section>
    </div>
  </section>
</template>
<style scoped>.settings-card{border:1px solid var(--color-border);border-radius:var(--radius-lg);background:rgba(255,250,250,.78);padding:1.5rem;box-shadow:var(--shadow-card)}.settings-title{font-size:1.25rem;font-weight:600}.setting-label,small{display:block;font-size:.75rem;color:var(--color-text-secondary)}.setting-row{display:flex;min-height:4.5rem;align-items:center;justify-content:space-between;gap:1rem}.setting-row strong{display:block;font-size:.95rem;font-weight:500}.setting-row input{height:1.25rem;width:1.25rem;accent-color:var(--color-accent)}</style>
