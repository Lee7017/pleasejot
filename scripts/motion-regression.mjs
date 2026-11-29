import { chromium } from 'playwright'
import { mkdirSync } from 'node:fs'
const origin=process.env.PREVIEW_URL||'http://127.0.0.1:4173/pleasejot/'
const output='pleasejot-visual-review/motion'
mkdirSync(output,{recursive:true})
const browser=await chromium.launch({headless:true})
const failures=[]
const assert=(ok,msg)=>{if(!ok)throw Error(msg)}
try{
 for(const width of [320,390,768,1440]) for(const colorScheme of ['light','dark']){
  const page=await browser.newPage({viewport:{width,height:844},colorScheme,reducedMotion:'no-preference'})
  const errors=[];page.on('pageerror',e=>errors.push(e.message))
  try{
   assert((await page.goto(origin,{waitUntil:'networkidle',timeout:45000}))?.ok(),'HTTP error')
   const title=page.locator('.pj-home h1')
   assert((await title.textContent()).replace(/\s/g,'').includes('让每份记录，成为自己的资产'),'title missing')
   const chars=page.locator('.pj-title-char')
   assert(await chars.count()>=12,'title is not split into animated characters')
   assert(await chars.first().evaluate(el=>getComputedStyle(el).animationName==='pj-reference-char'),'title motion missing')
   await page.waitForFunction(()=>[...document.querySelectorAll('.pj-title-char')].every(x=>getComputedStyle(x).opacity==='1'))
   await page.screenshot({path:output+'/'+width+'-'+colorScheme+'-home.png',fullPage:true,animations:'disabled'})
   await page.emulateMedia({reducedMotion:'reduce'})
   await page.waitForFunction(()=>document.querySelector('.pj-home-feature-rail').classList.contains('is-reduced'))
   assert(await chars.first().evaluate(el=>getComputedStyle(el).animationName==='none'&&getComputedStyle(el).opacity==='1'),'reduced motion not applied to title')
   assert(await page.locator('.pj-home-feature').first().evaluate(el=>parseFloat(getComputedStyle(el).transitionDuration)<=.001),'reduced motion not applied to cards')
   const rail=page.locator('.pj-home-feature-rail')
   const before=await rail.getAttribute('data-active')
   await page.locator('button[aria-label="下一项"]').click()
   assert((await rail.getAttribute('data-active'))!==before,'next did not advance')
   await page.locator('button[aria-label="上一项"]').click()
   assert((await rail.getAttribute('data-active'))===before,'previous did not restore active card')
   assert(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth<=2),'overflow')
   assert(!errors.length,errors.join(' | '))
  }catch(e){failures.push(width+'/'+colorScheme+': '+e.message)}finally{await page.close()}
 }
}finally{await browser.close()}
if(failures.length){console.error('MOTION_REGRESSION_FAILURES '+JSON.stringify(failures));process.exitCode=1}
else console.log('MOTION_REGRESSION_PASSED')
