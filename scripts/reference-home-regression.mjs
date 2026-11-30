// Validate the actual reference-derived homepage, including the independent
// document boundary, original motion, native SVG animation, and glass states.
import { chromium } from 'playwright'
import { mkdirSync } from 'node:fs'
import path from 'node:path'
const origin = process.env.PREVIEW_URL || 'http://127.0.0.1:4173/pleasejot/'
const output = 'pleasejot-visual-review/reference-home'
mkdirSync(output,{recursive:true})
const browser = await chromium.launch({headless:true})
const failures = []
const assert = (ok,msg) => { if(!ok) throw new Error(msg) }
const variants = [
  {width:1440,height:900,scheme:'light'},
  {width:1440,height:900,scheme:'dark'},
  {width:390,height:844,scheme:'light'},
  {width:390,height:844,scheme:'dark'},
  {width:320,height:720,scheme:'light'},
  {width:1024,height:768,scheme:'light'}
]
async function navState(page) {
  return page.locator('.nav-header').evaluate(e=>{
    const cs=getComputedStyle(e)
    return {className:e.className,background:cs.backgroundColor,border:cs.borderBottomColor,blur:cs.backdropFilter,height:e.getBoundingClientRect().height}
  })
}
async function screenshot(page,name) {
  await page.screenshot({path:path.join(output,name+'.png'),animations:'allow'})
}
try {
  for(const v of variants) {
    const page=await browser.newPage({viewport:{width:v.width,height:v.height},colorScheme:v.scheme,reducedMotion:'no-preference',deviceScaleFactor:1})
    const errors=[],badAssets=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.on('response',r=>{if(r.url().includes('/home-assets/')&&r.status()>=400)badAssets.push(r.url()+' '+r.status())})
    try {
      const response=await page.goto(origin,{waitUntil:'load',timeout:45000})
      assert(response?.ok(),'home HTTP '+response?.status())
      assert(await page.locator('html[data-pj-reference-home="true"]').count()===1,'independent reference document missing')
      assert(await page.locator('.VPNavBar').count()===0,'VitePress navbar must not overlay reference homepage')
      await page.waitForFunction(d=>document.documentElement.classList.contains('dark')===d,v.scheme==='dark')
      await page.waitForFunction(()=>document.querySelectorAll('.gs-char').length>=30)
      await page.waitForTimeout(2200)
      const initial=await navState(page)
      assert(initial.blur==='blur(18px) saturate(1.5)'&&Math.abs(initial.height-61)<=1,'original glass geometry missing '+JSON.stringify(initial))
      assert(initial.background===(v.scheme==='dark'?'rgba(24, 24, 24, 0.72)':'rgba(255, 255, 255, 0.72)')&&initial.border==='rgba(0, 0, 0, 0)','initial glass state mismatch '+JSON.stringify(initial))
      const state=await page.evaluate(()=>{
        const rect=e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height}}
        return {title:document.querySelector('h1').getAttribute('aria-label'),cards:[...document.querySelectorAll('[data-carousel-card="original"]')].map(rect),svg:document.querySelectorAll('svg animate').length,eye:document.querySelector('.animate-eye-left-white')?.getBoundingClientRect().width,overflow:Math.max(0,document.documentElement.scrollWidth-innerWidth),links:[...document.querySelectorAll('.nav-primary a')].map(e=>e.getAttribute('href'))}
      })
      const cardW=Math.min(634,v.width-32)
      assert(state.title==='让每份记录，成为自己的资产。','wrong product title')
      assert(state.cards.length===3&&Math.abs(state.cards[0].w-cardW)<2&&Math.abs(state.cards[0].h-cardW*300/634)<2,'reference card geometry changed '+JSON.stringify(state.cards))
      assert(state.svg===6&&state.eye>0,'original SVG flowing border or eye missing')
      assert(state.overflow<=2&&state.links.length===7,'responsive layout/navigation issue '+JSON.stringify(state))
      await screenshot(page,v.width+'-'+v.scheme+'-hero')
      if(v.width<1280) {
        await page.locator('#pj-menu-toggle').click()
        assert(await page.locator('#pj-mobile-nav').isVisible(),'mobile menu failed to open')
        assert(await page.locator('#pj-mobile-nav a').count()===7,'mobile menu incomplete')
        await page.keyboard.press('Escape')
        assert(!(await page.locator('#pj-mobile-nav').isVisible()),'mobile menu failed to close')
      }
      await page.evaluate(()=>scrollTo(0,550))
      await page.waitForTimeout(400)
      const scrolled=await navState(page)
      assert(scrolled.className.includes('nav-header-scrolled')&&scrolled.blur===initial.blur,'scrolled glass state missing')
      assert(scrolled.background===(v.scheme==='dark'?'rgba(24, 24, 24, 0.94)':'rgba(255, 255, 255, 0.94)')&&scrolled.border===(v.scheme==='dark'?'rgba(255, 255, 255, 0.07)':'rgba(0, 0, 0, 0.07)'),'scrolled glass mismatch '+JSON.stringify(scrolled))
      if(v.width===1440) {
        await screenshot(page,v.width+'-'+v.scheme+'-glass')
        const cards=page.locator('[data-carousel-card="original"]')
        const cardXs=()=>cards.evaluateAll(es=>es.map(e=>Math.round(e.getBoundingClientRect().x)))
        const before=await cardXs()
        await page.locator('button[aria-label="下一张卡片"]').click()
        await page.waitForFunction(()=>document.querySelector('section[data-carousel-state]').getAttribute('data-carousel-moving')==='false',null,{timeout:5000})
        assert(JSON.stringify(before)!==JSON.stringify(await cardXs()),'manual carousel did not move')
        await page.locator('button[aria-label="上一张卡片"]').click()
        await page.waitForFunction(()=>document.querySelector('section[data-carousel-state]').getAttribute('data-carousel-moving')==='false',null,{timeout:5000})
        const stack=page.locator('.pj-stack-desktop')
        const stackCards=stack.locator('div.absolute.left-0.right-0.rounded-\\[12px\\]')
        const positions=()=>stackCards.evaluateAll(es=>es.map(e=>e.style.transform))
        const start=await positions()
        const y=await stack.evaluate(e=>e.getBoundingClientRect().top+scrollY-200+500)
        await page.evaluate(y=>scrollTo(0,y),y)
        await page.waitForTimeout(800)
        assert(start.length===4&&JSON.stringify(start)!==JSON.stringify(await positions()),'original scroll stacking algorithm did not run')
        await screenshot(page,v.width+'-'+v.scheme+'-stack')
      }
      assert(!errors.length&&!badAssets.length,'runtime or asset errors '+errors.concat(badAssets).join(' | '))
      console.log(JSON.stringify({test:'reference-home',variant:v,initial,scrolled,...state}))
    }catch(e){failures.push(v.width+'/'+v.scheme+': '+e.message)}finally{await page.close()}
  }
  // The autoplay delay and expanded-card transition are validated independently
  // from manually driven cards. Do not hover the carousel in this test.
  const page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'no-preference'})
  try {
    await page.goto(origin,{waitUntil:'load'})
    await page.waitForFunction(()=>document.querySelector('section[data-carousel-state]').getAttribute('data-carousel-moving')==='true',null,{timeout:12000})
    await page.waitForFunction(()=>document.querySelector('section[data-carousel-state]').getAttribute('data-carousel-moving')==='false',null,{timeout:5000})
    await screenshot(page,'automatic-carousel')
  }catch(e){failures.push('automatic carousel: '+e.message)}finally{await page.close()}

  const reduced=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'})
  try{
    await reduced.goto(origin,{waitUntil:'load'})
    assert(await reduced.locator('.gs-char').count()===0,'reduced-motion title still animates')
    assert(await reduced.locator('.pj-stack-mobile').isVisible()&&!(await reduced.locator('.pj-stack-desktop').isVisible()),'reduced-motion stack is not statically readable')
    const before=await reduced.locator('p[aria-live="polite"]').textContent()
    await reduced.locator('button[aria-label="下一张卡片"]').click()
    await reduced.waitForFunction(before=>document.querySelector('section[data-carousel-state] p[aria-live]').textContent!==before,before,{timeout:1000})
    assert(await reduced.locator('[data-carousel-card="original"]').first().evaluate(e=>parseFloat(getComputedStyle(e).transitionDuration)===0),'reduced-motion cards still animate')
  }catch(e){failures.push('reduced motion: '+e.message)}finally{await reduced.close()}

  const navigation=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'})
  try {
    await navigation.goto(new URL('guide/',origin).href,{waitUntil:'networkidle'})
    await navigation.locator('.VPNavBarTitle a').first().click()
    await navigation.locator('html[data-pj-reference-home="true"]').waitFor({timeout:12000,state:'attached'})
    assert(await navigation.locator('.VPNavBar').count()===0,'client navigation returned the Vue fallback instead of the reference document')
  }catch(e){failures.push('return home: '+e.message)}finally{await navigation.close()}
}finally{await browser.close()}
if(failures.length){console.error('REFERENCE_HOME_FAILURES '+JSON.stringify(failures));process.exitCode=1}
else console.log('REFERENCE_HOME_REGRESSION_PASSED')
