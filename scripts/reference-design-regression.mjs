import { chromium } from 'playwright'
import { mkdirSync } from 'node:fs'
import path from 'node:path'

const origin = process.env.PREVIEW_URL || 'http://127.0.0.1:4173/pleasejot/'
const output = 'pleasejot-visual-review/reference-design'
mkdirSync(output, { recursive: true })
const browser = await chromium.launch({ headless: true })
const failures = []
const assert = (condition, message) => {
  if (!condition) throw new Error(message)
}

const variants = [
  { width: 320, height: 720, scheme: 'light' },
  { width: 390, height: 844, scheme: 'light' },
  { width: 768, height: 900, scheme: 'light' },
  { width: 1024, height: 900, scheme: 'dark' },
  { width: 1440, height: 900, scheme: 'light' },
  { width: 1920, height: 1080, scheme: 'dark' }
]

try {
  for (const variant of variants) {
    const page = await browser.newPage({
      viewport: { width: variant.width, height: variant.height },
      deviceScaleFactor: 1,
      isMobile: variant.width < 768,
      hasTouch: variant.width < 768,
      colorScheme: variant.scheme,
      reducedMotion: 'reduce'
    })
    const errors = []
    page.on('pageerror', error => errors.push(error.message))

    try {
      const response = await page.goto(origin, { waitUntil: 'networkidle', timeout: 45000 })
      assert(response?.ok(), 'home HTTP ' + response?.status())
      await page.waitForFunction(
        dark => document.documentElement.classList.contains('dark') === dark,
        variant.scheme === 'dark',
        { timeout: 10000 }
      )
      await page.locator('.pj-home h1').waitFor({ state: 'visible' })

      const home = await page.evaluate(() => {
        const rect = el => { const r = el.getBoundingClientRect(); return {x:r.x,y:r.y,w:r.width,h:r.height,right:r.right,bottom:r.bottom} }
        const q = s => document.querySelector(s)
        const cards = [...document.querySelectorAll('.pj-home-feature')]
        const platforms = [...document.querySelectorAll('.pj-home-platform-item')]
        const rail = q('.pj-home-feature-rail')
        return {
          title: q('.pj-home h1').textContent.replace(/\s+/g,''),
          background: getComputedStyle(document.body).backgroundColor,
          overflow: Math.max(0,document.documentElement.scrollWidth-innerWidth),
          rail: rect(rail), cards: cards.map(rect),
          controls: rect(q('.pj-home-rail-controls')),
          pill: rect(q('.pj-home-install')),
          pillText: q('.pj-home-install').textContent.trim(),
          subtitle: q('.pj-home-lead').textContent.trim(),
          platformText: platforms.map(x=>x.textContent.trim()),
          platforms: platforms.map(rect),
          cta: rect(q('.pj-home-cta')),
          footer: rect(q('.pj-home-footer-links')),
          previewLabels: [...document.querySelectorAll('.pj-feature-preview small')].map(x=>x.textContent.trim()),
          h1Opacity: getComputedStyle(q('.pj-home h1')).opacity,
          primaryLink: q('.pj-home-actions .primary').getAttribute('href'),
          demoLink: q('.pj-home-install a').getAttribute('href'),
          headerInvite: q('.pj-header-invite')?.getAttribute('href'),
          footerLinks: [...q('.pj-home-footer-links').querySelectorAll('a')].length
        }
      })
      assert(home.title.includes('让每份记录，成为自己的资产'), 'homepage title missing')
      assert(home.subtitle === '本地优先的 Markdown 笔记与资料管理工具', 'reference subtitle missing')
      assert(home.background === (variant.scheme === 'dark' ? 'rgb(17, 18, 20)' : 'rgb(255, 255, 255)'), 'wrong theme background')
      assert(home.overflow <= 2, 'horizontal page overflow ' + home.overflow)
      assert(home.cards.length === 3 && home.previewLabels.length === 3 && home.previewLabels.every(x=>x==='功能示意'), 'three labelled illustrative feature cards required')
      const cardWidth = Math.min(634,home.rail.w-32)
      assert(Math.abs(home.cards[0].w-cardWidth)<=2 && Math.abs(home.cards[0].h-cardWidth*300/634)<=2, 'feature aspect ratio/width mismatch '+JSON.stringify(home.cards))
      assert(Math.abs(home.cards[0].x-home.rail.x-(variant.width>=768?40:16))<=2, 'feature rail start inset mismatch')
      assert(home.controls.w>0 && home.controls.h>=44 && home.controls.y>=home.rail.bottom, 'carousel controls missing beneath cards')
      if (variant.width === 1440) assert(home.cards[1].right<=home.rail.right && home.cards[2].x<home.rail.right && home.cards[2].right>home.rail.right, 'desktop must show two cards and part of the next')
      if (variant.width<768) assert(home.cards[1].x>=home.rail.right-1, 'phone should show one card')
      assert(home.platforms.length===5 && ['Windows','Android','macOS','iOS','iPadOS'].every((x,i)=>home.platformText[i].startsWith(x)), 'platform list incomplete')
      if(variant.width<768){
        const [a,b,c,d,e]=home.platforms
        assert(Math.abs(a.y-b.y)<1 && Math.abs(c.y-d.y)<1 && c.y>a.y && e.y>c.y && Math.abs(e.x+e.w/2-(a.x+d.right)/2)<2, 'mobile platform cards must use 2+2+1 centered layout')
      } else assert(home.platforms.every(x=>Math.abs(x.y-home.platforms[0].y)<1), 'desktop platform cards must be in one row')
      assert(home.pillText.includes('已开放下载') && home.primaryLink.endsWith('/download/') && home.demoLink.endsWith('/demo/'), 'installation/download/demo links missing')
      assert(home.headerInvite?.endsWith('/invite/') && home.footerLinks===10, 'header invite or footer links missing')
      assert(home.cta.y>home.platforms[4].bottom && home.footer.y>home.cta.bottom, 'lower sections out of order')
      assert(home.h1Opacity==='1', 'title is not visible')

      if(variant.width===1440 || variant.width===390) await page.screenshot({path:path.join(output,variant.width+'-light-home.png'),fullPage:true,animations:'disabled'})
      const first = page.locator('.pj-home-feature[data-slot="0"]')
      const before = await first.getAttribute('aria-label')
      await page.locator('.pj-home-rail-controls button[aria-label="下一项"]').click()
      await page.waitForFunction(label=>document.querySelector('.pj-home-feature[data-slot="0"]')?.getAttribute('aria-label')!==label,before)
      await page.locator('.pj-home-rail-controls button[aria-label="上一项"]').click()
      await page.waitForFunction(label=>document.querySelector('.pj-home-feature[data-slot="0"]')?.getAttribute('aria-label')===label,before)
      assert(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth<=2), 'carousel movement caused overflow')

      // The mobile menu remains operable and does not introduce horizontal overflow.
      if (variant.width === 320 || variant.width === 390) {
        const hamburger = page.locator('.VPNavBarHamburger')
        assert(await hamburger.isVisible(), 'mobile navigation button is missing')
        await hamburger.click()
        const menu = page.locator('.VPNavScreen')
        await menu.waitFor({ state: 'visible' })
        assert(await menu.locator('.VPNavScreenMenuLink').count() === 7, 'mobile navigation links are incomplete')
        assert(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth <= 2),
          'mobile menu has horizontal overflow')
        await hamburger.click()
        await menu.waitFor({ state: 'detached', timeout: 5000 })

        await page.goto(new URL('feedback/', origin).href, { waitUntil: 'networkidle', timeout: 45000 })
        const feedbackHeading = page.locator('.feedback-page .feedback-intro h1')
        await feedbackHeading.waitFor({ state: 'visible' })
        const feedback = await page.evaluate(() => ({
          headingSize: getComputedStyle(document.querySelector('.feedback-page .feedback-intro h1')).fontSize,
          pagePosition: getComputedStyle(document.querySelector('.feedback-page')).position,
          pageTop: document.querySelector('.feedback-page').getBoundingClientRect().top,
          navHeight: document.querySelector('.VPNavBar').getBoundingClientRect().height,
          overflow: Math.max(0, document.documentElement.scrollWidth - innerWidth)
        }))
        assert(feedback.headingSize === '16px', 'mobile feedback heading is not compact: ' + feedback.headingSize)
        assert(feedback.pagePosition === 'fixed', 'mobile feedback page is not viewport-filling')
        assert(Math.abs(feedback.pageTop - feedback.navHeight) <= 1, 'mobile feedback page does not begin below the navigation')
        assert(feedback.overflow <= 2, 'mobile feedback page has horizontal overflow')
      }

      if (variant.width === 1920) {
        await page.goto(new URL('guide/', origin).href, { waitUntil: 'networkidle', timeout: 45000 })
        const guide = await page.evaluate(() => {
          const rect = element => {
            const r = element?.getBoundingClientRect()
            return r ? { width: r.width, right: r.right } : null
          }
          return {
            content: rect(document.querySelector('.VPDoc .content-container')),
            sidebar: rect(document.querySelector('.VPSidebar')),
            aside: rect(document.querySelector('.VPDocAside')),
            overflow: Math.max(0, document.documentElement.scrollWidth - innerWidth)
          }
        })
        assert(guide.content?.width >= 820, 'wide-screen guide content is too narrow ' + JSON.stringify(guide))
        assert(guide.sidebar?.right <= 350, 'wide-screen guide sidebar is too wide ' + JSON.stringify(guide))
        assert(1920 - (guide.aside?.right || 0) <= 200, 'wide-screen outline is too far from the right edge ' + JSON.stringify(guide))
        assert(guide.overflow <= 2, 'wide-screen guide overflows')
        await page.screenshot({
          path: path.join(output, '1920-dark-guide.png'),
          fullPage: false,
          animations: 'disabled'
        })
      }

      assert(errors.length === 0, 'JavaScript errors: ' + errors.join(' | '))
      console.log(JSON.stringify({ test: 'reference-design', width: variant.width, scheme: variant.scheme, ...home }))
    } catch (error) {
      failures.push(variant.width + '-' + variant.scheme + ': ' + String(error?.message || error))
    } finally {
      await page.close()
    }
  }
} finally {
  await browser.close()
}

if (failures.length) {
  console.error('REFERENCE_DESIGN_FAILURES ' + JSON.stringify(failures))
  process.exitCode = 1
} else {
  console.log('REFERENCE_DESIGN_REGRESSION_PASSED')
}
