import type { Theme } from 'vitepress'
import { h, onMounted, watch } from 'vue'
import { useData, withBase } from 'vitepress'
import DefaultTheme from 'vitepress/theme'
import './base.css'
import './styles/guide.css'
import './styles/apple-pages.css'
import GuideNavActions from './components/GuideNavActions.vue'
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

export default {
  extends: DefaultTheme,
  Layout: () => h(DefaultTheme.Layout, null, {
    'layout-bottom': () => h(BackToTop),
    'doc-before': () => h(DocPageHeader),
    'nav-bar-content-after': () => h(GuideNavActions)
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
  enhanceApp({ app, router }) {
    // The independent landing page owns its HTML, CSS and native animation
    // lifecycle. A client-side Markdown route must not mount the fallback
    // homepage in place of that document.
    if (typeof window !== 'undefined') {
      router.onBeforeRouteChange = to => {
        const target = new URL(to, window.location.href)
        const home = new URL(withBase('/'), window.location.href)
        if (target.origin === home.origin &&
            (target.pathname === home.pathname || target.pathname === home.pathname + 'index.html')) {
          if (window.location.href === target.href) window.location.reload()
          else window.location.assign(target.href)
          return false
        }
      }
    }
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
