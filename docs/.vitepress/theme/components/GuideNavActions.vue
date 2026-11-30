<script setup lang="ts">
import { computed, onMounted, onBeforeUnmount, ref } from 'vue'
import { useData, withBase } from 'vitepress'
import { Github } from 'lucide-vue-next'
import { releasesPageUrl } from '../data/releases'
const { page } = useData()
const isGuide = computed(() => page.value.relativePath.startsWith('guide/'))
const scrolled = ref(false)
const repository = releasesPageUrl.replace(/\/releases$/, '')
const onScroll = () => { scrolled.value = window.scrollY > 0 }
onMounted(() => {
  onScroll()
  window.addEventListener('scroll', onScroll, { passive: true })
})
onBeforeUnmount(() => window.removeEventListener('scroll', onScroll))
</script>

<template>
  <div v-if="isGuide" class="pj-guide-nav-actions" :data-scrolled="scrolled">
    <a class="pj-guide-github" :href="repository" target="_blank" rel="noopener noreferrer"><Github :size="16" :stroke-width="1.6" /> GitHub</a>
    <a class="pj-guide-invite" :href="withBase('/invite/')">申请邀请码</a>
  </div>
</template>
