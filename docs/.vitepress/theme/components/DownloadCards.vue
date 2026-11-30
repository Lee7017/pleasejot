<script setup lang="ts">
import { onMounted, onBeforeUnmount, ref } from 'vue'
import { withBase } from 'vitepress'
import { Download, Github, ArrowUpRight, Menu, X } from 'lucide-vue-next'
import { releasePlatforms, releasesPageUrl } from '../data/releases'
import IosSupport from './IosSupport.vue'


const downloadPlatforms = releasePlatforms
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
      </div>

      <div class="download-grid dl-list dl-reveal" aria-label="平台下载">
        <article v-for="item in downloadPlatforms" :key="item.name" class="download-card dl-platform" :data-platform="item.name">
          <div class="dl-device-art" aria-hidden="true">
            <svg viewBox="0 0 420 210" fill="none" class="dl-device" focusable="false">
              <defs>
                <linearGradient :id="'dl-screen-' + item.icon" x1="0" y1="0" x2="1" y2="1" gradientUnits="objectBoundingBox">
                  <stop stop-color="var(--dl-screen-start)" /><stop offset="1" stop-color="var(--dl-screen-end)" />
                </linearGradient>
                <linearGradient :id="'dl-metal-' + item.icon" x1="0" y1="0" x2="0" y2="1" gradientUnits="objectBoundingBox">
                  <stop stop-color="var(--dl-metal-light)" /><stop offset="1" stop-color="var(--dl-metal-dark)" />
                </linearGradient>
              </defs>
              <g v-if="item.name === 'Windows'">
                <ellipse cx="210" cy="193" rx="131" ry="8" fill="var(--dl-device-shadow)" />
                <rect x="78" y="15" width="264" height="157" rx="9" fill="#303030" />
                <rect x="83" y="20" width="254" height="142" rx="4" :fill="'url(#dl-screen-' + item.icon + ')'" />
                <rect x="83" y="20" width="254" height="142" rx="4" stroke="var(--dl-device-line)" />
                <circle cx="210" cy="167" r="1.5" fill="#8c8c8c" />
                <path d="M196 172h28l5 15h-38z" :fill="'url(#dl-metal-' + item.icon + ')'" />
                <rect x="171" y="187" width="78" height="5" rx="2.5" fill="var(--dl-metal-dark)" />
                <image :href="withBase('/logo.svg')" x="187" y="68" width="46" height="46" />
              </g>
              <g v-else-if="item.name === 'Android'">
                <ellipse cx="210" cy="195" rx="91" ry="8" fill="var(--dl-device-shadow)" />
                <g transform="translate(128 15) rotate(-9 47 86)">
                  <rect width="94" height="172" rx="15" fill="#414141" />
                  <rect x="4" y="4" width="86" height="164" rx="11" :fill="'url(#dl-screen-' + item.icon + ')'" />
                  <circle cx="47" cy="12" r="2.4" fill="#393939" />
                  <rect x="32" y="159" width="30" height="2" rx="1" fill="#777" />
                </g>
                <g transform="translate(198 23) rotate(8 47 86)">
                  <rect width="94" height="172" rx="15" fill="#303030" />
                  <rect x="4" y="4" width="86" height="164" rx="11" :fill="'url(#dl-screen-' + item.icon + ')'" />
                  <circle cx="47" cy="12" r="2.4" fill="#393939" />
                  <image :href="withBase('/logo.svg')" x="28" y="65" width="38" height="38" />
                  <rect x="32" y="159" width="30" height="2" rx="1" fill="#777" />
                </g>
              </g>
              <g v-else-if="item.name === 'macOS'">
                <ellipse cx="210" cy="190" rx="156" ry="8" fill="var(--dl-device-shadow)" />
                <rect x="88" y="17" width="244" height="154" rx="10" fill="#303030" />
                <rect x="93" y="22" width="234" height="143" rx="5" :fill="'url(#dl-screen-' + item.icon + ')'" />
                <rect x="93" y="22" width="234" height="143" rx="5" stroke="var(--dl-device-line)" />
                <path d="M196 22h28v5a3 3 0 0 1-3 3h-22a3 3 0 0 1-3-3z" fill="#303030" />
                <image :href="withBase('/logo.svg')" x="187" y="71" width="46" height="46" />
                <path d="M88 171h244l28 13v3c0 3-8 5-17 5H77c-9 0-17-2-17-5v-3z" :fill="'url(#dl-metal-' + item.icon + ')'" />
                <path d="M60 184h300M184 171h52l-4 4h-44z" stroke="var(--dl-metal-dark)" stroke-width="1.3" />
              </g>
              <g v-else>
                <ellipse cx="211" cy="194" rx="126" ry="8" fill="var(--dl-device-shadow)" />
                <rect x="87" y="22" width="240" height="165" rx="13" fill="#303030" />
                <rect x="93" y="28" width="228" height="153" rx="8" :fill="'url(#dl-screen-' + item.icon + ')'" />
                <circle cx="207" cy="25" r="1.4" fill="#8a8a8a" />
                <image :href="withBase('/logo.svg')" x="166" y="83" width="44" height="44" />
                <rect x="263" y="54" width="72" height="142" rx="13" fill="#414141" />
                <rect x="267" y="58" width="64" height="134" rx="9" :fill="'url(#dl-screen-' + item.icon + ')'" />
                <rect x="289" y="62" width="20" height="5" rx="2.5" fill="#303030" />
                <image :href="withBase('/logo.svg')" x="285" y="111" width="28" height="28" />
                <rect x="289" y="186" width="20" height="2" rx="1" fill="#777" />
              </g>
            </svg>
          </div>
          <div class="dl-platform-copy">
            <div class="dl-platform-title">
              <h2>{{ item.name }}</h2>
              <span v-if="item.status === '已发布' && item.url" class="dl-version">v{{ item.version }}</span>
            </div>
            <p v-if="item.status === '已发布' && item.url">{{ item.description }}</p>
            <p v-else>尚未开放下载</p>
            <div class="dl-platform-action">
              <a v-if="item.status === '已发布' && item.url" class="dl-button download-action" :href="item.url" :aria-label="'下载 ' + item.name" target="_blank" rel="noopener noreferrer"><Download :size="16" :stroke-width="1.8" /> 下载 {{ item.name === 'Windows' ? 'EXE' : item.name === 'Android' ? 'APK' : item.name }}</a>
              <a v-else-if="item.name === 'iOS / iPadOS'" class="dl-button dl-secondary" href="#ios-support">开发者支持计划 <ArrowUpRight :size="14" /></a>
              <span v-else class="dl-button dl-unavailable" aria-disabled="true">暂未发布</span>
            </div>
          </div>
        </article>
      </div>

      <section class="dl-support dl-reveal" aria-label="iOS 开发者支持计划">
        <IosSupport />
      </section>
      <div class="dl-bottom dl-reveal">
        <a :href="releasesPageUrl" target="_blank" rel="noopener noreferrer">历史版本 <ArrowUpRight :size="14" /></a>
        <a :href="withBase('/guide/install.html')">安装教程 <ArrowUpRight :size="14" /></a>
        <a :href="withBase('/changelog/')">更新日志 <ArrowUpRight :size="14" /></a>
        <a :href="withBase('/invite/')">申请邀请码 <ArrowUpRight :size="14" /></a>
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

/* Four equal platform tiles; device artwork is symbolic, not app screenshots. */
.pj-download-page {
  --dl-tile:#f2f2f2;
  --dl-screen-start:#fafafa;
  --dl-screen-end:#e0e0e0;
  --dl-metal-light:#d6d6d6;
  --dl-metal-dark:#9b9b9b;
  --dl-device-line:#0000000a;
  --dl-device-shadow:#0000000b;
}
.dark .pj-download-page {
  --dl-tile:#242424;
  --dl-screen-start:#555;
  --dl-screen-end:#333;
  --dl-metal-light:#9b9b9b;
  --dl-metal-dark:#626262;
  --dl-device-line:#ffffff0a;
  --dl-device-shadow:#00000030;
}
.pj-download-page .dl-content { width:100%; max-width:1088px; margin:0 auto; padding:112px 24px 72px; }
.pj-download-page .dl-intro { text-align:center; margin:0 0 44px; }
.pj-download-page .dl-intro h1 { margin:0; font-size:40px; line-height:1.3; font-weight:500; letter-spacing:-.035em; }
.pj-download-page .download-grid.dl-list {
  display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:20px;
  border:0; background:transparent; overflow:visible; align-items:stretch;
}
.pj-download-page .dl-platform {
  display:flex; flex-direction:column; min-width:0; margin:0; padding:0;
  border:0; border-radius:16px; overflow:hidden; background:var(--dl-tile);
}
.pj-download-page .dl-device-art {
  display:grid; place-items:center; height:208px; padding:18px 22px 0;
}
.pj-download-page .dl-device { display:block; width:100%; max-width:400px; height:100%; overflow:visible; }
.pj-download-page .dl-platform-copy { display:flex; flex-direction:column; flex:1; align-items:center; padding:18px 24px 28px; min-width:0; }
.pj-download-page .dl-platform-title { display:flex; align-items:center; justify-content:center; flex-wrap:wrap; gap:10px; margin:0 0 8px; }
.pj-download-page .dl-platform-title h2 { font-size:25px; line-height:1.3; font-weight:500; letter-spacing:-.025em; margin:0; }
.pj-download-page .dl-version { color:var(--dl-muted); font-size:12px; font-variant-numeric:tabular-nums; }
.pj-download-page .dl-platform-copy p { margin:0; color:var(--dl-muted); font-size:14px; line-height:1.6; text-align:center; }
.pj-download-page .dl-platform-action { display:flex; justify-content:center; width:100%; margin-top:auto; padding-top:22px; }
.pj-download-page .dl-platform-action .dl-button { min-width:152px; min-height:42px; font-size:14px; }
.pj-download-page .dl-secondary { background:transparent; color:var(--dl-text); border:1px solid var(--dl-border); }
.pj-download-page .dl-secondary:hover { background:var(--dl-neutral); }
.pj-download-page .dl-unavailable { background:transparent; border:1px solid var(--dl-border); color:var(--dl-muted); cursor:default; }
.pj-download-page .dl-unavailable:hover,.pj-download-page .dl-unavailable:active { background:transparent; transform:none; }
.pj-download-page .dl-support { margin:28px 0 0; border:1px solid var(--dl-border); border-radius:16px; }
.pj-download-page .ios-support-card.download-card { margin:0; padding:24px 28px; border:0; background:transparent; }
.pj-download-page .ios-card-title > span { font-size:13px; }
.pj-download-page .ios-card-title h2 { margin:0; font-size:18px; font-weight:500; line-height:1.5; letter-spacing:-.025em; }
.pj-download-page .ios-card-icon { width:40px; height:40px; border-radius:8px; background:var(--dl-neutral); }
.pj-download-page .ios-support-link { box-shadow:none; font-size:13px; font-weight:500; border-color:var(--dl-border); }
.pj-download-page .ios-funding-row > span,.pj-download-page .ios-sync-line { font-size:13px; }
.pj-download-page .ios-funding-row > strong { font-weight:600; }
.pj-download-page .ios-danmaku-panel { border-radius:8px; border:1px solid var(--dl-border); background:var(--dl-surface); }
.pj-download-page .ios-danmaku-empty { font-size:13px; }
.pj-download-page .dl-bottom { display:flex; flex-wrap:wrap; align-items:center; justify-content:center; gap:12px 28px; padding-top:32px; }
.pj-download-page .dl-bottom a { display:inline-flex; align-items:center; gap:5px; color:var(--dl-muted); font-size:14px; font-weight:400; }
.pj-download-page .dl-bottom a:hover { color:var(--dl-text); text-decoration:underline; text-underline-offset:3px; }
.pj-download-page .dl-reveal { animation:dlGlassReveal .7s cubic-bezier(.16,1,.3,1) both; }
.pj-download-page .dl-list { animation-delay:.06s; }
.pj-download-page .dl-support { animation-delay:.12s; }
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
  .pj-download-page .dl-content { padding:94px 16px 48px; }
  .pj-download-page .dl-intro { margin-bottom:30px; }
  .pj-download-page .dl-intro h1 { font-size:32px; }
  .pj-download-page .download-grid.dl-list { grid-template-columns:1fr; gap:16px; }
  .pj-download-page .dl-device-art { height:190px; padding:14px 16px 0; }
  .pj-download-page .dl-platform-copy { padding:14px 16px 24px; }
  .pj-download-page .dl-platform-title h2 { font-size:23px; }
  .pj-download-page .dl-platform-action { padding-top:18px; }
  .pj-download-page .dl-support { margin-top:24px; }
  .pj-download-page .ios-support-card.download-card { padding:20px 16px; }
  .pj-download-page .ios-sync-line { font-size:11px; flex-wrap:wrap; white-space:normal; }
  .pj-download-page .ios-card-title h2 { font-size:15px; }
  .pj-download-page .ios-card-title > span { font-size:12px; }
  .pj-download-page .ios-card-intro { gap:8px; }
}
@media(max-width:360px) {
  .pj-download-page .ios-card-heading { grid-template-columns:minmax(0,1fr); }
  .pj-download-page .ios-support-link { justify-self:start; margin-left:48px; }
}
@media(prefers-reduced-motion:reduce) {
  .pj-download-page .dl-reveal { animation:none; }
  .pj-download-page .dl-nav-header,.pj-download-page .dl-button,.pj-download-page .dl-nav-primary a { transition:none; }
}
</style>
