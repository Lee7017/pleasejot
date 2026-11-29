<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount } from 'vue'
import { withBase } from 'vitepress'
import {
  ArrowLeft, ArrowRight, BookOpen, Download, FileAudio, FileSpreadsheet,
  FileText, FileType, FileVideo, FolderTree, Laptop, Monitor, Network,
  PencilLine, Play, Presentation, Smartphone, Tablet
} from 'lucide-vue-next'
import { releasePlatforms } from '../data/releases'

const home = ref<HTMLElement | null>(null)
const featureRail = ref<HTMLElement | null>(null)
const motionReady = ref(false)
let observer: IntersectionObserver | undefined
let preference: MediaQueryList | undefined

const features = [
  {
    number: '01',
    label: '文件树管理',
    title: '多篇笔记，按自己的方式归档。',
    description: '用熟悉的文件夹和 Markdown 文件组织内容。目录清晰，资料始终由你掌握。',
    href: '/guide/folders.html',
    link: '了解文件树',
    Icon: FolderTree
  },
  {
    number: '02',
    label: 'Super MarkDown',
    title: '一篇笔记，不止一种内容。',
    description: '在 Markdown 中加入手写画布、音频、视频，以及 Word、Excel、PPT、PDF 等附件。',
    href: '/guide/attachments.html',
    link: '了解多格式附件',
    Icon: FileText
  },
  {
    number: '03',
    label: '局域网同步',
    title: '设备之间，主动同步资料。',
    description: '通过局域网连接自己的设备，按需要发起同步；文件保存在自己的设备中。',
    href: '/guide/sync.html',
    link: '了解局域网同步',
    Icon: Network
  }
]

const platformIcons = {
  monitor: Monitor,
  smartphone: Smartphone,
  laptop: Laptop,
  tablet: Tablet
}
const platforms = releasePlatforms.map(item => ({
  ...item,
  Icon: platformIcons[item.icon]
}))
const availablePlatforms = releasePlatforms
  .filter(item => item.status === '已发布')
  .map(item => item.name)
  .join('、')

function stopMotion() {
  observer?.disconnect()
  observer = undefined
  motionReady.value = false
  home.value?.querySelectorAll('.pj-home-visible').forEach(element => {
    element.classList.remove('pj-home-visible')
  })
}

function startMotion() {
  stopMotion()
  if (!home.value || preference?.matches) return
  motionReady.value = true
  if (!('IntersectionObserver' in window)) return
  observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue
      entry.target.classList.add('pj-home-visible')
      observer?.unobserve(entry.target)
    }
  }, { threshold: 0.12, rootMargin: '0px 0px -24px 0px' })
  home.value.querySelectorAll('[data-pj-home-reveal]').forEach(element => observer?.observe(element))
}

function scrollFeatures(direction: -1 | 1) {
  const rail = featureRail.value
  const firstCard = rail?.querySelector<HTMLElement>('.pj-home-feature')
  if (!rail || !firstCard) return
  const gap = Number.parseFloat(getComputedStyle(rail).columnGap || '16') || 16
  rail.scrollBy({
    left: direction * (firstCard.getBoundingClientRect().width + gap),
    behavior: preference?.matches ? 'auto' : 'smooth'
  })
}

onMounted(() => {
  preference = window.matchMedia('(prefers-reduced-motion: reduce)')
  startMotion()
  preference.addEventListener('change', startMotion)
})
onBeforeUnmount(() => {
  preference?.removeEventListener('change', startMotion)
  stopMotion()
})
</script>

<template>
  <main ref="home" class="pj-home" :class="{ 'pj-home-motion': motionReady }">
    <section class="pj-home-hero">
      <div class="pj-home-hero-inner">
        <p class="pj-home-kicker">PLEASEJOT <span>·</span> 本地优先的 Markdown 资料库</p>
        <h1>让每份记录，<br class="pj-home-mobile-break" />成为自己的资产。</h1>
        <p class="pj-home-lead">
          用 Markdown 写作，用文件树整理，把手写、音视频与多格式附件放进同一篇笔记。
        </p>
        <div class="pj-home-actions">
          <a class="pj-home-button primary" :href="withBase('/download/')">
            <Download :size="17" stroke-width="1.8" /> 下载 PleaseJot
          </a>
          <a class="pj-home-button secondary" :href="withBase('/demo/')">
            在线体验 <Play :size="15" stroke-width="1.8" />
          </a>
        </div>
        <p class="pj-home-platform-note">
          {{ availablePlatforms }} 已开放下载
          <span>·</span>
          <a :href="withBase('/download/')">查看平台状态 <ArrowRight :size="13" /></a>
        </p>
        <p class="pj-home-invite">
          想提前体验？<a :href="withBase('/invite/')">申请内测邀请码 <ArrowRight :size="13" /></a>
        </p>
      </div>
    </section>

    <section class="pj-home-features" aria-labelledby="pj-home-features-title">
      <div class="pj-home-section-heading">
        <div>
          <p class="pj-home-section-kicker">CORE FEATURES</p>
          <h2 id="pj-home-features-title">记录、整理与扩展，各有其位。</h2>
          <p>围绕一篇笔记，把常用的资料管理能力放在一起。</p>
        </div>
        <div class="pj-home-rail-controls" aria-label="功能介绍翻页">
          <button type="button" aria-label="上一项" @click="scrollFeatures(-1)">
            <ArrowLeft :size="17" />
          </button>
          <button type="button" aria-label="下一项" @click="scrollFeatures(1)">
            <ArrowRight :size="17" />
          </button>
        </div>
      </div>

      <div ref="featureRail" class="pj-home-feature-rail">
        <article
          v-for="feature in features"
          :key="feature.number"
          class="pj-home-feature"
          data-pj-home-reveal
        >
          <div class="pj-home-feature-meta">
            <span>{{ feature.number }}</span>
            <span>{{ feature.label }}</span>
          </div>
          <component :is="feature.Icon" class="pj-home-feature-icon" :size="34" :stroke-width="1.45" aria-hidden="true" />
          <div class="pj-home-feature-copy">
            <h3>{{ feature.title }}</h3>
            <p>{{ feature.description }}</p>
            <a :href="withBase(feature.href)">{{ feature.link }} <ArrowRight :size="15" /></a>
          </div>
        </article>
      </div>
    </section>

    <section class="pj-home-more" data-pj-home-reveal>
      <div class="pj-home-more-copy">
        <p class="pj-home-section-kicker">MORE THAN MARKDOWN</p>
        <h2>一篇笔记，<br />容纳多种内容。</h2>
        <p>
          Markdown 负责组织文字，其他内容按需要放进正文。笔记不再局限于纯文本，也不必把资料拆散到不同应用。
        </p>
        <a class="pj-home-inline-link" :href="withBase('/guide/attachments.html')">
          查看附件使用说明 <ArrowRight :size="16" />
        </a>
      </div>

      <div class="pj-home-content-list">
        <div class="pj-home-content-row">
          <PencilLine :size="21" :stroke-width="1.6" aria-hidden="true" />
          <div><strong>手写 / 绘图</strong><span>在笔记中加入可编辑的手写画布。</span></div>
          <span class="pj-home-content-kind">画布</span>
        </div>
        <div class="pj-home-content-row">
          <div class="pj-home-media-icons">
            <FileAudio :size="19" :stroke-width="1.6" />
            <FileVideo :size="19" :stroke-width="1.6" />
          </div>
          <div><strong>音频 / 视频</strong><span>把声音和影像作为笔记内容的一部分。</span></div>
          <span class="pj-home-content-kind">媒体</span>
        </div>
        <div class="pj-home-content-row">
          <div class="pj-home-office-icons">
            <FileText :size="18" />
            <FileSpreadsheet :size="18" />
            <Presentation :size="18" />
            <FileType :size="18" />
          </div>
          <div><strong>Word / Excel / PPT / PDF</strong><span>Office 与 PDF 附件支持渲染查看，不直接编辑原文件。</span></div>
          <span class="pj-home-content-kind">附件</span>
        </div>
      </div>
    </section>

    <section class="pj-home-platform" data-pj-home-reveal>
      <div class="pj-home-platform-copy">
        <p class="pj-home-section-kicker">YOUR DEVICES</p>
        <h2>资料留在自己的设备里。</h2>
        <p>
          PleaseJot 以本地文件和附件目录为主。局域网同步由你主动发起，不依赖中心云存储来保存笔记。
        </p>
        <a class="pj-home-inline-link" :href="withBase('/guide/sync.html')">
          了解设备同步 <ArrowRight :size="16" />
        </a>
      </div>

      <div class="pj-home-platform-list">
        <div v-for="platform in platforms" :key="platform.name" class="pj-home-platform-item">
          <component :is="platform.Icon" :size="23" :stroke-width="1.55" aria-hidden="true" />
          <span class="pj-home-platform-name">{{ platform.name }}</span>
          <span class="pj-home-platform-status" :class="{ live: platform.status === '已发布' }">
            {{ platform.status }}
          </span>
        </div>
      </div>
    </section>

    <section class="pj-home-cta">
      <div>
        <p class="pj-home-section-kicker">GET STARTED</p>
        <h2>从一篇笔记开始。</h2>
        <p>下载 PleaseJot，或先打开浏览器演示，了解基本操作。</p>
      </div>
      <div class="pj-home-cta-actions">
        <a class="pj-home-button primary" :href="withBase('/download/')">
          <Download :size="16" /> 下载软件
        </a>
        <a class="pj-home-button secondary" :href="withBase('/guide/')">
          <BookOpen :size="16" /> 阅读文档
        </a>
      </div>
    </section>
  </main>
</template>
