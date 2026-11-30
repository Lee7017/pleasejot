import { chromium } from 'playwright'
import { mkdirSync } from 'node:fs'
import path from 'node:path'

const origin = process.env.PREVIEW_URL || 'http://127.0.0.1:4173/pleasejot/'
const output = 'pleasejot-visual-review'
mkdirSync(output, { recursive: true })
const browser = await chromium.launch({ headless: true })
const failures = []
const findings = []

async function capture(page, filename, fullPage = true) {
  await page.screenshot({ path: path.join(output, filename), fullPage, animations: 'disabled' })
}

// Export compact desktop/mobile reference frames into log for remote visual review.
// The full-resolution PNG screenshots are retained separately as downloadable artifacts.
async function printReference(page, label) {
  const data = await page.screenshot({ type: 'jpeg', quality: 52, fullPage: false, animations: 'disabled' })
  const base64 = data.toString('base64')
  console.log('VISUAL_START:' + label)
  for (let i = 0; i < base64.length; i += 1600) console.log('VISUAL_PART:' + base64.slice(i, i + 1600))
  console.log('VISUAL_END:' + label)
}

for (const c of [
  { label: 'home-desktop', url: '', width: 1440, height: 900, mobile: false },
  { label: 'downloads-desktop', url: 'download/', width: 1440, height: 900, mobile: false },
  { label: 'home-mobile', url: '', width: 390, height: 844, mobile: true },
  { label: 'downloads-mobile', url: 'download/', width: 390, height: 844, mobile: true }
]) {
  const context = await browser.newContext({
    viewport: { width: c.width, height: c.height },
    deviceScaleFactor: 1,
    isMobile: c.mobile,
    hasTouch: c.mobile,
    reducedMotion: 'no-preference'
  })
  const page = await context.newPage()
  const pageErrors = []
  page.on('pageerror', err => pageErrors.push(err.message))
  const response = await page.goto(new URL(c.url, origin).href, { waitUntil: 'networkidle', timeout: 45000 })
  await page.screenshot({ path: path.join(output, c.label + '.png'), fullPage: true, animations: 'disabled' })
  const check = await page.evaluate(() => ({
    title: document.title,
    heading: document.querySelector('h1')?.textContent?.trim(),
    overflow: Math.max(0, document.documentElement.scrollWidth - window.innerWidth),
    pageOpacity: getComputedStyle(document.querySelector('.VPContent') || document.body).opacity,
    hiddenReveal: document.querySelectorAll('.motion-reveal:not(.is-revealed)').length,
    navCount: document.querySelectorAll('.VPNavBarMenuLink, .nav-primary .nav-link').length
  }))
  if (!response?.ok()) failures.push(c.label + ': HTTP ' + response?.status())
  if (!check.heading) failures.push(c.label + ': missing h1')
  if (check.overflow > 2) failures.push(c.label + ': horizontal overflow ' + check.overflow + 'px')
  if (check.hiddenReveal) failures.push(c.label + ': content hidden by reveal animation')
  if (pageErrors.length) failures.push(c.label + ': JS exceptions ' + pageErrors.join(' | '))
  findings.push({ page: c.label, ...check, pageErrors })
  if (c.label === 'downloads-desktop' || c.label === 'downloads-mobile') {
    const iosCard = await page.evaluate(() => ({
      cardCount: document.querySelectorAll('.download-grid > .download-card').length,
      inlineSupport: !!document.querySelector('.download-grid > .ios-support-card'),
      supportCount: document.querySelectorAll('#ios-support').length,
      supportTitle: document.querySelector('.download-grid > .ios-support-card h2')?.textContent?.trim(),
      supportLink: document.querySelector('.download-grid > .ios-support-card a.ios-support-link')?.getAttribute('href'),
      linkInHeader: !!document.querySelector('.download-grid > .ios-support-card .ios-card-heading > a.ios-support-link'),
      supporterArea: !!document.querySelector('.download-grid > .ios-support-card .ios-carousel'),
      progressArea: !!document.querySelector('.download-grid > .ios-support-card .ios-progress-track'),
      refreshButtonCount: document.querySelectorAll('.download-grid > .ios-support-card .ios-refresh').length,
      removedCopyPresent: /已确认支持|手动刷新仅获取已发布的数据|自愿公开/.test(
        document.querySelector('.download-grid > .ios-support-card')?.textContent || ''),
      schedule: document.querySelector('.download-grid > .ios-support-card .ios-sync-line')?.textContent?.trim(),
      danmakuArea: !!document.querySelector('.download-grid > .ios-support-card .ios-danmaku-panel'),
      danmakuHeadingRemoved: !document.querySelector('.download-grid > .ios-support-card .ios-carousel h3'),
      linkIcon: !!document.querySelector('.download-grid > .ios-support-card .ios-support-link-arrow'),
      supportActionHeight: Math.round(document.querySelector('.download-grid > .ios-support-card .ios-support-link')?.getBoundingClientRect().height ?? 0),
      supportActionRadius: getComputedStyle(document.querySelector('.download-grid > .ios-support-card .ios-support-link')).borderRadius
    }))
    if (iosCard.cardCount !== 4 || !iosCard.inlineSupport || iosCard.supportCount !== 1)
      failures.push(c.label + ': four equal platform tiles including exactly one inline iOS support plan required')
    if (iosCard.supportTitle !== 'iOS 开发者支持计划' || !iosCard.supporterArea ||
        !iosCard.progressArea || !iosCard.danmakuArea || !iosCard.danmakuHeadingRemoved ||
        !iosCard.linkIcon || iosCard.supportActionHeight !== 32 || !iosCard.schedule?.includes('每隔数小时更新') ||
        !iosCard.linkInHeader || iosCard.refreshButtonCount !== 0 || iosCard.removedCopyPresent)
      failures.push(c.label + ': iOS support card is missing its required content')
    if (iosCard.supportLink !== 'https://afdian.com/item/d9aa8642e2b411f181af52540025c377')
      failures.push(c.label + ': iOS support link is incorrect')
    const platformLayout = await page.evaluate(() => {
      const cards = [...document.querySelectorAll('.download-grid > .download-card')]
      return cards.map(card => {
        const r = card.getBoundingClientRect()
        return { name:card.dataset.platform, width:r.width, height:r.height, x:r.x, y:r.y, artwork:!!card.querySelector('.dl-device'), funding:!!card.querySelector('.ios-progress-track'), download:card.querySelector('a.download-action')?.getAttribute('href') || null }
      })
    })
    if (platformLayout.length!==4 || platformLayout.some(card => !(card.name === 'iOS / iPadOS' ? card.funding && !card.artwork : card.artwork && !card.funding) || Math.abs(card.width-platformLayout[0].width)>2 || Math.abs(card.height-platformLayout[0].height)>2))
      failures.push(c.label + ': platform cards must have equal dimensions with inline funding replacing iOS device art')
    if (platformLayout.length===4 && (c.mobile ? platformLayout.some(card=>Math.abs(card.x-platformLayout[0].x)>1) : !(Math.abs(platformLayout[0].y-platformLayout[1].y)<1 && Math.abs(platformLayout[2].y-platformLayout[3].y)<1 && platformLayout[2].y>platformLayout[0].y)))
      failures.push(c.label + ': incorrect equal platform grid')
    if (platformLayout.filter(card=>card.download).length!==2 || platformLayout.some(card=>card.download && !card.download.startsWith('https://github.com/')))
      failures.push(c.label + ': invalid published download state')
    findings.push({test:'equal-platform-cards', layout:platformLayout})
    findings.push({ test: 'ios-support-in-grid-' + c.label, ...iosCard })
  }
  // 回归场景：OTA GitHub Raw 不可访问时，仍可经 OTA 仓库 Contents API 读取
  // 显示真实同步时间，而非误显示“尚未同步”。
  if (c.label === 'downloads-desktop' || c.label === 'downloads-mobile') {
    const fallbackContext = await browser.newContext({
      viewport: { width: c.width, height: c.height },
      isMobile: c.mobile, hasTouch: c.mobile
    })
    const fallbackPage = await fallbackContext.newPage()
    const sample = {
      status: 'live', target: 750, raised: 0, supporterCount: 0,
      syncedAt: '2026-11-19T08:32:36.729Z', supportUrl: null, supporters: []
    }
    await fallbackPage.route('**/raw.githubusercontent.com/Lee7017/pleasejot-ota/main/support/ios.json*',
      route => route.fulfill({ status: 503, body: 'Raw unavailable' }))
    await fallbackPage.route('**/api.github.com/repos/Lee7017/pleasejot-ota/contents/support/ios.json*',
      route => route.fulfill({
        status: 200, contentType: 'application/json',
        headers: { 'access-control-allow-origin': '*' },
        body: JSON.stringify({ encoding: 'base64', content: Buffer.from(JSON.stringify(sample)).toString('base64') })
      }))
    await fallbackPage.goto(new URL('download/', origin).href, { waitUntil: 'networkidle', timeout: 45000 })
    const fallbackText = await fallbackPage.locator('.ios-sync-line').innerText()
    const fallbackPercent = await fallbackPage.locator('.ios-funding-row strong').innerText()
    const fallbackError = await fallbackPage.locator('.ios-error').count()
    if (!fallbackText.includes('11/19 16:32') || !fallbackText.includes('每隔数小时更新') ||
        fallbackPercent !== '0.0%' || fallbackError !== 0)
      failures.push(c.label + ': GitHub API fallback failed: ' + JSON.stringify({
        fallbackText, fallbackPercent, fallbackError
      }))
    findings.push({ test: 'ios-api-fallback-' + c.label, fallbackText, fallbackPercent, fallbackError })
    await capture(fallbackPage, 'ios-api-fallback-' + (c.mobile ? 'mobile' : 'desktop') + '.png')
    await fallbackContext.close()

    if (!c.mobile) {
      const failedContext = await browser.newContext({ viewport: { width: 1280, height: 900 } })
      const failedPage = await failedContext.newPage()
      await failedPage.route('**/raw.githubusercontent.com/Lee7017/pleasejot-ota/main/support/ios.json*',
        route => route.fulfill({ status: 503, body: 'Raw unavailable' }))
      await failedPage.route('**/api.github.com/repos/Lee7017/pleasejot-ota/contents/support/ios.json*',
        route => route.fulfill({ status: 503, body: 'API unavailable' }))
      await failedPage.goto(new URL('download/', origin).href, { waitUntil: 'networkidle', timeout: 45000 })
      const failureText = await failedPage.locator('.ios-sync').innerText()
      if (!failureText.includes('读取失败') || failureText.includes('最近同步：尚未同步'))
        failures.push('ios-support: unreadable data must show a real error: ' + failureText)
      findings.push({ test: 'ios-both-sources-unavailable', failureText })
      await capture(failedPage, 'ios-support-data-unavailable.png')
      await failedContext.close()
    }
  }
  // 仅在 Playwright 内模拟已授权公示的测试数据；不写入公开 JSON。
  // 检查桌面三行、手机两行，且同一轨道的弹幕不会叠在一起。
  if (c.label === 'downloads-desktop' || c.label === 'downloads-mobile') {
    const mock = {
      status: 'live', target: 750, raised: 99, supporterCount: 9,
      syncedAt: '2026-11-18T00:00:00.000Z', supportUrl: null,
      supporters: Array.from({ length: 9 }, (_, i) => ({
        name: '界面测试支持者' + (i + 1), amount: (i + 1) * 2.5
      }))
    }
    const preview = await browser.newContext({
      viewport: { width: c.width, height: c.height },
      deviceScaleFactor: 1,
      isMobile: c.mobile,
      hasTouch: c.mobile,
      colorScheme: c.mobile ? 'light' : 'dark'
    })
    const demoPage = await preview.newPage()
    await demoPage.route('**/api.github.com/repos/Lee7017/pleasejot-ota/contents/support/ios.json*',
      route => route.fulfill({
        status: 200, contentType: 'application/json',
        body: JSON.stringify({ encoding: 'base64', content: Buffer.from(JSON.stringify(mock)).toString('base64') })
      }))
    await demoPage.goto(new URL('download/', origin).href, { waitUntil: 'networkidle', timeout: 45000 })
    const layoutSelector = c.mobile ? '.ios-danmaku-layout--mobile' : '.ios-danmaku-layout--desktop'
    const tracks = demoPage.locator(layoutSelector + ' .ios-danmaku-track')
    await tracks.first().waitFor({ timeout: 8000 })
    const geometry = await demoPage.evaluate((selector) => {
      const panel = document.querySelector('.ios-danmaku-panel')
      const tracks = [...document.querySelectorAll(selector + ' .ios-danmaku-track')]
      const items = [...document.querySelectorAll(selector + ' .ios-danmaku-batch:first-child .ios-danmaku-chip')]
      const groups = [...document.querySelectorAll(selector + ' .ios-danmaku-batch')]
      return {
        count: items.length,
        laneCount: tracks.length,
        panelHeight: Math.round(panel.getBoundingClientRect().height),
        animations: tracks.map(el => getComputedStyle(el).animationName),
        duplicateGroups: groups.length,
        titleRemoved: !document.querySelector('.ios-carousel h3'),
        supportLinkInHeader: !!document.querySelector('.ios-card-heading .ios-support-link'),
        supportActionHeight: Math.round(document.querySelector('.ios-support-link').getBoundingClientRect().height),
        horizontalOverflow: Math.max(0, document.documentElement.scrollWidth - innerWidth),
        minGap: Math.min(...tracks.map(track => {
          const visibleChips = [...track.querySelectorAll('.ios-danmaku-chip')].map(x => x.getBoundingClientRect())
          return Math.min(...visibleChips.slice(1).map((r, index) => r.left - visibleChips[index].right))
        }))
      }
    }, layoutSelector)
    const firstTrack = tracks.first()
    const startX = (await firstTrack.boundingBox())?.x
    await demoPage.waitForTimeout(350)
    const endX = (await firstTrack.boundingBox())?.x
    if (geometry.count !== 9 || geometry.laneCount !== (c.mobile ? 2 : 3) ||
      !geometry.titleRemoved || !geometry.supportLinkInHeader ||
      geometry.supportActionHeight !== 32 || geometry.horizontalOverflow > 2 ||
      geometry.minGap < 6 || geometry.animations.some(name => !name.includes('ios-danmaku-flow')) ||
      !(typeof startX === 'number' && typeof endX === 'number' && endX < startX))
      failures.push(c.label + ': supporter danmaku failed horizontal layout, spacing, or movement')
    await demoPage.locator('.ios-support-card').screenshot({
      path: path.join(output, 'ios-danmaku-' + (c.mobile ? 'mobile' : 'desktop') + '.png'),
      animations: 'allow'
    })
    findings.push({ test: 'horizontal-supporter-danmaku-' + c.label, ...geometry, startX, endX })
    await preview.close()
  }
  if (c.label === 'downloads-desktop') {
    const expectedRepository = process.env.GITHUB_REPOSITORY || 'Lee7017/pleasejot'
    if (await page.getByText('下载链路测试 · PNG 图片').count()) failures.push('removed test-download block is still visible')
    if (await page.getByRole('link', { name: /下载测试图片/ }).count()) failures.push('removed test-download link is still visible')
    const releasesLink = page.locator('.dl-bottom').getByRole('link', { name: /^历史版本/ })
    if (await releasesLink.getAttribute('href') !== `https://github.com/${expectedRepository}/releases`)
      failures.push('releases link does not match current repository')
    const card = page.locator('.download-card').first()
    const transformBefore = await card.evaluate(el => getComputedStyle(el).transform)
    await card.hover()
    await page.waitForTimeout(220)
    const transformAfter = await card.evaluate(el => getComputedStyle(el).transform)
    if (transformBefore !== transformAfter) failures.push('non-clickable download card moves on hover')
    findings.push({ component: 'download-card', transformBefore, transformAfter })
    await capture(page, 'downloads-hover-desktop.png')
  }
  // 删除搜索后，不应出现搜索按钮、搜索弹窗或有宽度的搜索占位。
  const searchState = await page.evaluate(() => {
    const slot = document.querySelector('.VPNavBarSearch')
    return {
      buttonCount: document.querySelectorAll('.VPNavBarSearch button, .DocSearch-Button').length,
      dialogCount: document.querySelectorAll('.VPLocalSearchBox').length,
      slotVisible: !!slot && getComputedStyle(slot).display !== 'none',
      slotWidth: slot ? slot.getBoundingClientRect().width : 0
    }
  })
  if (searchState.buttonCount || searchState.dialogCount || searchState.slotVisible || searchState.slotWidth > 0)
    failures.push(c.label + ': search UI was not fully removed')
  findings.push({ test: 'search-removed-' + c.label, ...searchState })
  if (c.label === 'home-desktop') {
    await page.keyboard.press('Control+k')
    await page.waitForTimeout(180)
    if (await page.locator('.VPLocalSearchBox').count()) failures.push('desktop: Ctrl+K still opens search')
  }
  if (c.label === 'home-desktop') {
    // “关于”必须是链接，不能是悬浮即展开的下拉按钮。
    const about = page.locator('.nav-primary').getByRole('link', { name: '关于', exact: true })
    if (await about.count() !== 1) failures.push('desktop: 关于 is not a single link')
    else {
      await about.hover()
      await page.waitForTimeout(250)
      const groupCount = await page.locator('.nav-primary button[aria-haspopup="menu"]').count()
      if (groupCount !== 0) failures.push('desktop: hovering about still opens a nav dropdown')
      await capture(page, 'about-nav-desktop-before-click.png', false)
      await about.click()
      await page.waitForURL(url => url.pathname.startsWith(new URL('about', origin).pathname), { timeout: 6000 })
      await page.waitForFunction(() => document.querySelector('h1')?.textContent?.includes('关于 PleaseJot'), null, { timeout: 8000 })
      const heading = await page.locator('h1').first().textContent()
      const acknowledgements = await page.getByRole('link', { name: '开源致谢' }).count()
      const licenses = await page.getByRole('link', { name: '第三方许可证' }).count()
      if (!heading?.includes('关于 PleaseJot')) failures.push('desktop: about page heading is wrong')
      if (!acknowledgements || !licenses) failures.push('desktop: about page is missing related links')
      await capture(page, 'about-page-desktop.png')
      findings.push({ test: 'about-desktop', heading, acknowledgements, licenses, dropdownCount: groupCount })
    }
  }
  if (c.label === 'home-mobile') {
    const toggle = page.locator('#pj-menu-toggle').first()
    await toggle.click()
    const link = page.locator('#pj-mobile-nav').getByRole('link', { name: '关于', exact: true })
    if (await link.count() !== 1) failures.push('mobile: 关于 is not a single link')
    else {
      await capture(page, 'about-nav-mobile-open.png', false)
      await link.click()
      await page.waitForURL(url => url.pathname.startsWith(new URL('about', origin).pathname), { timeout: 6000 })
      await page.waitForFunction(() => document.querySelector('h1')?.textContent?.includes('关于 PleaseJot'), null, { timeout: 8000 })
      const heading = await page.locator('h1').first().textContent()
      if (!heading?.includes('关于 PleaseJot')) failures.push('mobile: about did not navigate')
      await capture(page, 'about-page-mobile.png')
      findings.push({ test: 'about-mobile', heading })
    }
  }
  if (c.label === 'home-desktop' || c.label === 'home-mobile') await printReference(page, c.label)
  if (c.label === 'downloads-desktop') await printReference(page, c.label)
  await context.close()
}

// 内测邀请码：精简界面，不显示操作步骤/短信预览/复制号码，保留短信正文复制和发送链接。
for (const item of [
  { label: 'invite-desktop-light', width: 1440, height: 900, theme: 'light' },
  { label: 'invite-desktop-dark', width: 1440, height: 900, theme: 'dark' },
  { label: 'invite-mobile-320-light', width: 320, height: 720, theme: 'light' },
  { label: 'invite-mobile-360-light', width: 360, height: 780, theme: 'light' },
  { label: 'invite-mobile-light', width: 390, height: 844, theme: 'light' },
  { label: 'invite-mobile-dark', width: 390, height: 844, theme: 'dark' },
  { label: 'invite-mobile-430-light', width: 430, height: 932, theme: 'light' }
]) {
  const ctx = await browser.newContext({
    viewport: { width: item.width, height: item.height }, colorScheme: item.theme,
    isMobile: item.width < 500, hasTouch: item.width < 500,
    permissions: ['clipboard-read', 'clipboard-write']
  })
  const page = await ctx.newPage()
  const pageErrors = []
  page.on('pageerror', err => pageErrors.push(err.message))
  const response = await page.goto(new URL('invite/', origin).href, { waitUntil: 'networkidle' })
  if (!response?.ok()) failures.push(item.label + ': invite page HTTP ' + response?.status())
  const instructions = page.locator('.invite-panel')
  const content = await instructions.textContent()
  const desktopHint = page.locator('.invite-desktop-hint')
  if (item.width > 680) {
    if (!(await desktopHint.isVisible()) ||
        !(await desktopHint.textContent())?.includes('请在手机上打开本页面'))
      failures.push(item.label + ': desktop must show SMS-on-phone advice before actions')
  } else if (await desktopHint.isVisible()) {
    failures.push(item.label + ': desktop-only SMS hint appears on mobile')
  }
  if (await instructions.getByText('通过短信申请', { exact: true }).count() ||
      await instructions.getByText('短信由你本人确认发送').count())
    failures.push(item.label + ': removed explanatory heading remains')
  if (await page.locator('.invite-page .page-intro .eyebrow, .invite-panel-icon').count())
    failures.push(item.label + ': removed invitation label or heading icon remains')
  if (await page.getByText('填写手机号和昵称，通过手机短信向 PleaseJot 申请邀请码；可选填一段说明。').count())
    failures.push(item.label + ': removed top explanatory text remains')
  for (const word of ['昵称', '手机号', '13231226535', '可选说明']) {
    if (!content?.includes(word)) failures.push(item.label + ': missing instruction ' + word)
  }
  if (await instructions.locator('[data-mailto], a[href^="mailto:"], input[type="email"]').count())
    failures.push(item.label + ': obsolete email entry remains')
  if (await instructions.getByText('系统支持时会尝试带入短信内容').count() ||
      await instructions.getByText('官网不保存手机号、昵称或说明').count() ||
      await instructions.locator('.invite-privacy').count())
    failures.push(item.label + ': removed explanatory text remains')
  const smsButton = page.locator('.invite-sms-actions a')
  if ((await smsButton.getAttribute('href')) !== null)
    failures.push(item.label + ': SMS action should be disabled before required fields')
  if (await page.locator('.invite-steps, .invite-sms-preview').count())
    failures.push(item.label + ': removed instructions or SMS preview still exists')
  if (await page.getByText('短信内容预览', { exact: true }).count())
    failures.push(item.label + ': removed SMS preview heading still exists')
  if (await page.getByRole('button', { name: '复制号码' }).count())
    failures.push(item.label + ': removed phone copy button still exists')
  if (!(await instructions.getByText('13231226535').count()))
    failures.push(item.label + ': recipient number must remain visible')

  if (item.width < 500) await capture(page, item.label + '-empty.png', true)
  await page.getByLabel('手机号 必填').fill('13800123456')
  await page.getByLabel('昵称 必填').fill('测试用户')
  const expectedBasic = 'PleaseJot 内测邀请码申请\\n手机号：13800123456\\n昵称：测试用户'.replaceAll('\\n', '\n')
  const hrefBasic = await smsButton.getAttribute('href')
  if (!hrefBasic?.startsWith('sms:13231226535?body=') ||
    decodeURIComponent((hrefBasic.split('?body=')[1] || '')) !== expectedBasic)
    failures.push(item.label + ': generated SMS recipient/body mismatch')
  await page.getByLabel('可选说明').fill('希望优先体验局域网同步')
  const fullBody = expectedBasic + '\n说明：希望优先体验局域网同步'
  await page.getByRole('button', { name: '复制短信内容' }).click()
  if ((await page.evaluate(() => navigator.clipboard.readText())) !== fullBody)
    failures.push(item.label + ': SMS content copy mismatch')
  await page.getByLabel('手机号 必填').fill('13900001111')
  if (!(await page.getByRole('button', { name: '复制短信内容' }).count()))
    failures.push(item.label + ': copy state not reset on input')
  await page.getByRole('button', { name: '复制短信内容' }).click()
  const updatedBody = fullBody.replace('13800123456', '13900001111')
  if ((await page.evaluate(() => navigator.clipboard.readText())) !== updatedBody)
    failures.push(item.label + ': copied SMS message failed to refresh')
  const layout = await page.evaluate(() => ({overflow:Math.max(0,document.documentElement.scrollWidth-innerWidth),footer:document.querySelector('.VPFooter .copyright')?.textContent?.trim()}))
  if(layout.overflow>2) failures.push(item.label + ': horizontal overflow')
  if (layout.footer !== 'Copyright © 2026 PleaseJot. All rights reserved.') failures.push(item.label + ': footer missing')
  if (pageErrors.length) failures.push(item.label + ': JS exceptions ' + pageErrors.join(' | '))
  findings.push({ test: 'invite-sms', variant: item.label, bodyCopied: true, ...layout })
  await capture(page, item.label + '.png', true)
  if (item.label === 'invite-desktop-light' || item.label === 'invite-mobile-light' ||
      item.label === 'invite-mobile-320-light')
    await printReference(page, item.label)
  await ctx.close()
}
// Apple 官方 sms: 协议只保障打开短信并指定收件人：iPhone 应提示先复制内容。
{
  const ctx = await browser.newContext({
    viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true,
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1'
  })
  const page = await ctx.newPage()
  await page.goto(new URL('invite/', origin).href, { waitUntil: 'networkidle' })
  await page.getByLabel('手机号 必填').fill('13800123456')
  await page.getByLabel('昵称 必填').fill('测试用户')
  const smsHref = await page.locator('.invite-sms-actions a').getAttribute('href')
  if (smsHref !== 'sms:13231226535') failures.push('invite-iOS: SMS URL should only contain recipient')
  if (!(await page.locator('.invite-hint:not(.invite-desktop-hint)').textContent())?.includes('iPhone / iPad'))
    failures.push('invite-iOS: paste instructions missing')
  await ctx.close()
}
for (const entry of [{label:'home',url:''},{label:'download',url:'download/'}]) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } })
  const page = await ctx.newPage()
  await page.goto(new URL(entry.url,origin).href, { waitUntil: 'networkidle' })
  const links = page.getByRole('link', { name: /申请(?:内测)?邀请码/ })
  if (await links.count() === 0) failures.push(entry.label + ': no invite entry')
  else if (!(await links.first().getAttribute('href'))?.includes(new URL('invite/', origin).pathname))
    failures.push(entry.label + ': invite entry has wrong URL')
  await ctx.close()
}


await browser.close()
console.log('FUNCTIONAL_FINDINGS '+JSON.stringify(findings))
if(failures.length){console.error('FUNCTIONAL_FAILURES '+JSON.stringify(failures));process.exitCode=1}
else console.log('FUNCTIONAL_REGRESSION_PASSED')
