import { chromium } from 'playwright'
import { mkdirSync } from 'node:fs'

const origin = process.env.PREVIEW_URL || 'http://127.0.0.1:4173/pleasejot/'
const dir = 'pleasejot-visual-review/apple-colors'
mkdirSync(dir, { recursive: true })
const browser = await chromium.launch({ headless: true })
const failures = []
const assert = (ok, message) => { if (!ok) throw new Error(message) }
const expected = {"red":["#ff383c","#ff4245","#e9152d","#ff6165"],"orange":["#ff8d28","#ff9230","#c55300","#ffa056"],"yellow":["#ffcc00","#ffd600","#a16a00","#fedf43"],"green":["#34c759","#30d158","#008932","#4ad968"],"mint":["#00c8b3","#00dac3","#008575","#54dfcb"],"teal":["#00c3d0","#00d2e0","#008198","#3bddec"],"cyan":["#00c0e8","#3cd3fe","#007eae","#6dd9ff"],"blue":["#0088ff","#0091ff","#1e6ef4","#5cb8ff"],"indigo":["#6155f5","#6d7cff","#564ade","#a7aaff"],"purple":["#cb30e0","#db34f2","#b02fc2","#ea8dff"],"pink":["#ff2d55","#ff375f","#e7124d","#ff8ac4"],"brown":["#ac7f5e","#b78a66","#956d51","#dba679"],"gray":["#8e8e93","#8e8e93","#6c6c70","#aeaeb2"],"gray2":["#aeaeb2","#636366","#8e8e93","#7c7c80"],"gray3":["#c7c7cc","#48484a","#aeaeb2","#545456"],"gray4":["#d1d1d6","#3a3a3c","#bcbcc0","#444446"],"gray5":["#e5e5ea","#2c2c2e","#d8d8dc","#363638"],"gray6":["#f2f2f7","#1c1c1e","#ebebf0","#242426"]}

try {
  for (const width of [390, 1440]) {
    for (const scheme of ['light', 'dark']) {
      const page = await browser.newPage({
        viewport: { width, height: 900 },
        colorScheme: scheme,
        reducedMotion: 'reduce'
      })
      const errors = []
      page.on('pageerror', error => errors.push(error.message))
      const capture = async name => {
        await page.screenshot({ path: dir + '/' + name + '.png', animations: 'disabled' })
      }
      const check = async mode => {
        const actual = await page.evaluate(keys => Object.fromEntries(
          keys.map(key => [key, getComputedStyle(document.documentElement)
            .getPropertyValue('--apple-system-' + key).trim().toLowerCase()])
        ), Object.keys(expected))
        for (const key of Object.keys(expected))
          assert(actual[key] === expected[key][mode], scheme + ' ' + key + ' ' + actual[key] + ' != ' + expected[key][mode])
      }

      const response = await page.goto(origin, { waitUntil: 'networkidle', timeout: 45000 })
      await page.waitForFunction(dark => document.documentElement.classList.contains('dark') === dark, scheme === 'dark')
      await check(scheme === 'dark' ? 1 : 0)

      const layout = await page.evaluate(() => {
        const style = element => {
          const css = getComputedStyle(element)
          return {
            background: css.backgroundColor,
            radius: css.borderRadius,
            shadow: css.boxShadow,
            borderBottomWidth: css.borderBottomWidth
          }
        }
        return {
          body: getComputedStyle(document.body).backgroundColor,
          ink: getComputedStyle(document.querySelector('.pj-home h1')).color,
          features: [...document.querySelectorAll('.pj-home-feature')].map(style),
          contentRows: [...document.querySelectorAll('.pj-home-content-row')].map(style),
          platformRows: [...document.querySelectorAll('.pj-home-platform-item')].map(style),
          platformCount: document.querySelectorAll('.pj-home-platform-item').length,
          carouselCount: document.querySelectorAll('.pj-carousel, .pj-carousel-card').length
        }
      })
      assert(response?.ok(), 'home HTTP ' + response?.status())
      assert(layout.features.length === 3, 'three product feature cards missing')
      const expectedCardBackground = scheme === 'dark' ? 'rgb(32, 33, 36)' : 'rgb(242, 243, 245)'
      assert(layout.features.every(item =>
        item.background === expectedCardBackground && item.radius === '16px' && item.shadow === 'none'
      ), 'feature cards do not use the intended neutral surface ' + JSON.stringify(layout.features))
      assert(layout.contentRows.length === 3 && layout.contentRows.every(item =>
        item.background === 'rgba(0, 0, 0, 0)' && item.radius === '0px' &&
        item.shadow === 'none' && item.borderBottomWidth === '1px'
      ), 'content list rows should stay flat with separators ' + JSON.stringify(layout.contentRows))
      assert(layout.platformRows.length === 5 && layout.platformRows.every(item =>
        item.background === 'rgba(0, 0, 0, 0)' && item.radius === '0px' &&
        item.shadow === 'none' && item.borderBottomWidth === '1px'
      ), 'platform rows should stay flat with separators ' + JSON.stringify(layout.platformRows))
      assert(layout.platformCount === 5 && layout.carouselCount === 0,
        'five-platform list should not become a carousel ' + JSON.stringify(layout))
      assert(layout.body === (scheme === 'dark' ? 'rgb(17, 18, 20)' : 'rgb(255, 255, 255)'),
        'page background ' + layout.body)

      const accents = await page.evaluate(() => ({
        primary: getComputedStyle(document.querySelector('.pj-home-button.primary')).backgroundColor,
        link: getComputedStyle(document.querySelector('.pj-home-inline-link')).color,
        blue: getComputedStyle(document.documentElement).getPropertyValue('--pj-blue').trim()
      }))
      assert(accents.primary === (scheme === 'dark' ? 'rgb(245, 245, 247)' : 'rgb(28, 28, 30)'),
        'primary action should remain monochrome ' + JSON.stringify(accents))
      assert(accents.link === (scheme === 'dark' ? 'rgb(92, 184, 255)' : 'rgb(0, 122, 255)'),
        'links should use the blue accent ' + JSON.stringify(accents))

      await capture(width + '-' + scheme + '-home')
      for (const [index, element] of (await page.locator('.pj-home-feature').all()).entries()) {
        await element.scrollIntoViewIfNeeded()
        await capture(width + '-' + scheme + '-feature-' + index)
      }
      await page.locator('.pj-home-platform').scrollIntoViewIfNeeded()
      await capture(width + '-' + scheme + '-platforms')

      await page.emulateMedia({ contrast: 'more' })
      await check(scheme === 'dark' ? 3 : 2)
      await page.emulateMedia({ contrast: 'no-preference' })
      await page.goto(new URL('download/', origin).href, { waitUntil: 'networkidle', timeout: 45000 })
      const icons = await page.locator('.download-card .platform-icon').evaluateAll(elements =>
        elements.map(element => getComputedStyle(element).color))
      assert(icons.length === 4 && new Set(icons).size === 1,
        'download platform icons should use one neutral color ' + JSON.stringify(icons))
      await capture(width + '-' + scheme + '-download')
      assert(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth <= 2),
        'horizontal overflow')
      assert(errors.length === 0, errors.join(' | '))
      await page.close()
    }
  }
} finally {
  await browser.close()
}

if (failures.length) {
  console.error('APPLE_COLOR_FAILURES ' + JSON.stringify(failures))
  process.exitCode = 1
} else {
  console.log('APPLE_COLOR_REGRESSION_PASSED')
}
