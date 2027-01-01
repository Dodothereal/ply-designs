// Preservation check for the original Mac board using a local untouched
// upstream standalone HTML as reference. Only canvas pixels are compared;
// an intentionally updated hardware selector lives outside this region.
const assert=require('node:assert/strict')
const {chromium}=require('playwright')
const {createHash}=require('node:crypto')
const {pathToFileURL}=require('node:url')
const path=require('node:path')
const {chooseDevice,ensureMac,ensureAula,board,pause}=require('./qa.cjs')
const args=process.argv.slice(2).map(p=>path.resolve(p))
if(args.length!==2)throw Error('Provide baseline and integrated HTML files')
const options={headless:true};if(process.env.CHROME_BIN)options.executablePath=process.env.CHROME_BIN;else options.channel=process.env.BROWSER_CHANNEL||'chrome'
async function snap(p){
 await pause(p,500)
 const c=await board(p).locator('canvas').evaluate(el=>({width:el.width,height:el.height,png:el.toDataURL('image/png')}))
 return {width:c.width,height:c.height,sha:createHash('sha256').update(c.png).digest('hex')}
}
;(async()=>{
 const b=await chromium.launch(options)
 try{
  for(const [w,h,dpr,locale] of [[1440,900,1,'en-US'],[1440,900,1,'de-DE'],[1600,1000,1.5,'en-US'],[390,844,2,'de-DE']]){
   const pages=[]
   try{
    for(const file of args){
     const c=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:dpr,locale,hasTouch:w<400,offline:true,reducedMotion:'reduce'})
     const p=await c.newPage();pages.push(p);await p.clock.setFixedTime(new Date('2027-01-01T00:00:00Z'));await p.goto(pathToFileURL(file).href);await board(p).waitFor();await p.evaluate(()=>document.fonts.ready)
    }
    const [old,p]=pages,initial=await snap(old),integrated=await snap(p)
    assert.deepEqual(integrated,initial,`Original Mac rendering changed at ${w}×${h} ${locale}`)
    await chooseDevice(p,'AULA F99 Pro');await ensureAula(p);await chooseDevice(p,'Mac')
    await ensureMac(p,{count:locale==='de-DE'?79:78,iso:locale==='de-DE',pad:false})
    const after=await snap(p);assert.deepEqual(after,initial,`Returning to Mac changed original board at ${w}×${h} ${locale}`)
    console.log(`Mac exact original + after F99 return: ${w}×${h}@${dpr} ${locale}, ${initial.width}×${initial.height} canvas SHA ${initial.sha.slice(0,14)}`)
   }finally{await Promise.all(pages.map(p=>p.context().close()))}
  }
 }finally{await b.close()}
})().catch(err=>{console.error(err);process.exit(1)})
