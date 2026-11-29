import { chromium } from 'playwright'
import { mkdirSync } from 'node:fs'
import path from 'node:path'

const origin = process.env.PREVIEW_URL || 'http://127.0.0.1:4173/pleasejot/'
const output = 'pleasejot-visual-review/complex-motion'
mkdirSync(output, { recursive: true })
const browser = await chromium.launch({ headless: true })
const failures = []
const assert = (ok, message) => { if (!ok) throw new Error(message) }

try {
  for (const width of [320, 390, 768, 1024, 1280, 1440]) {
    for (const colorScheme of ['light', 'dark']) {
      const page = await browser.newPage({
        viewport: { width, height: 900 },
        colorScheme,
        reducedMotion: 'no-preference'
      })
      const errors = []
      page.on('pageerror', error => errors.push(error.message))
      try {
        const response = await page.goto(origin, { waitUntil: 'networkidle', timeout: 45000 })
        assert(response?.ok(), 'home HTTP ' + response?.status())
        await page.locator('.pj-home-feature-rail').waitFor()
        await page.waitForTimeout(100)

        const layout = await page.evaluate(() => {
          const rail = document.querySelector('.pj-home-feature-rail')
          const cards = [...document.querySelectorAll('.pj-home-feature')]
          const platformList = document.querySelector('.pj-home-platform-list')
          const style = element => {
            const css = getComputedStyle(element)
            return {
              background: css.backgroundColor,
              radius: css.borderRadius,
              shadow: css.boxShadow,
              borderBottomWidth: css.borderBottomWidth
            }
          }
          const rect = element => {
            const r = element.getBoundingClientRect()
            return { x: r.x, width: r.width, right: r.right }
          }
          const firstCard = cards[0]
          const gap = parseFloat(getComputedStyle(rail).columnGap) || 0
          return {
            featureCount: cards.length,
            cardStyles: cards.map(style),
            firstCard: firstCard ? rect(firstCard) : null,
            railWidth: rail.clientWidth,
            railScrollWidth: rail.scrollWidth,
            gap,
            visibleCards: firstCard ? Math.floor((rail.clientWidth + gap) / (firstCard.getBoundingClientRect().width + gap)) : 0,
            contentRows: [...document.querySelectorAll('.pj-home-content-row')].map(style),
            platformItems: [...document.querySelectorAll('.pj-home-platform-item')].map(style),
            platformCount: document.querySelectorAll('.pj-home-platform-item').length,
            platformText: platformList?.textContent || '',
            platformColumns: getComputedStyle(platformList).gridTemplateColumns.split(' ').length,
            featureControls: getComputedStyle(document.querySelector('.pj-home-rail-controls')).display,
            overflow: Math.max(0, document.documentElement.scrollWidth - innerWidth)
          }
        })

        const expectedCards = width >= 1280 ? 3 : width > 680 ? 2 : 1
        const expectedPlatformColumns = width >= 1280 ? 5 : width > 680 ? 3 : 1
        assert(layout.featureCount === 3, 'expected three product features: ' + JSON.stringify(layout))
        assert(layout.visibleCards === expectedCards, 'wrong number of visible feature cards: ' + JSON.stringify(layout))
        assert(layout.platformCount === 5, 'expected Windows, macOS, Android, iOS and iPadOS')
        assert(/Windows/.test(layout.platformText) && /macOS/.test(layout.platformText) &&
          /Android/.test(layout.platformText) && /iOS/.test(layout.platformText) &&
          /iPadOS/.test(layout.platformText), 'platform labels are incomplete')
        assert(layout.platformColumns === expectedPlatformColumns, 'wrong platform column count: ' + JSON.stringify(layout))
        assert(layout.cardStyles.every(style => style.radius === '16px' && style.shadow === 'none'),
          'feature cards do not follow the restrained surface style: ' + JSON.stringify(layout.cardStyles))
        assert(layout.contentRows.length === 3 && layout.contentRows.every(style =>
          style.background === 'rgba(0, 0, 0, 0)' && style.borderBottomWidth === '1px'),
          'content rows are missing their separators: ' + JSON.stringify(layout.contentRows))
        assert(layout.platformItems.length === 5 && layout.platformItems.every(style =>
          style.background === 'rgba(0, 0, 0, 0)' && style.borderBottomWidth === '1px'),
          'platform rows are missing their separators: ' + JSON.stringify(layout.platformItems))
        assert(layout.overflow <= 2, 'horizontal overflow at ' + width + ': ' + layout.overflow)
        if (width >= 1280) {
          assert(layout.railScrollWidth <= layout.railWidth + 2, 'desktop cards are clipped')
          assert(layout.featureControls === 'none', 'desktop rail controls should be hidden')
        } else {
          assert(layout.railScrollWidth > layout.railWidth, 'tablet/mobile feature rail should scroll')
          assert(layout.featureControls !== 'none', 'tablet/mobile rail controls are hidden')
        }

        await page.screenshot({
          path: path.join(output, width + '-' + colorScheme + '-home.png'),
          fullPage: true,
          animations: 'disabled'
        })

        if (width < 1280) {
          await page.locator('.pj-home-rail-controls button[aria-label="下一项"]').click()
          const moved = await page.locator('.pj-home-feature-rail').evaluate(el => el.scrollLeft)
          assert(moved > 0, 'feature rail arrow does not move to the next card')
        }

        await page.emulateMedia({ reducedMotion: 'reduce' })
        const transition = await page.locator('.pj-home-feature').first().evaluate(el =>
          getComputedStyle(el).transitionDuration.split(',')[0].trim()
        )
        assert(parseFloat(transition) <= .001, 'reduced motion is not respected: ' + transition)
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
  console.error('COMPLEX_MOTION_FAILURES ' + JSON.stringify(failures))
  process.exitCode = 1
} else {
  console.log('COMPLEX_MOTION_REGRESSION_PASSED')
}
