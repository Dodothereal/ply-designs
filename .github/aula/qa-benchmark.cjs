// Reproducible, read-only browser responsiveness comparison:
// node qa-benchmark.cjs path/to/v1.html path/to/v2.html
// Interleaved trials; a fixed clock, DPR, viewport and physical pointer script.
// Event -> *second* animation-frame latency estimates update/presentation,
// not monitor input-to-photon timing or guaranteed frame rate.
const path=require('node:path')
const {pathToFileURL}=require('node:url')
const {chromium}=require('playwright')
const {hit,mode,pause}=require('./qa.cjs')
const assert=require('node:assert/strict')
const paths=process.argv.slice(2).map(p=>path.resolve(p))
if(paths.length!==2)throw Error('Provide exactly two standalone HTML paths')
const options={headless:true,args:['--disable-background-timer-throttling','--disable-renderer-backgrounding']}
if(process.env.CHROME_BIN) options.executablePath=process.env.CHROME_BIN
else options.channel=process.env.BROWSER_CHANNEL||'chrome'
const keys=['Escape','F9','NumpadAdd','ControlLeft','KeyE','ShiftRight','Numpad0','ArrowRight','KeyA','NumpadEnter','Space','KeyF','PageDown','KeyX','NumLock','Digit4','KeyQ','Tab','Backspace','Numpad2']
const quantile=(arr,q)=>{const a=[...arr].sort((a,b)=>a-b);return a[Math.floor((a.length-1)*q)]}
const round=n=>+n.toFixed(2)
async function run(b,file) {
 const ctx=await b.newContext({viewport:{width:1440,height:900},deviceScaleFactor:1,timezoneId:'Europe/Berlin',locale:'en-US',offline:true,reducedMotion:'no-preference'})
 const p=await ctx.newPage();p.setDefaultTimeout(7500)
 const cdp=await ctx.newCDPSession(p)
 const clock=new Date('2027-01-01T00:00:00Z')
 await p.clock.setFixedTime(clock)
 await cdp.send('Performance.enable')
 const stats=async()=>Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(x=>[x.name,x.value]))
 try{
  await p.goto(pathToFileURL(file).href);await p.locator('[data-aula-dial]').waitFor();await p.evaluate(()=>document.fonts.ready);await pause(p,500)
  await p.evaluate(()=>{
   window.__qaLatency=[]
   window.addEventListener('pointerup',e=>{
    if(!e.target.closest('.kd-field'))return
    const t=e.timeStamp
    requestAnimationFrame(()=>requestAnimationFrame(()=>window.__qaLatency.push(performance.now()-t)))
   },true)
  })
  for(const k of keys.slice(0,4)){await hit(p,k);await pause(p,50)}
  const start=await stats(), latencies=[], animation=[]
  for(const name of ['map','relief']){
   // Sample transition frames, excluding the deliberately fixed setup pause.
   await p.evaluate(()=>{window.__qaFrameTimes=[];let last=performance.now(),end=last+600;function tick(now){window.__qaFrameTimes.push(now-last);last=now;if(now<end)requestAnimationFrame(tick)}requestAnimationFrame(tick)})
   await mode(p,name)
   animation.push(...await p.evaluate(()=>window.__qaFrameTimes.slice(1)))
   await p.evaluate(()=>{window.__qaLatency=[]})
   for(const k of keys){
    await hit(p,k)
    const actual=await p.locator('[data-cap][aria-pressed=true]').evaluateAll(els=>els.map(e=>e.dataset.cap))
    assert.deepEqual(actual,[k],`Benchmark hit mismatch for ${k}`)
    await p.waitForFunction(n=>window.__qaLatency.length>=n, keys.indexOf(k)+1,{polling:'raf'})
   }
   latencies.push(...await p.evaluate(()=>window.__qaLatency))
  }
  const end=await stats()
  return {latencies,animation,scriptMs:(end.ScriptDuration-start.ScriptDuration)*1000,taskMs:(end.TaskDuration-start.TaskDuration)*1000,layoutMs:(end.LayoutDuration-start.LayoutDuration)*1000}
 }finally{await ctx.close()}
}
;(async()=>{
 const b=await chromium.launch(options)
 const trials=[[],[]]
 try{
  for(const i of [0,1,1,0,0,1]){
   const r=await run(b,paths[i]);trials[i].push(r)
   console.log(JSON.stringify({version:i+1,trial:trials[i].length,clicks:r.latencies.length,secondFrameP50Ms:round(quantile(r.latencies,.5)),secondFrameP95Ms:round(quantile(r.latencies,.95)),scriptMs:round(r.scriptMs),taskMs:round(r.taskMs)}))
  }
  console.log(JSON.stringify({browser:b.version(),viewport:'1440x900 @1',trialsPerVersion:3,wallClock:'fixed 2027-01-01T00:00Z',results:trials.map((runs,i)=>{
   const latency=runs.flatMap(r=>r.latencies), frames=runs.flatMap(r=>r.animation)
   return {version:i+1,clicks:latency.length,secondFrameP50Ms:round(quantile(latency,.5)),secondFrameP95Ms:round(quantile(latency,.95)),frameIntervalP95Ms:round(quantile(frames,.95)),scriptMsMedian:round(quantile(runs.map(r=>r.scriptMs),.5)),taskMsMedian:round(quantile(runs.map(r=>r.taskMs),.5)),layoutMsMedian:round(quantile(runs.map(r=>r.layoutMs),.5))}
  })},null,2))
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)})
