import type { Theme } from 'vitepress'
import { h, onMounted, watch } from 'vue'
import { useData, withBase } from 'vitepress'
import { releasesPageUrl } from './data/releases'
import DefaultTheme from 'vitepress/theme'
import HomeLanding from './components/HomeLanding.vue'
import DownloadCards from './components/DownloadCards.vue'
import IosSupport from './components/IosSupport.vue'
import DemoNotice from './components/DemoNotice.vue'
import ScreenshotPage from './components/ScreenshotPage.vue'
import InviteRequest from './components/InviteRequest.vue'
import BackToTop from './components/BackToTop.vue'
import FeedbackForm from './components/FeedbackForm.vue'
import DocPageHeader from './components/DocPageHeader.vue'
import DocLinkCards from './components/DocLinkCards.vue'
import ChangelogTimeline from './components/ChangelogTimeline.vue'
import './custom.css'
import './styles/apple-colors.css'
import './styles/visual-refresh.css'
import './styles/apple-color-usage.css'
import './styles/page-design.css'
import './styles/product-pages.css'
import './styles/row-layout.css'
import './styles/reference-design.css'

export default {
  extends: DefaultTheme,
  Layout: () => h(DefaultTheme.Layout, null, {
    'layout-bottom': () => h(BackToTop),
    'nav-bar-content-after': () => h('div', { class: 'pj-header-actions' }, [
      h('a', { class: 'pj-header-github', href: releasesPageUrl.replace(/\/releases$/, ''), target: '_blank', rel: 'noopener noreferrer' }, [
        h('svg', { viewBox: '0 0 24 24', width: 16, height: 16, fill: 'none', stroke: 'currentColor', 'stroke-width': 1.8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' }, [
          h('path', { d: 'M9 19c-4.3 1.4-4.3-2.5-6-3m12 6v-3.9a3.4 3.4 0 0 0-.9-2.7c3 0 6.1-1.1 6.1-6.2a4.8 4.8 0 0 0-1.3-3.3 4.4 4.4 0 0 0-.1-3.3s-1.1-.4-3.8 1.3a13.2 13.2 0 0 0-7 0C5.3 2.2 4.2 2.6 4.2 2.6a4.4 4.4 0 0 0-.1 3.3 4.8 4.8 0 0 0-1.3 3.3c0 5.1 3.1 6.2 6.1 6.2a3.4 3.4 0 0 0-.9 2.7V22' })
        ]), 'GitHub'
      ]),
      h('a', { class: 'pj-header-invite', href: withBase('/invite/') }, '申请邀请码')
    ]),
    'doc-before': () => h(DocPageHeader)
  }),
  setup() {
    // VitePress 1.6.4 的 force-auto 使用系统媒体查询，但动态切换
    // 不负责维护 html.dark；保留首屏脚本，再监听系统设置实时更新类名。
    const { isDark } = useData()
    onMounted(() => {
      watch(isDark, enabled => {
        document.documentElement.classList.toggle('dark', enabled)
      }, { immediate: true })
    })
  },
  enhanceApp({ app }) {
    app.component('HomeLanding', HomeLanding)
    app.component('DownloadCards', DownloadCards)
    app.component('IosSupport', IosSupport)
    app.component('DemoNotice', DemoNotice)
    app.component('ScreenshotPage', ScreenshotPage)
    app.component('InviteRequest', InviteRequest)
    app.component('FeedbackForm', FeedbackForm)
    app.component('DocLinkCards', DocLinkCards)
    app.component('ChangelogTimeline', ChangelogTimeline)
  }
} satisfies Theme
