import { chromium } from 'playwright'
import { mkdirSync } from 'node:fs'
const origin=process.env.PREVIEW_URL||'http://127.0.0.1:4173/pleasejot/'
const output='pleasejot-visual-review/complex-motion'
mkdirSync(output,{recursive:true})
const browser=await chromium.launch({headless:true})
const failures=[]
const assert=(ok,msg)=>{if(!ok)throw Error(msg)}
try{
 for(const width of [320,390,768,1024,1280,1440]) for(const colorScheme of ['light','dark']){
  const page=await browser.newPage({viewport:{width,height:900},colorScheme,reducedMotion:'reduce'})
  const errors=[];page.on('pageerror',e=>errors.push(e.message))
  try{
   assert((await page.goto(origin,{waitUntil:'networkidle',timeout:45000}))?.ok(),'HTTP error')
   const rail=page.locator('.pj-home-feature-rail')
   const active=()=>rail.getAttribute('data-active')
   const cards=page.locator('.pj-home-feature')
   assert(await cards.count()===3,'three feature cards required')
   assert(await page.locator('.pj-home-platform-item').count()===5,'five platforms required')
   const before=Number(await active())
   for(let i=1;i<=3;i++){
    await page.locator('button[aria-label="下一项"]').click()
    assert(Number(await active())===(before+i)%3,'next carousel wrap incorrect')
    const slots=await cards.evaluateAll(els=>els.map(el=>Number(el.dataset.slot)).sort())
    assert(JSON.stringify(slots)==='[0,1,2]','invalid card slots')
   }
   await page.locator('button[aria-label="上一项"]').click()
   assert(Number(await active())===(before+2)%3,'previous carousel wrap incorrect')
   assert(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth<=2),'overflow')
   await page.screenshot({path:output+'/'+width+'-'+colorScheme+'-home.png',fullPage:true,animations:'disabled'})
   assert(!errors.length,errors.join(' | '))
  }catch(e){failures.push(width+'/'+colorScheme+': '+e.message)}finally{await page.close()}
 }
 // Verify the full duration and automatic cycling independently of reduced-motion tests.
 const page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'no-preference'})
 try{
  await page.goto(origin,{waitUntil:'networkidle'})
  const rail=page.locator('.pj-home-feature-rail')
  await page.waitForFunction(()=>document.querySelector('.pj-home-feature-rail').dataset.active==='1',null,{timeout:9000})
  assert(await rail.getAttribute('data-moving')==='false','auto cycle did not settle')
  await page.locator('button[aria-label="下一项"]').focus()
  await page.waitForTimeout(3300)
  assert(await rail.getAttribute('data-active')==='1'&&await rail.getAttribute('data-moving')==='false','carousel auto-play did not pause on focus')
  await page.locator('button[aria-label="上一项"]').click()
  await page.waitForFunction(()=>document.querySelector('.pj-home-feature-rail').dataset.active==='0',null,{timeout:4000})
  assert(await rail.getAttribute('data-moving')==='false','manual animated move did not settle')
 }catch(e){failures.push('animated desktop: '+e.message)}finally{await page.close()}
}finally{await browser.close()}
if(failures.length){console.error('COMPLEX_MOTION_FAILURES '+JSON.stringify(failures));process.exitCode=1}
else console.log('COMPLEX_MOTION_REGRESSION_PASSED')
