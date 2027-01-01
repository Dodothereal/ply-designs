// Confirm a rendering-only optimization against a preserved standalone file.
// Compare actual composited keyboard-region screenshots at 1x, 1.5x and 2x
// DPR after independently matched UI actions, decoding each to exact RGBA.
// Use FFMPEG if not on PATH. Optional RAW_CANVAS=1 diagnostic can force
// Chromium's CPU readback fallback, so screenshot evidence is authoritative.
const path=require('node:path')
const {pathToFileURL}=require('node:url')
const {chromium}=require('playwright')
const {createHash}=require('node:crypto')
const {spawnSync}=require('node:child_process')
const assert=require('node:assert/strict')
const {mode,hit,pause}=require('./qa.cjs')
const files=process.argv.slice(2).map(p=>path.resolve(p))
if(files.length!==2)throw Error('Provide baseline and candidate standalone HTML paths')
const options={headless:true}
if(process.env.CHROME_BIN)options.executablePath=process.env.CHROME_BIN
else options.channel=process.env.BROWSER_CHANNEL||'chrome'
async function snap(p) {
 if(!process.env.RAW_CANVAS){
  const area=await p.locator('.kd-field canvas').boundingBox()
  const viewport=p.viewportSize()
  const x=Math.max(0,area.x),y=Math.max(0,area.y)
  const clip={x,y,width:Math.min(viewport.width,area.x+area.width)-x,height:Math.min(viewport.height,area.y+area.height)-y}
  const png=await p.screenshot({clip,scale:'device'})
  const w=png.readUInt32BE(16),h=png.readUInt32BE(20)
  const decoded=spawnSync(process.env.FFMPEG||'ffmpeg',['-hide_banner','-loglevel','error','-f','image2pipe','-i','pipe:0','-frames:v','1','-f','rawvideo','-pix_fmt','rgba','pipe:1'],{input:png,maxBuffer:40*1024*1024})
  if(decoded.status!==0)throw Error('Screenshot decode: '+decoded.stderr?.toString())
  const bytes=decoded.stdout;assert.equal(bytes.length,w*h*4)
  return {w,h,bytes,hash:createHash('sha256').update(bytes).digest('hex')}
 }
 const result=await p.locator('.kd-field canvas').evaluate(el=>{
  const c=el.getContext('2d'),img=c.getImageData(0,0,el.width,el.height),bytes=img.data
  let binary=''
  for(let i=0;i<bytes.length;i+=32768)binary+=String.fromCharCode(...bytes.subarray(i,i+32768))
  return {w:img.width,h:img.height,encoded:btoa(binary)}
 })
 const {w,h,encoded}=result, bytes=Buffer.from(encoded,'base64')
 return {w,h,bytes,hash:createHash('sha256').update(bytes).digest('hex')}
}
let different=0
async function match(label,a,b){
 await Promise.all([a.mouse.move(1,1),b.mouse.move(1,1)])
 await Promise.all([pause(a,550),pause(b,550)])
 const states=await Promise.all([dialState(a),dialState(b)]);assert.deepEqual(...states,'Dial state differs')
 const pair=await Promise.all([snap(a),snap(b)]),[x,y]=pair
 assert.equal(x.w,y.w);assert.equal(x.h,y.h)
 if(x.hash!==y.hash){
  different++
  let count=0,max=0,rawSum=0,rawGt3=0,visible=0,visibleMax=0,visibleGt3=0,sum=0
  // The keyboard field has a dark matte background (#141414); report
  // both exact RGBA differences and the antialiasing difference as seen.
  const blend=(v,i,j)=>Math.round((v[i+j]*v[i+3]+20*(255-v[i+3]))/255)
  for(let i=0;i<x.bytes.length;i+=4){
   let changed=false,seen=false,rawLarge=false,visibleLarge=false
   for(let j=0;j<4;j++){const d=Math.abs(x.bytes[i+j]-y.bytes[i+j]);max=Math.max(max,d);changed||=!!d;rawSum+=d;rawLarge||=d>3}
   for(let j=0;j<3;j++){const d=Math.abs(blend(x.bytes,i,j)-blend(y.bytes,i,j));visibleMax=Math.max(visibleMax,d);seen||=!!d;sum+=d*d;visibleLarge||=d>3}
   if(changed)count++;if(seen)visible++;if(rawLarge)rawGt3++;if(visibleLarge)visibleGt3++
  }
  console.log(`${label}: changed RGBA ${count}/${x.w*x.h} (${(100*count/(x.w*x.h)).toFixed(4)}%), max ${max}, >3: ${rawGt3}, MAE ${(rawSum/(4*x.w*x.h)).toFixed(5)}/255; visible ${visible} (${(100*visible/(x.w*x.h)).toFixed(4)}%), max ${visibleMax}, >3: ${visibleGt3}, RMSE ${Math.sqrt(sum/(3*x.w*x.h)).toFixed(4)}`)
 }else console.log(`${label}: exact RGBA ${x.w}×${x.h} ${x.hash.slice(0,14)}`)
}
function dialState(p){return p.evaluate(()=>({
 aria:document.querySelector('[data-aula-dial]').getAttribute('aria-label'),
 status:document.querySelector('[data-aula-status]').textContent,
 lamp:document.querySelector('[data-act=numpad]').getAttribute('aria-pressed')
}))}
async function two(pages,fn){await Promise.all(pages.map(fn))}
;(async()=>{
 const b=await chromium.launch(options)
 try{
  for(const [w,h,dpr] of [[1440,900,1],[1600,1000,1.5],[390,844,2]]){
   const pages=[]
   try{
    for(const file of files){
     const c=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:dpr,hasTouch:w<400,locale:'en-US',timezoneId:'Europe/Berlin',offline:true,reducedMotion:'reduce'})
     const p=await c.newPage();pages.push(p);await p.clock.setFixedTime(new Date('2027-01-01T00:00:00Z'));await p.goto(pathToFileURL(file).href);await p.locator('[data-aula-dial]').waitFor();await p.evaluate(()=>document.fonts.ready)
    }
    const label=`${w}×${h}@${dpr}`
    await match(label+' map',...pages)
    await two(pages,p=>hit(p,'KeyE',w<400))
    await match(label+' selected key',...pages)
    await two(pages,p=>hit(p,'KeyE',w<400))
    await two(pages,p=>mode(p,'relief'))
    await match(label+' relief',...pages)
    await two(pages,p=>mode(p,'specimen'))
    await match(label+' studio',...pages)
    await two(pages,p=>p.locator('[data-aula-dial]').press('m'))
    await two(pages,p=>p.locator('[data-aula-dial]').press('Enter'))
    await two(pages,p=>p.mouse.move(1,1));await pause(pages[0],550)
    await match(label+' alternate RGB',...pages)
    await two(pages,p=>p.locator('[data-act=numpad]').click())
    await two(pages,p=>p.waitForFunction(()=>document.querySelector('[data-aula-status]').textContent.includes('0%')&&document.querySelector('[data-aula-status]').hidden))
    await match(label+' backlight off',...pages)
    await two(pages,p=>p.locator('[data-act=expand]').first().click())
    await two(pages,p=>p.mouse.move(1,1))
    await match(label+' expanded studio',...pages)
   }finally{await Promise.all(pages.map(p=>p.context().close()))}
  }
 }finally{await b.close()}
 console.log(`States with any exact RGBA mismatch: ${different}/21`)
 if(different)process.exitCode=2
})().catch(err=>{console.error(err.message);process.exit(1)})
