<script setup lang="ts">
import {
  APP_SUBTITLE,
  APP_TITLE,
  HOME_HERO_TEXT,
  INITIAL_VERSION,
  QIXI_DATE,
  QIXI_EDITION,
} from '@/config/content'

defineProps<{ relationshipDay: number; startDate: string }>()
</script>

<template>
  <section class="qixi-hero relative mx-auto flex min-h-[calc(100vh-4rem)] max-w-content items-center overflow-hidden px-5 py-14 sm:px-8 sm:py-20">
    <span
      class="qixi-floating-heart qixi-floating-heart-one"
      aria-hidden="true"
    >♥</span>
    <span
      class="qixi-floating-heart qixi-floating-heart-two"
      aria-hidden="true"
    >♥</span>

    <div class="relative z-10 grid w-full items-center gap-12 lg:grid-cols-[minmax(0,1fr)_21rem] lg:gap-20">
      <div class="max-w-3xl">
        <p class="qixi-edition-badge">
          <span aria-hidden="true">♥</span>
          {{ QIXI_EDITION }} · Version {{ INITIAL_VERSION }}
        </p>

        <h1 class="mt-8 text-5xl font-semibold leading-[1.08] tracking-[-0.045em] text-text sm:text-7xl lg:text-[5.5rem]">
          {{ APP_TITLE }}
        </h1>
        <p class="mt-5 text-base leading-7 text-secondary sm:text-lg">
          {{ APP_SUBTITLE }}
        </p>

        <div class="mt-11 flex flex-wrap items-center gap-4 sm:gap-6">
          <div class="qixi-day-counter">
            <span class="text-xs uppercase tracking-[0.22em] text-secondary">我们已经在一起</span>
            <strong class="mt-2 block text-5xl font-semibold tabular-nums text-accent sm:text-7xl">Day {{ relationshipDay }}</strong>
          </div>
          <span class="hidden h-16 w-px bg-border sm:block" />
          <p class="text-sm leading-7 tracking-[0.1em] text-secondary">
            {{ startDate.replaceAll('-', '.') }}<br>至今 · 未完待续
          </p>
        </div>

        <p class="mt-10 whitespace-pre-line text-xl font-medium leading-9 text-text sm:text-2xl sm:leading-10">
          {{ HOME_HERO_TEXT.join('\n') }}
        </p>
        <a
          class="qixi-story-action mt-9 inline-flex min-h-12 items-center gap-3 rounded-full px-6 text-sm font-medium"
          href="#love-calendar"
        ><span aria-hidden="true">♥</span> 查看我们的故事 <span aria-hidden="true">↓</span></a>
      </div>

      <aside class="qixi-date-card mx-auto w-full max-w-sm" aria-label="七夕纪念日期">
        <div class="qixi-heart-seal" aria-hidden="true">♥</div>
        <p class="mt-8 text-xs uppercase tracking-[0.3em] text-gold">
          Chinese Valentine's Day
        </p>
        <p class="mt-3 text-lg font-semibold tracking-[0.14em] text-text">
          {{ QIXI_EDITION }}
        </p>
        <p class="mt-7 text-5xl font-semibold tracking-[-0.04em] text-accent">
          08 <span class="text-2xl text-gold">/</span> 19
        </p>
        <p class="mt-2 text-xs tracking-[0.2em] text-secondary">
          {{ QIXI_DATE }}
        </p>
        <div class="mx-auto my-7 h-px w-12 bg-accent/25" />
        <p class="text-sm leading-7 text-secondary">
          把爱写进日历，<br>也写进每一个普通的明天。
        </p>
      </aside>
    </div>
  </section>
</template>

<style scoped>
.qixi-hero::before {
  position: absolute;
  inset: 1.5rem;
  border: 1px solid rgba(181, 22, 50, .07);
  border-radius: 2.5rem;
  content: "";
  pointer-events: none;
}
.qixi-edition-badge { display: inline-flex; align-items: center; gap: .6rem; border: 1px solid rgba(181, 22, 50, .18); border-radius: 999px; background: rgba(255, 255, 255, .62); padding: .55rem .85rem; color: var(--color-accent); font-size: .7rem; letter-spacing: .18em; text-transform: uppercase; box-shadow: 0 10px 30px rgba(103, 20, 36, .06); }
.qixi-edition-badge > span { font-size: .65rem; }
.qixi-day-counter { border-left: 3px solid var(--color-accent); padding-left: 1.25rem; }
.qixi-story-action { border: 1px solid var(--color-accent); background: var(--color-accent); color: #fff; box-shadow: 0 14px 35px rgba(181, 22, 50, .22); transition: transform .2s ease, box-shadow .2s ease; }
.qixi-story-action:hover { transform: translateY(-2px); box-shadow: 0 18px 40px rgba(181, 22, 50, .28); }
.qixi-date-card { position: relative; border: 1px solid rgba(181, 22, 50, .18); border-radius: 2.25rem; background: rgba(255, 250, 250, .82); padding: 2.25rem 2rem; text-align: center; box-shadow: 0 28px 80px rgba(103, 20, 36, .14); backdrop-filter: blur(16px); }
.qixi-date-card::before, .qixi-date-card::after { position: absolute; height: 1.35rem; width: 1.35rem; border-color: rgba(181, 22, 50, .25); content: ""; }
.qixi-date-card::before { top: .8rem; left: .8rem; border-left: 1px solid; border-top: 1px solid; }
.qixi-date-card::after { right: .8rem; bottom: .8rem; border-right: 1px solid; border-bottom: 1px solid; }
.qixi-heart-seal { display: grid; height: 6rem; width: 6rem; place-items: center; margin: 0 auto; border: .35rem double rgba(255, 255, 255, .85); border-radius: 999px; background: var(--color-accent); color: #fff; font-size: 2.35rem; box-shadow: 0 14px 35px rgba(181, 22, 50, .28); transform: rotate(-5deg); }
.qixi-floating-heart { position: absolute; color: rgba(181, 22, 50, .035); font-size: 17rem; line-height: 1; pointer-events: none; }
.qixi-floating-heart-one { top: -4rem; left: -5rem; transform: rotate(-14deg); }
.qixi-floating-heart-two { right: 18rem; bottom: -7rem; font-size: 12rem; transform: rotate(12deg); }
@media (max-width: 1023px) { .qixi-date-card { max-width: 32rem; } .qixi-floating-heart-two { right: -3rem; } }
@media (max-width: 639px) { .qixi-hero { min-height: auto; padding-top: 4.5rem; } .qixi-hero::before { inset: .75rem; border-radius: 1.75rem; } .qixi-date-card { padding: 2rem 1.25rem; } }
</style>
