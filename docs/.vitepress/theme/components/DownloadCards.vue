<script setup lang="ts">
import { onMounted, onBeforeUnmount, ref } from 'vue'
import { withBase } from 'vitepress'
import { Download, Monitor, Smartphone, Laptop, Tablet, Github, ArrowUpRight, Menu, X } from 'lucide-vue-next'
import { releasePlatforms, releasesPageUrl } from '../data/releases'
import IosSupport from './IosSupport.vue'

const iconMap = { monitor: Monitor, smartphone: Smartphone, laptop: Laptop, tablet: Tablet }
const downloadPlatforms = releasePlatforms.filter(item => item.name !== 'iOS / iPadOS')
const navigation = [
  { label: '首页', href: '/' },
  { label: '下载', href: '/download/' },
  { label: '使用文档', href: '/guide/' },
  { label: '在线体验', href: '/demo/' },
  { label: '更新日志', href: '/changelog/' },
  { label: '关于', href: '/about/' },
  { label: '用户反馈', href: '/feedback/' }
]
const scrolled = ref(false)
const menuOpen = ref(false)
const menuButton = ref<HTMLButtonElement | null>(null)
const navHeader = ref<HTMLElement | null>(null)
const repositoryUrl = releasesPageUrl.replace(/\/releases$/, '')
function updateScroll() { scrolled.value = window.scrollY > 0 }
function closeMenu() { menuOpen.value = false }
function onResize() { if (window.innerWidth >= 1280) closeMenu() }
function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape' && menuOpen.value) {
    closeMenu()
    menuButton.value?.focus()
  }
}
function onOutside(e: MouseEvent) {
  if (menuOpen.value && !navHeader.value?.contains(e.target as Node)) closeMenu()
}
onMounted(() => {
  updateScroll()
  window.addEventListener('scroll', updateScroll, { passive: true })
  window.addEventListener('resize', onResize, { passive: true })
  document.addEventListener('keydown', onKeydown)
  document.addEventListener('click', onOutside)
})
onBeforeUnmount(() => {
  window.removeEventListener('scroll', updateScroll)
  window.removeEventListener('resize', onResize)
  document.removeEventListener('keydown', onKeydown)
  document.removeEventListener('click', onOutside)
})
</script>

<template>
  <div class="pj-download-page">
    <header ref="navHeader" class="dl-nav-header" :class="{ 'dl-nav-scrolled': scrolled }">
      <div class="dl-nav-container">
        <div class="dl-brand-group">
          <button ref="menuButton" class="dl-menu-button" type="button" aria-label="打开导航菜单" aria-controls="dl-mobile-nav" :aria-expanded="menuOpen" @click="menuOpen = !menuOpen">
            <component :is="menuOpen ? X : Menu" :size="20" :stroke-width="1.8" />
          </button>
          <a class="dl-brand" :href="withBase('/')" aria-label="PleaseJot 首页"><img :src="withBase('/logo.svg')" alt="" width="28" height="28" /><span>PleaseJot</span></a>
        </div>
        <nav class="dl-nav-primary" aria-label="主导航">
          <a v-for="item in navigation" :key="item.href" :href="withBase(item.href)" :aria-current="item.href === '/download/' ? 'page' : undefined">{{ item.label }}</a>
        </nav>
        <div class="dl-nav-actions">
          <a class="dl-github" :href="repositoryUrl" target="_blank" rel="noopener noreferrer"><Github :size="16" :stroke-width="1.6" /> GitHub</a>
          <a class="dl-button dl-invite-top" :href="withBase('/invite/')">申请邀请码</a>
        </div>
      </div>
      <nav id="dl-mobile-nav" v-show="menuOpen" class="dl-mobile-nav" aria-label="移动导航">
        <a v-for="item in navigation" :key="item.href" :href="withBase(item.href)" :aria-current="item.href === '/download/' ? 'page' : undefined" @click="closeMenu">{{ item.label }}</a>
      </nav>
    </header>

    <main class="dl-content">
      <div class="dl-intro dl-reveal">
        <h1>下载 PleaseJot</h1>
        <div class="dl-help-links">
          <a :href="withBase('/guide/install.html')">安装教程 <ArrowUpRight :size="14" /></a>
          <a :href="withBase('/changelog/')">更新日志 <ArrowUpRight :size="14" /></a>
        </div>
      </div>
      <section class="dl-invite dl-reveal" aria-labelledby="download-invite-title">
        <h2 id="download-invite-title">申请内测邀请码</h2>
        <a class="dl-button" :href="withBase('/invite/')">申请邀请码 <ArrowUpRight :size="14" /></a>
      </section>

      <div class="download-grid dl-list dl-reveal" aria-label="平台下载">
        <article v-for="item in downloadPlatforms" :key="item.name" class="download-card dl-platform" :data-platform="item.name">
          <div class="dl-platform-icon"><component :is="iconMap[item.icon]" :size="24" :stroke-width="1.65" aria-hidden="true" /></div>
          <div class="dl-platform-copy">
            <div class="dl-platform-title">
              <h2>{{ item.name }}</h2>
              <span v-if="item.status === '已发布' && item.url" class="dl-version">{{ item.version }}</span>
            </div>
            <p>{{ item.description }}</p>
          </div>
          <div class="dl-platform-action">
            <a v-if="item.status === '已发布' && item.url" class="dl-button download-action" :href="item.url" :aria-label="'下载 ' + item.name" target="_blank" rel="noopener noreferrer"><Download :size="16" :stroke-width="1.8" /> 下载 {{ item.name === 'Windows' ? 'EXE' : item.name === 'Android' ? 'APK' : item.name }}</a>
            <span v-else class="download-action dl-unavailable" aria-disabled="true">尚未开放下载</span>
          </div>
        </article>
        <IosSupport />
      </div>

      <div class="dl-bottom dl-reveal">
        <a :href="releasesPageUrl" target="_blank" rel="noopener noreferrer"><Github :size="16" :stroke-width="1.6" /> 查看所有历史版本 <ArrowUpRight :size="14" /></a>
        <span>MSI 安装包及文件校验值见 GitHub Releases</span>
      </div>
    </main>
  </div>
</template>

<style>
/*
 * Download only. Source: 官网.zip/templates/generic/plugins/index.html
 * and _assets/skill-hub.css (page-content-container, nav-header,
 * nav-container, nav-link, glassReveal). All selectors are isolated to
 * this route; no shared theme, homepage, or other page styles changed.
 */
html:has(.pj-download-page) .VPNav { display: none; }
html:has(.pj-download-page) .VPContent { padding-top: 0 !important; }
html:has(.pj-download-page) { --dl-background:#fff; }
html.dark:has(.pj-download-page) { --dl-background:#181818; }
html:has(.pj-download-page) body,
html:has(.pj-download-page) .Layout { background:var(--dl-background); }
html:has(.pj-download-page) .VPFooter { border-top:1px solid rgba(0,0,0,.08); background:var(--dl-background); }
html.dark:has(.pj-download-page) .VPFooter { border-top-color:rgba(255,255,255,.12); }
html:has(.pj-download-page) .VPFooter .container { max-width:1280px; margin:0 auto; text-align:left; }
html:has(.pj-download-page) .VPFooter .copyright { text-align:left; font-size:12px; font-weight:400; }
.pj-download-page {
  --dl-text:#1c1c1e;
  --dl-muted:rgba(0,0,0,.60);
  --dl-border:rgba(0,0,0,.08);
  --dl-surface:#f9f9f9;
  --dl-neutral:rgba(0,0,0,.04);
  --dl-button:#202020;
  --dl-button-text:#fff;
  --dl-button-hover:#383838;
  --dl-nav-text:rgba(0,0,0,.9);
  --dl-nav-muted:rgba(0,0,0,.6);
  --dl-glass:#ffffffb8;
  --dl-glass-scroll:#fffffff0;
  --dl-glass-border:#00000012;
  --xs-ink:var(--dl-text);
  --xs-muted:var(--dl-muted);
  --xs-rule:var(--dl-border);
  --xs-border:var(--dl-border);
  --xs-soft:var(--dl-surface);
  --xs-frost-strong:var(--dl-background);
  --xs-glow:transparent;
  --xs-shadow:none;
  color:var(--dl-text);
  background:var(--dl-background);
  min-height:calc(100vh - 88px);
  font-family: "PingFang SC", -apple-system, BlinkMacSystemFont, "Segoe UI", "Microsoft YaHei", sans-serif;
}
.dark .pj-download-page {
  --dl-text:#f1f1f1;
  --dl-muted:rgba(255,255,255,.66);
  --dl-border:rgba(255,255,255,.12);
  --dl-surface:#242424;
  --dl-neutral:rgba(255,255,255,.06);
  --dl-button:#ededed;
  --dl-button-text:#202020;
  --dl-button-hover:#d5d5d5;
  --dl-nav-text:rgba(255,255,255,.95);
  --dl-nav-muted:rgba(255,255,255,.66);
  --dl-glass:#181818b8;
  --dl-glass-scroll:#181818f0;
  --dl-glass-border:#ffffff12;
}
.pj-download-page a { color:inherit; text-decoration:none; }
.pj-download-page :is(a,button):focus-visible { outline:2px solid currentColor; outline-offset:3px; }
.pj-download-page .dl-nav-header {
  position:fixed; left:0; right:0; top:0; z-index:50;
  background:var(--dl-glass); border-bottom:1px solid transparent;
  backdrop-filter:blur(18px) saturate(150%);
  -webkit-backdrop-filter:blur(18px) saturate(150%);
  transition:top .5s cubic-bezier(.25,1,.5,1),background-color .3s cubic-bezier(.25,1,.5,1),border-color .3s cubic-bezier(.25,1,.5,1);
}
.pj-download-page .dl-nav-scrolled { background:var(--dl-glass-scroll); border-bottom-color:var(--dl-glass-border); }
.pj-download-page .dl-nav-container { display:flex; align-items:center; justify-content:space-between; max-width:1280px; min-height:60px; width:calc(100% - 32px); margin:0 auto; padding:10px 0; gap:12px; }
.pj-download-page .dl-brand-group { display:flex; min-width:0; align-items:center; gap:8px; }
.pj-download-page .dl-brand { display:flex; align-items:center; gap:8px; white-space:nowrap; font-size:20px; font-weight:650; letter-spacing:-.035em; line-height:1; }
.pj-download-page .dl-brand img { width:28px; height:28px; border-radius:6px; flex:none; }
.pj-download-page .dl-menu-button { display:grid; place-items:center; flex:none; width:40px; height:40px; border-radius:50%; background:transparent; color:var(--dl-text); }
.pj-download-page .dl-menu-button:hover { background:var(--dl-neutral); }
.pj-download-page .dl-nav-primary { display:none; align-items:center; gap:16px; white-space:nowrap; }
.pj-download-page .dl-nav-primary a,
.pj-download-page .dl-mobile-nav a { display:inline-flex; height:40px; align-items:center; justify-content:center; padding:0 10px; font-size:14px; font-weight:500; letter-spacing:-.01em; color:var(--dl-nav-muted); transition:color .2s cubic-bezier(.25,1,.5,1); }
.pj-download-page .dl-nav-primary a:hover,
.pj-download-page .dl-mobile-nav a:hover,
.pj-download-page [aria-current="page"] { color:var(--dl-nav-text); }
.pj-download-page [aria-current="page"] { font-weight:600; }
.pj-download-page .dl-nav-actions { display:flex; align-items:center; gap:8px; flex:none; }
.pj-download-page .dl-github { display:none; align-items:center; gap:6px; height:36px; padding:0 12px 0 14px; border-radius:999px; background:rgba(57,87,255,.08); color:#1f2c8f; font-size:14px; font-weight:500; }
.dark .pj-download-page .dl-github { color:#b0bbff; background:#30354f; }
.pj-download-page .dl-mobile-nav { position:absolute; top:100%; left:0; right:0; max-height:calc(100dvh - 61px); overflow:auto; padding:10px 16px 18px; background:var(--dl-glass-scroll); border-bottom:1px solid var(--dl-border); }
.pj-download-page .dl-mobile-nav a { display:flex; min-height:44px; justify-content:flex-start; border-radius:8px; padding:0 12px; }
.pj-download-page .dl-mobile-nav a:hover { background:var(--dl-neutral); }
@media(min-width:768px) {
  .pj-download-page .dl-nav-container { width:calc(100% - 96px); gap:24px; }
  .pj-download-page .dl-github { display:inline-flex; }
}
@media(min-width:1280px) {
  .pj-download-page .dl-nav-container { display:grid; grid-template-columns:auto minmax(0,1fr) auto; column-gap:32px; }
  .pj-download-page .dl-nav-primary { display:flex; gap:4px; }
  .pj-download-page .dl-menu-button,.pj-download-page .dl-mobile-nav { display:none !important; }
  .pj-download-page .dl-nav-actions { justify-self:end; gap:12px; }
}
.pj-download-page .dl-button {
  display:inline-flex; align-items:center; justify-content:center; gap:7px;
  min-height:40px; padding:0 16px; border:1px solid transparent; border-radius:999px;
  background:var(--dl-button); color:var(--dl-button-text);
  font-size:13px; font-weight:500; line-height:22px; white-space:nowrap;
  transition:background-color .2s ease-out,transform .15s ease;
}
.pj-download-page .dl-button:hover { background:var(--dl-button-hover); }
.pj-download-page .dl-button:active { transform:scale(.97); }
.pj-download-page .dl-invite-top { min-height:36px; font-size:14px; }
.pj-download-page .dl-content { width:100%; max-width:1280px; margin:0 auto; padding:80px 16px 53px; }
@media(min-width:768px) { .pj-download-page .dl-content { padding-top:112px; } }
@media(min-width:1440px) { .pj-download-page .dl-content { padding-inline:0; } }
.pj-download-page .dl-intro { display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:14px; margin-bottom:24px; }
.pj-download-page .dl-intro h1 { margin:0; font-size:32px; line-height:1.5; font-weight:500; letter-spacing:-.025em; }
.pj-download-page .dl-help-links { display:flex; align-items:center; gap:20px; }
.pj-download-page .dl-help-links a,.pj-download-page .dl-bottom a { display:inline-flex; align-items:center; gap:5px; color:var(--dl-muted); font-size:14px; font-weight:400; }
.pj-download-page .dl-help-links a:hover,.pj-download-page .dl-bottom a:hover { color:var(--dl-text); text-decoration:underline; text-underline-offset:3px; }
.pj-download-page .dl-invite { display:flex; justify-content:space-between; align-items:center; gap:16px; margin:0 0 24px; padding:18px 20px; border:1px solid var(--dl-border); border-radius:12px; background:var(--dl-surface); }
.pj-download-page .dl-invite h2 { font-size:16px; font-weight:600; line-height:1.5; letter-spacing:-.01em; margin:0; }
.pj-download-page .download-grid.dl-list { display:block; border:1px solid var(--dl-border); border-radius:8px; overflow:hidden; background:var(--dl-background); }
.pj-download-page .dl-platform { display:grid; grid-template-columns:40px minmax(0,1fr) auto; align-items:center; column-gap:12px; margin:0; padding:24px 20px; border:0; border-bottom:1px solid var(--dl-border); min-height:97px; }
.pj-download-page .dl-platform-icon { width:40px; height:40px; border-radius:8px; display:grid; place-items:center; background:var(--dl-neutral); color:var(--dl-text); }
.pj-download-page .dl-platform-copy { min-width:0; }
.pj-download-page .dl-platform-title { display:flex; flex-wrap:wrap; align-items:center; gap:8px; margin-bottom:5px; }
.pj-download-page .dl-platform-title h2 { font-size:16px; font-weight:500; line-height:1.5; letter-spacing:-.025em; margin:0; }
.pj-download-page .dl-version { display:inline-flex; align-items:center; height:20px; padding:0 8px; border:1px solid var(--dl-border); border-radius:12px; font-size:11px; color:var(--dl-muted); font-variant-numeric:tabular-nums; }
.pj-download-page .dl-platform-copy p { font-size:13px; line-height:1.55; color:var(--dl-muted); margin:0; }
.pj-download-page .dl-platform-action { display:flex; align-items:center; justify-content:flex-end; }
.pj-download-page .dl-unavailable { color:var(--dl-muted); font-size:13px; white-space:nowrap; }
.pj-download-page .ios-support-card.download-card { margin:0; padding:24px 20px; border:0; background:transparent; }
.pj-download-page .ios-card-title > span { font-size:13px; }
.pj-download-page .ios-card-title h2 { margin:0; font-size:16px; font-weight:500; line-height:1.5; letter-spacing:-.025em; }
.pj-download-page .ios-card-icon { width:40px; height:40px; border-radius:8px; background:var(--dl-neutral); }
.pj-download-page .ios-support-link { box-shadow:none; font-size:13px; font-weight:500; border-color:var(--dl-border); }
.pj-download-page .ios-funding-row > span,.pj-download-page .ios-sync-line { font-size:13px; }
.pj-download-page .ios-funding-row > strong { font-weight:600; }
.pj-download-page .ios-danmaku-panel { border-radius:8px; border:1px solid var(--dl-border); background:var(--dl-surface); }
.pj-download-page .ios-danmaku-empty { font-size:13px; }
.pj-download-page .dl-bottom { display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:12px; padding-top:20px; }
.pj-download-page .dl-bottom > span { color:var(--dl-muted); font-size:13px; line-height:1.55; }
.pj-download-page .dl-reveal { animation:dlGlassReveal .7s cubic-bezier(.16,1,.3,1) both; }
.pj-download-page .dl-invite { animation-delay:.06s; }
.pj-download-page .dl-list { animation-delay:.12s; }
.pj-download-page .dl-bottom { animation-delay:.18s; }
@keyframes dlGlassReveal {
  0% { filter:blur(4px); opacity:0; transform:translateY(16px) scale(.98); }
  to { filter:blur(0); opacity:1; transform:translateY(0) scale(1); }
}
@media(max-width:767px) {
  .pj-download-page .dl-brand { font-size:18px; gap:6px; }
  .pj-download-page .dl-brand-group { gap:4px; }
  .pj-download-page .dl-menu-button { margin-left:-8px; }
  .pj-download-page .dl-invite-top { padding:0 12px; font-size:13px; }
  .pj-download-page .dl-intro { gap:8px; }
  .pj-download-page .dl-help-links { gap:16px; }
  .pj-download-page .dl-invite { padding:16px; }
  .pj-download-page .dl-platform { grid-template-columns:40px minmax(0,1fr); padding:20px 16px; row-gap:12px; }
  .pj-download-page .dl-platform-action { grid-column:2; justify-content:flex-start; }
  .pj-download-page .ios-support-card.download-card { padding:20px 16px; }
  .pj-download-page .ios-sync-line { font-size:11px; flex-wrap:wrap; white-space:normal; }
  .pj-download-page .ios-card-title h2 { font-size:15px; }
  .pj-download-page .ios-card-title > span { font-size:12px; }
  .pj-download-page .ios-card-intro { gap:8px; }
}
@media(max-width:360px) {
  .pj-download-page .dl-invite { gap:8px; }
  .pj-download-page .dl-invite .dl-button { padding:0 12px; }
  .pj-download-page .ios-card-heading { grid-template-columns:minmax(0,1fr); }
  .pj-download-page .ios-support-link { justify-self:start; margin-left:48px; }
}
@media(prefers-reduced-motion:reduce) {
  .pj-download-page .dl-reveal { animation:none; }
  .pj-download-page .dl-nav-header,.pj-download-page .dl-button,.pj-download-page .dl-nav-primary a { transition:none; }
}
</style>
