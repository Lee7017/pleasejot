import { chromium } from 'playwright'
import { mkdirSync } from 'node:fs'

const origin = process.env.PREVIEW_URL || 'http://127.0.0.1:4173/pleasejot/'
const output = 'pleasejot-visual-review/motion'
mkdirSync(output, { recursive: true })
const browser = await chromium.launch({ headless: true })
const failures = []
const assert = (ok, message) => { if (!ok) throw new Error(message) }

try {
  for (const width of [320, 390, 768, 1440]) {
    for (const colorScheme of ['light', 'dark']) {
      const page = await browser.newPage({
        viewport: { width, height: 844 },
        colorScheme,
        reducedMotion: 'no-preference'
      })
      const errors = []
      page.on('pageerror', error => errors.push(error.message))
      try {
        const response = await page.goto(origin, { waitUntil: 'networkidle', timeout: 45000 })
        assert(response?.ok(), 'home HTTP ' + response?.status())
        await page.locator('.pj-home h1').waitFor({ state: 'visible' })

        const initial = await page.evaluate(() => {
          const sections = [...document.querySelectorAll('.pj-home > section')]
          const title = document.querySelector('.pj-home h1')
          const feature = document.querySelector('.pj-home-feature')
          const rail = document.querySelector('.pj-home-feature-rail')
          return {
            title: title?.textContent?.replace(/\\s/g, ''),
            sections: sections.length,
            visibleSections: sections.every(el => {
              const css = getComputedStyle(el)
              return css.display !== 'none' && css.visibility !== 'hidden' && Number(css.opacity) > .95
            }),
            titleAnimation: title ? getComputedStyle(title).animationName : '',
            railWidth: rail?.clientWidth ?? 0,
            railScrollWidth: rail?.scrollWidth ?? 0,
            featureWidth: feature?.getBoundingClientRect().width ?? 0,
            controlsDisplay: getComputedStyle(document.querySelector('.pj-home-rail-controls')).display,
            overflow: Math.max(0, document.documentElement.scrollWidth - innerWidth)
          }
        })
        assert(initial.title?.includes('让每份记录，成为自己的资产'), 'title text missing')
        assert(initial.sections === 5 && initial.visibleSections, 'homepage sections are hidden or missing')
        assert(initial.titleAnimation === 'none', 'homepage title unexpectedly animates')
        assert(initial.overflow <= 2, 'horizontal overflow ' + initial.overflow)

        if (width >= 1280) {
          assert(initial.railScrollWidth <= initial.railWidth + 2, 'desktop feature cards are clipped')
          assert(initial.controlsDisplay === 'none', 'desktop controls visible while all cards fit')
        } else {
          assert(initial.railScrollWidth > initial.railWidth, 'responsive feature rail should scroll')
          assert(initial.controlsDisplay !== 'none', 'feature rail controls are hidden')
        }

        await page.screenshot({
          path: output + '/' + width + '-' + colorScheme + '-home.png',
          fullPage: true,
          animations: 'disabled'
        })

        await page.emulateMedia({ reducedMotion: 'reduce' })
        const transition = await page.locator('.pj-home-feature').first().evaluate(el =>
          getComputedStyle(el).transitionDuration.split(',')[0].trim()
        )
        assert(parseFloat(transition) <= .001, 'reduced motion did not shorten transitions: ' + transition)

        if (width < 1280) {
          await page.locator('.pj-home-rail-controls button[aria-label="下一项"]').click()
          const moved = await page.locator('.pj-home-feature-rail').evaluate(el => el.scrollLeft)
          assert(moved > 0, 'reduced-motion carousel control did not move immediately')
        }

        assert(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth <= 2),
          'horizontal overflow after reduced motion')
        assert(errors.length === 0, 'JavaScript errors: ' + errors.join(' | '))
      } catch (error) {
        failures.push(width + '/' + colorScheme + ': ' + String(error?.message || error))
      } finally {
        await page.close()
      }
    }
  }
} finally {
  await browser.close()
}

if (failures.length) {
  console.error('MOTION_REGRESSION_FAILURES ' + JSON.stringify(failures))
  process.exitCode = 1
} else {
  console.log('MOTION_REGRESSION_PASSED')
}
