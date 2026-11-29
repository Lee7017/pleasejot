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
        const rect = element => {
          const value = element?.getBoundingClientRect()
          return value ? { x: value.x, y: value.y, width: value.width, right: value.right } : null
        }
        const style = element => element && getComputedStyle(element)
        const featureRail = document.querySelector('.pj-home-feature-rail')
        const featureHeading = document.querySelector('.pj-home-section-heading h2')
        const more = document.querySelector('.pj-home-more')
        const platforms = document.querySelector('.pj-home-platform')
        return {
          title: document.querySelector('.pj-home h1')?.textContent?.replace(/\s+/g, ''),
          background: style(document.body)?.backgroundColor,
          textColor: style(document.querySelector('.pj-home h1'))?.color,
          overflow: Math.max(0, document.documentElement.scrollWidth - innerWidth),
          features: document.querySelectorAll('.pj-home-feature').length,
          platformItems: document.querySelectorAll('.pj-home-platform-item').length,
          platformColumns: getComputedStyle(document.querySelector('.pj-home-platform-list')).gridTemplateColumns.split(' ').length,
          featureControlsDisplay: getComputedStyle(document.querySelector('.pj-home-rail-controls')).display,
          moreVisible: !!more && style(more).display !== 'none' && style(more).visibility !== 'hidden' && Number(style(more).opacity) > 0.95,
          platformVisible: !!platforms && style(platforms).display !== 'none' && style(platforms).visibility !== 'hidden' && Number(style(platforms).opacity) > 0.95,
          featureRail: featureRail ? {
            width: featureRail.clientWidth,
            scrollWidth: featureRail.scrollWidth,
            card: rect(featureRail.querySelector('.pj-home-feature'))
          } : null,
          featureHeading: featureHeading?.textContent?.trim(),
          fakePreview: !!document.querySelector('.preview-browser, .preview-workspace'),
          motionHidden: document.querySelectorAll('.pj-home [style*="opacity: 0"]').length,
          navLinks: [...document.querySelectorAll('.VPNavBarMenuLink')].map(link => link.textContent?.trim()),
          h1Opacity: style(document.querySelector('.pj-home h1'))?.opacity
        }
      })

      assert(home.title?.includes('让每份记录，成为自己的资产'), 'homepage title missing')
      assert(home.background === (variant.scheme === 'dark' ? 'rgb(17, 18, 20)' : 'rgb(255, 255, 255)'),
        'wrong page background ' + home.background)
      assert(home.overflow <= 2, 'horizontal overflow ' + home.overflow)
      assert(home.features === 3, 'feature rail should contain three real product features')
      assert(home.platformItems === 5, 'platform strip should list Windows, macOS, Android, iOS and iPadOS')
      const expectedPlatformColumns = variant.width >= 1280 ? 5 : variant.width > 680 ? 3 : 1
      assert(home.platformColumns === expectedPlatformColumns, 'unbalanced platform layout ' + home.platformColumns)
      assert(home.moreVisible && home.platformVisible, 'a lower homepage section is hidden')
      assert(!home.fakePreview, 'a hand-drawn fake application screenshot remains')
      assert(home.h1Opacity === '1', 'homepage title is not visible')
      if (variant.width >= 1280) {
        assert(home.featureRail?.scrollWidth <= home.featureRail?.width + 2, 'desktop feature cards are clipped')
        assert(home.featureControlsDisplay === 'none', 'desktop feature controls should be hidden when all cards fit')
      } else {
        assert(home.featureRail?.scrollWidth > home.featureRail?.width, 'tablet/mobile feature rail is not horizontally scrollable')
      }

      if (variant.width === 1440 || variant.width === 390) {
        await page.screenshot({
          path: path.join(output, variant.width + '-light-home.png'),
          fullPage: true,
          animations: 'disabled'
        })
      }

      if (variant.width < 1280) {
        await page.locator('.pj-home-rail-controls button[aria-label="下一项"]').click()
        await page.waitForTimeout(80)
        const scrollLeft = await page.locator('.pj-home-feature-rail').evaluate(element => element.scrollLeft)
        assert(scrollLeft > 0, 'feature carousel next button did not move the rail')
      }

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
