// Recreate the PR images and silent demo from the real, offline edition.
// Install the repo's .github dependencies, then run with CHROME_BIN and FFMPEG
// if those executables are not on PATH. Only tracked template media are output;
// the temporary video frames stay in ignored test-results.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const { pathToFileURL } = require('node:url')
const { spawnSync } = require('node:child_process')
const { performance } = require('node:perf_hooks')
const { chromium } = require('playwright')
const { hit, mode, pause } = require('./qa.cjs')
const root = path.resolve(__dirname,'../..')
const target = path.join(root,'ply-aula'), imageDir=path.join(target,'images')
const index = process.env.AULA_HTML || path.join(target,'index.html')
fs.mkdirSync(path.join(root,'test-results'),{recursive:true})
const stage = fs.mkdtempSync(path.join(root,'test-results','aula-frames-'))
fs.mkdirSync(imageDir,{recursive:true})
const options={headless:true, args:['--disable-background-timer-throttling','--disable-renderer-backgrounding']}
if(process.env.CHROME_BIN) options.executablePath=process.env.CHROME_BIN
else options.channel=process.env.BROWSER_CHANNEL||'chrome'
function convert(args) {
  const r=spawnSync(process.env.FFMPEG||'ffmpeg',['-hide_banner','-loglevel','error','-y',...args],{encoding:'utf8'})
  if(r.status !== 0) throw new Error('ffmpeg: '+(r.stderr||r.error))
}
async function open(b, width=1440,height=900,dpr=1,touch=false,file=index) {
 const ctx=await b.newContext({viewport:{width,height},deviceScaleFactor:dpr,hasTouch:touch,locale:'en-US',offline:true,permissions:[]})
 const p=await ctx.newPage(); p.setDefaultTimeout(7500)
 await p.clock.setFixedTime(new Date('2027-01-01T00:00:00Z'))
 await p.goto(pathToFileURL(file).href); await p.locator('.kd-field canvas').waitFor(); await p.evaluate(()=>document.fonts.ready); await pause(p,900)
 return p
}
async function clean(p) { await p.mouse.move(1,1); await pause(p,400) }
async function webp(p, file, clip) {
 // Screenshots only, no CSS or DOM styling injected for promotion.
 const png=path.join(stage,path.basename(file)+'.png'); await p.screenshot({path:png,clip,scale:'device'})
 convert(['-i',png,'-c:v','libwebp','-quality','94','-compression_level','5',file])
}
async function evidence(b) {
 const p=await open(b); await clean(p); await webp(p,path.join(target,'preview.webp')); await p.context().close()
 const d=await open(b,1600,1000,1.5); await clean(d); await webp(d,path.join(imageDir,'workspace.webp'))
 await mode(d,'relief'); await hit(d,'KeyE'); await clean(d); await webp(d,path.join(imageDir,'relief.webp'))
 await hit(d,'KeyE'); await mode(d,'map'); await d.locator('[data-act=expand]').first().click(); await pause(d,850); await clean(d)
 const board=await d.locator('.kd-field').boundingBox(); assert.ok(board.width>900,'Expected expanded instrument')
 const margins=15; const clip={x:Math.max(0,board.x-margins),y:Math.max(0,board.y-margins),width:Math.min(1600-Math.max(0,board.x-margins),board.width+2*margins),height:Math.min(1000-Math.max(0,board.y-margins),board.height+2*margins)}
 await webp(d,path.join(imageDir,'instrument.webp'),clip)
 // A real high-density close view of the hardware at its natural proportions.
 const left=await d.locator('[data-cap=Backspace]').boundingBox(), knob=await d.locator('[data-aula-dial]').boundingBox(), bottom=await d.locator('[data-cap=Numpad0]').boundingBox();
 const caseMargin=board.width*.036+14
 const x=Math.max(0,left.x-18),y=Math.max(0,knob.y-caseMargin),right=Math.min(1600,board.x+board.width+8),down=Math.min(1000,bottom.y+bottom.height+caseMargin)
 await webp(d,path.join(imageDir,'detail.webp'),{x,y,width:right-x,height:down-y})
 // Physical Studio projection, independent of the usage-driven Relief.
 if(await d.locator('[data-act=view][data-value=specimen]').count()){
  await mode(d,'specimen'); await clean(d)
  const p=await d.locator('.kd-field').boundingBox()
  await webp(d,path.join(imageDir,'studio-instrument.webp'),{x:Math.max(0,p.x-8),y:Math.max(0,p.y-8),width:Math.min(1600-Math.max(0,p.x-8),p.width+16),height:Math.min(1000-Math.max(0,p.y-8),p.height+16)})
  await d.locator('[data-act=expand]').first().click();await pause(d);await clean(d);await webp(d,path.join(imageDir,'studio.webp'))
 }
 await d.context().close()
 if(process.env.AULA_BASELINE){
  // Identical file workflow, clock, viewport, projection and crop dimensions.
  // Left is V1; right is V2. No composited or regenerated keyboard imagery.
  for(const [name,file] of [['v1',path.resolve(process.env.AULA_BASELINE)],['v2',index]]){
   const bpage=await open(b,1600,1000,1,false,file)
   await bpage.locator('[data-act=expand]').first().click();await pause(bpage);await clean(bpage)
   const area=await bpage.locator('.kd-field').boundingBox()
   await bpage.screenshot({path:path.join(stage,name+'.png'),clip:area,scale:'css'})
   await bpage.context().close()
  }
  convert(['-i',path.join(stage,'v1.png'),'-i',path.join(stage,'v2.png'),'-filter_complex','[0:v]scale=1360:680:force_original_aspect_ratio=decrease,pad=1360:680:(ow-iw)/2:(oh-ih)/2:color=0x141414[a];[1:v]scale=1360:680:force_original_aspect_ratio=decrease,pad=1360:680:(ow-iw)/2:(oh-ih)/2:color=0x141414[b];[a][b]hstack=inputs=2','-c:v','libwebp','-quality','94',path.join(imageDir,'comparison.webp')])
 }
 const phone=await open(b,390,844,2,true); await clean(phone); await webp(phone,path.join(imageDir,'mobile.webp')); await phone.context().close()
}
async function movie(b) {
 const p=await open(b), client=await p.context().newCDPSession(p), frames=[]; let i=0
 const write=(buffer)=>{const file=`frame-${String(i++).padStart(5,'0')}.jpg`; fs.writeFileSync(path.join(stage,file),buffer);frames.push({file,t:performance.now()})}
 write(await p.screenshot({type:'jpeg',quality:94}));
 client.on('Page.screencastFrame',async f=>{ await client.send('Page.screencastFrameAck',{sessionId:f.sessionId}).catch(()=>{}); write(Buffer.from(f.data,'base64')) })
 await client.send('Page.startScreencast',{format:'jpeg',quality:94,maxWidth:1440,maxHeight:900,everyNthFrame:1})
 await pause(p,1150); await mode(p,'relief'); await pause(p,450); await hit(p,'KeyE'); await pause(p,1100)
 const replay=p.locator('[data-act=replay-hold]'); if(await replay.isVisible()) {await replay.click();await pause(p,750)}
 await hit(p,'KeyE'); await mode(p,'map'); await p.locator('[data-act=expand]').first().click();await pause(p,800)
 const dial=p.locator('[data-aula-dial]'); await dial.focus(); await dial.press('ArrowDown'); await pause(p,450);await dial.press('ArrowUp');await pause(p,800)
 if(await p.locator('[data-act=view][data-value=specimen]').count()){
  await mode(p,'specimen');await pause(p,700);await dial.press('m');await dial.press('Enter');await pause(p,850)
 }
 await p.locator('[data-act=expand]').first().click();await pause(p,500);await mode(p,'chords');await pause(p,750);await mode(p,'map');await clean(p);await pause(p,700)
 await client.send('Page.stopScreencast');const end=performance.now();await client.detach();await p.context().close()
 assert.ok(frames.length>4,'No actual animation frames recorded')
 let list=frames.map((f,n)=>`file '${f.file}'\nduration ${Math.max(.001,((frames[n+1]?.t||end)-f.t)/1000).toFixed(4)}\n`).join('')+`file '${frames.at(-1).file}'\n`
 fs.writeFileSync(path.join(stage,'frames.txt'),list)
 convert(['-f','concat','-safe','1','-i',path.join(stage,'frames.txt'),'-an','-vf','fps=60,format=yuv420p','-c:v','libx264','-preset','medium','-crf','16','-movflags','+faststart',path.join(target,'demo.mp4')]);console.log(`Demo: ${frames.length} actual frame captures at 1440x900; ${((end-frames[0].t)/1000).toFixed(2)} seconds, silent H.264/60`)
}
;(async()=>{const browser=await chromium.launch(options);try{const mode=process.argv[2];if(mode!=='movie')await evidence(browser);if(mode!=='images')await movie(browser)}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1})
