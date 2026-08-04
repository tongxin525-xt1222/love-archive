<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import LoveCalendar from '@/components/calendar/LoveCalendar.vue'
import ErrorState from '@/components/common/ErrorState.vue'
import LoadingSkeleton from '@/components/common/LoadingSkeleton.vue'
import AutoMediaCarousel from '@/components/home/AutoMediaCarousel.vue'
import FutureVersions from '@/components/home/FutureVersions.vue'
import HeroSection from '@/components/home/HeroSection.vue'
import RecentRecords from '@/components/home/RecentRecords.vue'
import { appConfig } from '@/config/app'
import { getRecentHomeMedia } from '@/services/media/mediaService'
import { getRecentRecords } from '@/services/records/recordService'
import { useRecordsStore } from '@/stores/records'
import type { HomeMediaItem } from '@/types/media'
import type { DayRecordSummary } from '@/types/records'
import { buildCalendarCells, calculateRelationshipDay, formatLocalDate, getMonthCalendarRange } from '@/utils/relationshipDay'

const store=useRecordsStore();const router=useRouter();const route=useRoute();const homeMedia=ref<HomeMediaItem[]>([]);const recent=ref<DayRecordSummary[]>([]);const homeLoading=ref(true)
const today=formatLocalDate(new Date(),appConfig.timezone);const validMonth=(v:unknown)=>typeof v==='string'&&/^\d{4}-(0[1-9]|1[0-2])$/.test(v)?v:today.slice(0,7);const monthKey=computed(()=>validMonth(route.query.month));const range=computed(()=>{const[y,m]=monthKey.value.split('-').map(Number);return getMonthCalendarRange(y??0,m??0)});const cells=computed(()=>buildCalendarCells(range.value,today,appConfig.relationshipStartDate));const relationshipDay=computed(()=>calculateRelationshipDay(appConfig.relationshipStartDate,today));const monthTitle=computed(()=>`${range.value.year} 年 ${range.value.month} 月`)
const loadMonth=(force=false)=>store.fetchMonthRecords(range.value,force);watch(monthKey,()=>void loadMonth(),{immediate:true})
const setMonth=async(y:number,m:number)=>{const d=new Date(Date.UTC(y,m-1,1));await router.replace({name:'home',query:{month:`${d.getUTCFullYear()}-${String(d.getUTCMonth()+1).padStart(2,'0')}`}})}
const loadHome=async()=>{homeLoading.value=true;const[mediaResult,recordResult]=await Promise.allSettled([getRecentHomeMedia(24),getRecentRecords(6)]);if(mediaResult.status==='fulfilled')homeMedia.value=mediaResult.value;if(recordResult.status==='fulfilled')recent.value=recordResult.value;homeLoading.value=false}
onMounted(()=>{if(!route.query.month)void router.replace({name:'home',query:{month:monthKey.value}});void loadHome()})
</script>
<template>
  <div>
    <HeroSection
      :relationship-day="relationshipDay"
      :start-date="appConfig.relationshipStartDate"
    />
    <AutoMediaCarousel
      :items="homeMedia"
      :loading="homeLoading"
    />
    <section
      id="love-calendar"
      class="mx-auto max-w-content scroll-mt-24 px-3 py-16 sm:px-8"
    >
      <div class="qixi-calendar-shell rounded-[2rem] border border-border bg-surface/65 p-3 shadow-card sm:p-7">
        <div class="mb-6 flex flex-wrap items-center justify-between gap-4 px-1">
          <div>
            <p class="qixi-section-rule">
              Qixi Calendar Archive
            </p><h2 class="mt-2 text-2xl font-semibold text-text sm:text-3xl">
              {{ monthTitle }}
            </h2>
          </div><div class="flex flex-wrap gap-2">
            <button
              class="calendar-action"
              type="button"
              aria-label="上一个月"
              @click="setMonth(range.year,range.month-1)"
            >
              ←
            </button><button
              class="calendar-action px-4"
              type="button"
              @click="router.replace({name:'home',query:{month:today.slice(0,7)}})"
            >
              今天
            </button><button
              class="calendar-action px-4"
              type="button"
              @click="router.replace({name:'home',query:{month:appConfig.relationshipStartDate.slice(0,7)}})"
            >
              最开始
            </button><button
              class="calendar-action"
              type="button"
              aria-label="下一个月"
              @click="setMonth(range.year,range.month+1)"
            >
              →
            </button><RouterLink
              class="calendar-action px-4"
              :to="{name:'record-new',query:{date:today}}"
            >
              写下一天
            </RouterLink>
          </div>
        </div>
        <LoadingSkeleton
          v-if="store.loading&&!store.currentMonthRecords.length"
          class="m-6"
        />
        <ErrorState
          v-else-if="store.error&&!store.currentMonthRecords.length"
          :message="store.error"
          @retry="loadMonth(true)"
        />
        <LoveCalendar
          v-else
          :cells="cells"
          :records="store.currentMonthRecords"
          :media="homeMedia"
          @empty-date="date=>router.push({name:'record-new',query:{date}})"
          @open-record="id=>router.push({name:'record-detail',params:{id}})"
        />
      </div>
    </section>
    <RecentRecords :records="recent" />
    <FutureVersions />
  </div>
</template>
<style scoped>.calendar-action{position:relative;display:inline-grid;min-height:2.75rem;min-width:2.75rem;place-items:center;border:1px solid var(--color-border);border-radius:999px;color:var(--color-text-secondary);font-size:.875rem;background:rgba(255,255,255,.58);transition:border-color .2s,color .2s,background .2s}.calendar-action:hover{border-color:rgba(181,22,50,.3);background:rgba(181,22,50,.06);color:var(--color-accent)}</style>
