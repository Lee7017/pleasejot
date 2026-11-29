<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount } from 'vue'
import { withBase } from 'vitepress'
import { ArrowLeft, ArrowRight, FileAudio, FileText, Folder, Monitor, PencilLine, RefreshCw, Smartphone } from 'lucide-vue-next'
import { releasePlatforms } from '../data/releases'

const rail = ref<HTMLElement | null>(null)
const active = ref(0)
const slots = ref([0, 1, 2])
const moving = ref(false)
const instant = ref(false)
const reduced = ref(false)
let frameA = 0
let frameB = 0
let finishTimer: ReturnType<typeof setTimeout> | undefined
let intendedActive = 0
let timer: ReturnType<typeof setTimeout> | undefined
let preference: MediaQueryList | undefined
let pointerInside = false
let focusInside = false
const features = [
  { id: 'folders', label: '本地文件', first: '文件树管理', second: '多篇笔记，各有其位', link: '了解文件树', href: '/guide/folders.html' },
  { id: 'attachments', label: 'Super MarkDown', first: '一篇笔记', second: '容纳更多内容', link: '了解多格式附件', href: '/guide/attachments.html' },
  { id: 'sync', label: '自己的设备', first: '局域网同步', second: '按需连接，主动同步', link: '了解设备同步', href: '/guide/sync.html' }
]
const platforms = releasePlatforms.flatMap(p => p.name === 'iOS / iPadOS'
  ? [{ ...p, name: 'iOS' }, { ...p, name: 'iPadOS' }] : [p])
const availablePlatforms = releasePlatforms.filter(p => p.status === '已发布' && p.url).map(p => p.name).join('、')
const links = [
  { name: '下载', href: '/download/' }, { name: '使用文档', href: '/guide/' },
  { name: '在线体验', href: '/demo/' }, { name: '更新日志', href: '/changelog/' }
]
const aboutLinks = [
  { name: '关于', href: '/about/' }, { name: '用户反馈', href: '/feedback/' },
  { name: '软件截图', href: '/screenshots/' }, { name: '开源致谢', href: '/acknowledgements/' },
  { name: '第三方许可证', href: '/licenses/' }
]
function clearAuto() { if (timer !== undefined) clearTimeout(timer); timer = undefined }
function scheduleAuto(delay = 3000) {
  clearAuto()
  if (reduced.value || moving.value || pointerInside || focusInside || document.hidden) return
  timer = setTimeout(() => move(1), delay)
}
function finishMove() {
  if (finishTimer !== undefined) clearTimeout(finishTimer)
  cancelAnimationFrame(frameA)
  cancelAnimationFrame(frameB)
  active.value = intendedActive
  instant.value = true
  slots.value = features.map((_, i) => (i - active.value + features.length) % features.length)
  moving.value = false
  frameA = requestAnimationFrame(() => { instant.value = false })
  scheduleAuto()
}
function move(direction: -1 | 1) {
  if (moving.value) return
  clearAuto()
  intendedActive = (active.value + direction + features.length) % features.length
  if (reduced.value) { finishMove(); return }
  moving.value = true
  instant.value = true
  // Reposition only the wrapping card outside the viewport, then move all
  // cards in the same direction. The template uses 1800ms slot transitions.
  slots.value = slots.value.map(slot => direction < 0 && slot === 2 ? -1 : slot)
  frameA = requestAnimationFrame(() => {
    frameB = requestAnimationFrame(() => {
      instant.value = false
      slots.value = slots.value.map(slot => slot - direction)
      finishTimer = setTimeout(finishMove, 1800)
    })
  })
}
function onPointer(inside: boolean) { pointerInside = inside; if (inside) clearAuto(); else scheduleAuto() }
function onFocusOut(e: FocusEvent) {
  if (!rail.value?.parentElement?.contains(e.relatedTarget as Node | null)) {
    focusInside = false; scheduleAuto()
  }
}
function syncMotion() { reduced.value = !!preference?.matches; if (reduced.value && moving.value) finishMove(); else scheduleAuto(4000) }
function onVisibility() { scheduleAuto(4000) }
onMounted(() => {
  preference = window.matchMedia('(prefers-reduced-motion: reduce)')
  preference.addEventListener('change', syncMotion)
  document.addEventListener('visibilitychange', onVisibility)
  syncMotion()
})
onBeforeUnmount(() => {
  clearAuto()
  if (finishTimer !== undefined) clearTimeout(finishTimer)
  cancelAnimationFrame(frameA)
  cancelAnimationFrame(frameB)
  preference?.removeEventListener('change', syncMotion)
  document.removeEventListener('visibilitychange', onVisibility)
})
</script>

<template>
  <main class="pj-home pj-reference-home">
    <section class="pj-home-hero">
      <div class="pj-home-hero-inner">
        <h1 aria-label="让每份记录，成为自己的资产。">
          <span class="pj-title-part" aria-hidden="true"><span v-for="(char, i) in Array.from('让每份记录，')" :key="i" class="pj-title-char" :style="{ '--delay': (i * 30 + 100) + 'ms' }">{{ char }}</span></span><br class="pj-home-mobile-break" /><span class="pj-title-part" aria-hidden="true"><span v-for="(char, i) in Array.from('成为自己的资产。')" :key="i" class="pj-title-char" :style="{ '--delay': (i * 30 + 350) + 'ms' }">{{ char }}</span></span>
        </h1>
        <p class="pj-home-lead">本地优先的 Markdown 笔记与资料管理工具</p>
        <div class="pj-home-actions">
          <div class="pj-home-install">
            <span>{{ availablePlatforms }} 已开放下载</span>
            <a class="pj-home-button secondary" :href="withBase('/demo/')">在线体验</a>
          </div>
          <a class="pj-home-button primary" :href="withBase('/download/')">下载 PleaseJot <ArrowRight :size="17" :stroke-width="1.8" /></a>
        </div>
      </div>
    </section>

    <section class="pj-home-features" aria-label="核心功能" aria-roledescription="轮播" @mouseenter="onPointer(true)" @mouseleave="onPointer(false)" @focusin="focusInside = true; clearAuto()" @focusout="onFocusOut">
      <div ref="rail" class="pj-home-feature-rail" :class="{ 'is-reduced': reduced }" :data-moving="moving" :data-active="active">
        <article v-for="(feature, i) in features" :key="feature.id" class="pj-home-feature" :class="{ 'no-transition': instant }" :data-slot="slots[i]" :style="{ '--slot': slots[i] }" :aria-label="feature.first" :inert="slots[i] < 0 || slots[i] > 1">
          <div class="pj-feature-art">
            <div class="pj-home-feature-copy">
              <p class="pj-feature-label">{{ feature.label }}</p>
              <h3>{{ feature.first }}<br />{{ feature.second }}</h3>
              <a :href="withBase(feature.href)">{{ feature.link }} <ArrowRight :size="15" /></a>
            </div>
            <div v-if="feature.id === 'folders'" class="pj-feature-preview pj-folder-preview">
              <div class="pj-preview-head"><span>我的笔记</span><small>功能示意</small></div>
              <div v-for="(name, j) in ['学习资料','工作项目','读书笔记.md']" :key="name" class="pj-preview-row"><span class="pj-preview-icon"><component :is="j === 2 ? FileText : Folder" :size="17" :stroke-width="1.5" /></span>{{ name }}</div>
            </div>
            <div v-else-if="feature.id === 'attachments'" class="pj-feature-preview pj-attachment-preview">
              <div class="pj-preview-head"><span>学习笔记.md</span><small>功能示意</small></div>
              <p>Markdown 正文与附件</p>
              <div class="pj-preview-content"><PencilLine :size="16" />手写 / 绘图</div>
              <div class="pj-preview-content"><FileAudio :size="16" />音频 / 视频</div>
              <div class="pj-preview-content"><FileText :size="16" />Word · Excel · PPT · PDF</div>
            </div>
            <div v-else class="pj-feature-preview pj-sync-preview">
              <div class="pj-preview-head"><span>设备同步</span><small>功能示意</small></div>
              <div class="pj-sync-devices"><div><Monitor :size="36" :stroke-width="1.5" />Windows</div><RefreshCw :size="24" :stroke-width="1.5" /><div><Smartphone :size="36" :stroke-width="1.5" />Android</div></div>
              <p>设备发现 · 配对 · 同步</p>
            </div>
          </div>
        </article>
      </div>
      <div class="pj-home-rail-controls" aria-label="功能介绍翻页">
        <button type="button" aria-label="上一项" :disabled="moving" @click="move(-1)"><ArrowLeft :size="23" :stroke-width="1.6" /></button>
        <button type="button" aria-label="下一项" :disabled="moving" @click="move(1)"><ArrowRight :size="23" :stroke-width="1.6" /></button>
      </div>
      <span class="pj-visually-hidden" aria-live="polite">当前功能：{{ features[active].first }}</span>
    </section>

    <section class="pj-home-platform">
      <div class="pj-home-platform-copy">
        <h2>在自己的设备上记录</h2>
        <p>本地保存，按需同步。{{ availablePlatforms.replace('、', ' 与 ') }} 已开放下载。</p>
        <a class="pj-home-inline-link" :href="withBase('/download/')">查看平台状态 <ArrowRight :size="16" /></a>
      </div>
      <div class="pj-home-platform-list">
        <div v-for="platform in platforms" :key="platform.name" class="pj-home-platform-item">
          <span class="pj-home-platform-name">{{ platform.name }}</span>
          <span class="pj-home-platform-status">{{ platform.status === '已发布' && platform.url ? '已发布' : '尚未开放' }}</span>
        </div>
      </div>
    </section>

    <section class="pj-home-cta">
      <div><h2>从一篇笔记开始。</h2><p>下载 PleaseJot，或先打开浏览器演示。</p></div>
      <a class="pj-home-button primary" :href="withBase('/demo/')">在线体验</a>
    </section>

    <div class="pj-home-footer-links">
      <div class="pj-home-footer-brand">
        <a :href="withBase('/')"><img :src="withBase('/logo.svg')" alt="" width="20" height="20" /> <strong>PleaseJot</strong></a>
        <p>本地优先的 Markdown 笔记与资料管理工具。</p>
      </div>
      <div class="pj-home-footer-column"><h2>快捷入口</h2><a v-for="item in links" :key="item.href" :href="withBase(item.href)">{{ item.name }}</a></div>
      <div class="pj-home-footer-column"><h2>关于</h2><a v-for="item in aboutLinks" :key="item.href" :href="withBase(item.href)">{{ item.name }}</a></div>
    </div>
  </main>
</template>
