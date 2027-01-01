// End-to-end regressions for the physical canvas and inherited analytics.
// Use fresh, disposable browser contexts: no personal data/profile is read.
const assert=require('node:assert/strict')
const fs=require('node:fs/promises')
const {pathToFileURL}=require('node:url')
const {hit,mode,pause}=require('./qa.cjs')
async function exactSelection(p,code) {
  const keys=await p.locator('[data-cap][aria-pressed=true]').evaluateAll(els=>els.map(e=>e.dataset.cap))
  assert.deepEqual(keys,[code],`Physical hit mismatch: ${code}, selected ${keys.join(', ')}`)
}
async function allHits(p,views) {
  const codes=await p.locator('[data-cap]').evaluateAll(els=>els.map(e=>e.dataset.cap))
  assert.equal(codes.length,99)
  for(const view of views) {
    await mode(p,view)
    const errors=[]
    for(const c of codes) {
      // Do not invoke JS handlers directly; coordinates must hit the painted face.
      await hit(p,c)
      try { await exactSelection(p,c) } catch(e) {errors.push(e.message.split('\n')[0])}
    }
    assert.deepEqual(errors,[], `Wrong hit regions in ${view}`)
    console.log(`AULA: ${view}, all ${codes.length} physical cap centers individually exercised`)
    await p.locator('[data-act=dismiss-item]').click()
  }
}
async function dialNavigation(p,studio=true) {
  if(studio) {
    // Rapid input may interrupt the camera transition. The final mode, hit
    // targets and data state must agree once the canvas has settled.
    for(const id of ['relief','specimen','map','specimen','relief','specimen'])
      await p.locator(`[data-act=view][data-value=${id}]`).click()
    await p.waitForTimeout(620)
    assert.equal(await p.locator('[data-act=view][data-value=specimen]').getAttribute('aria-pressed'),'true')
    await hit(p,'NumpadAdd');await exactSelection(p,'NumpadAdd');await hit(p,'NumpadAdd')
    await p.locator('body').click({position:{x:1,y:1}})
    await p.keyboard.press('1');await p.waitForTimeout(450)
    assert.equal(await p.locator('[data-act=view][data-value=map]').getAttribute('aria-pressed'),'true')
    await p.keyboard.press('4');await p.waitForTimeout(450)
    assert.equal(await p.locator('[data-act=view][data-value=specimen]').getAttribute('aria-pressed'),'true')
  }
  await mode(p,'relief')
  const board=p.locator('.kd-field')
  await board.focus(); await board.press('Home'); await board.press('Enter'); await exactSelection(p,'Escape')
  // Clear a selection via the same toggle, then advance across a function group.
  await board.press('Enter');await board.press('ArrowRight');await board.press('Enter');await exactSelection(p,'F1')
  await board.press('Enter');await board.press('End');await board.press('Enter');await exactSelection(p,'NumpadDecimal')
  await board.press('Enter')
  await hit(p,'KeyE'); await exactSelection(p,'KeyE')
  const replay=p.locator('[data-act=replay-hold]')
  await replay.waitFor({state:'visible'})
  assert.ok(+await replay.getAttribute('data-ms')>0)
  await replay.click()
  // Verify movement of the actual mechanism, not merely button presence.
  const trajectory=await replay.evaluate(async el=>{
    const stem=el.querySelector('.kd-stem')
    const samples=[]
    for (let i=0;i<36;i++) {
      await new Promise(requestAnimationFrame)
      samples.push(getComputedStyle(stem).transform)
    }
    return samples
  })
  assert.ok(new Set(trajectory).size>2,'Hold witness did not travel')
  assert.equal(trajectory.at(-1),'none','Hold witness did not return to rest')
}
function statsStorage(p) {
  return p.evaluate(()=>Object.fromEntries(Object.keys(localStorage).filter(k=>k.includes('keyboard.hours.v1')||k.includes('keyboard.sessions.v1')).sort().map(k=>[k,localStorage.getItem(k)])))
}
async function choose(p,text,opener) {
  if(opener) await opener.click()
  await p.getByRole('menuitem').filter({hasText:text}).first().click()
}
async function download(p,text) {
  await p.locator('[data-act=export]').first().click()
  const pending=p.waitForEvent('download')
  await choose(p,text)
  const item=await pending, err=await item.failure()
  assert.equal(err,null,'Actual browser download failed')
  return {name:item.suggestedFilename(),data:await fs.readFile(await item.path())}
}
async function dataFlow(p) {
  const start=p.locator('[data-act=start]').first(), board=p.locator('.kd-field'), source=p.locator('#bar .context-btn')
  // Non-AULA storage is a sentinel; it must never be written or cleared.
  const foreign='ply.4.keyboard.hours.v1'
  await p.evaluate(k=>localStorage.setItem(k,'foreign sentinel'),foreign)
  assert.deepEqual(Object.keys(await statsStorage(p)),[foreign])
  await hit(p,'KeyF');await hit(p,'KeyF')
  assert.deepEqual(Object.keys(await statsStorage(p)),[foreign],'Exploring the sample must not persist typing')
  const sampleCSV=await download(p,'Key counts')
  const lines=sampleCSV.data.toString('utf8').replace(/^\uFEFF/,'').trim().split(/\r?\n/)
  assert.match(lines[0],/^"code","key","presses","measured_releases"/)
  assert.ok(lines.length>=99,'Sample CSV lacks F99 Pro capacity')
  assert.ok(lines.some(x=>x.startsWith('"Numpad0",')))
  const png=await download(p,'Keyboard image')
  assert.equal(png.data.subarray(0,8).toString('hex'),'89504e470d0a1a0a')
  assert.ok(png.data.readUInt32BE(16)>=700 && png.data.readUInt32BE(20)>=200)
  const backup=await download(p,'Back up stats')
  assert.equal(JSON.parse(backup.data).format,'ply.keyboard.1')
  await start.click();await board.waitFor();await pause(p,250)
  // Browser trusted keydown/up, not KeyboardEvent injection. Test releases and
  // a held Caps key in an explicit active session.
  await p.keyboard.press('a',{delay:50})
  await p.keyboard.press('a',{delay:80})
  await p.keyboard.press('Numpad1',{delay:60})
  await p.keyboard.press('Control+c',{delay:50})
  await p.keyboard.press('ControlRight',{delay:30})
  await p.keyboard.press('Insert',{delay:30})
  await p.locator('[data-act=pause]').click();await pause(p,150)
  const paused=await statsStorage(p)
  assert.equal(paused[foreign],'foreign sentinel')
  const own=Object.keys(paused).find(k=>k.startsWith('ply.aula.')&&k.endsWith('keyboard.hours.v1'))
  assert.ok(own,'No isolated AULA persistence after session pause')
  const saved=JSON.parse(paused[own]), keys=saved.rows.flatMap(row=>row[1])
  assert.equal(keys.find(k=>k[0]==='KeyA')[1],2)
  assert.equal(keys.find(k=>k[0]==='Numpad1')[1],1)
  assert.ok(keys.find(k=>k[0]==='KeyA')[2]>0)
  assert.ok(!keys.some(k=>['ControlRight','Insert'].includes(k[0])),'F99-only live data must ignore switches absent from the hardware')
  await p.keyboard.press('b',{delay:30})
  assert.deepEqual(await statsStorage(p),paused,'Typing while paused was persisted')
  await p.locator('[data-act=finish]').click()
  const summary=p.getByRole('dialog')
  await summary.waitFor({state:'visible'})
  await summary.getByRole('button',{name:'Explore stats'}).click()
  const afterSession=await statsStorage(p)
  const runs=Object.keys(afterSession).find(k=>k.startsWith('ply.aula.')&&k.endsWith('keyboard.sessions.v1'))
  assert.equal(JSON.parse(afterSession[runs]).length,1)
  await source.click();await choose(p,'My stats')
  const myBackup=await download(p,'Back up stats')
  const my=JSON.parse(myBackup.data)
  assert.equal(my.sessions.length,1);assert.deepEqual(my.rows,saved.rows)
  // Reject unsupported phantom switches, without corrupting personal stats.
  const input=p.locator('input[type=file][aria-label="Open keyboard data"]')
  await input.setInputFiles({name:'invalid-f99.csv',mimeType:'text/csv',buffer:Buffer.from('code,presses\nF20,11\n')})
  const invalid=p.getByRole('dialog',{name:'Could not open file'})
  await invalid.waitFor({state:'visible'})
  assert.match(await invalid.textContent(),/F99|invalid|key code/i)
  await p.keyboard.press('Escape')
  await invalid.waitFor({state:'hidden'})
  assert.deepEqual(await statsStorage(p),afterSession)
  // Real file picker control path with an in-memory CSV fixture.
  await input.setInputFiles({name:'isolated-test.csv',mimeType:'text/csv',buffer:Buffer.from('code,presses\nNumpad5,11\nKeyA,23\n')})
  await p.getByRole('dialog',{name:'Open keyboard data'}).getByRole('button',{name:'Open',exact:true}).click()
  assert.match(await source.textContent(),/Imported/i)
  const imported=await download(p,'Back up stats')
  assert.equal(JSON.parse(imported.data).rows.flatMap(r=>r[1]).find(k=>k[0]==='KeyA')[1],23)
  assert.deepEqual(await statsStorage(p),afterSession,'Import must not mutate persisted personal data')
  await p.reload();await board.waitFor();await pause(p,450)
  assert.deepEqual(await statsStorage(p),afterSession)
  const dial=p.locator('[data-aula-dial]')
  assert.match(await dial.getAttribute('aria-label'),/volume[^0-9]*60%/i)
  await source.click();await choose(p,'My stats')
  const reloadBackup=await download(p,'Back up stats');assert.deepEqual(JSON.parse(reloadBackup.data),my)
  await source.click();await choose(p,'Clear my stats')
  await p.getByRole('dialog').getByRole('button',{name:'Clear stats',exact:true}).click()
  assert.deepEqual(await statsStorage(p),{[foreign]:'foreign sentinel'},'Clear must not touch the other edition')
  console.log('AULA: actual CSV/PNG/JSON downloads; trusted session, pause, history, import, reload and namespace isolation verified')
}
async function aulaDeepTest(browser,file,{studio=true,deep=true}={}) {
  const errors=[], external=[]
  const make=async (reducedMotion)=>{
    const ctx=await browser.newContext({viewport:{width:1440,height:900},timezoneId:'Europe/Berlin',locale:'en-US',offline:true,permissions:[],acceptDownloads:true,reducedMotion})
    const p=await ctx.newPage();p.setDefaultTimeout(7500)
    p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{/^https?:/.test(r.url())&&external.push(r.url())})
    await p.goto(pathToFileURL(file).href); await p.locator('[data-aula-dial]').waitFor(); await p.evaluate(()=>document.fonts.ready);await pause(p)
    return p
  }
  let p=await make('reduce')
  try{await allHits(p,studio?['map','relief','specimen']:['map','relief']);if(deep)await dataFlow(p)}finally{await p.context().close()}
  p=await make('no-preference')
  try{await dialNavigation(p,studio)}finally{await p.context().close()}
  assert.deepEqual(errors,[]);assert.deepEqual(external,[])
}
module.exports={aulaDeepTest,allHits,dialNavigation,dataFlow}
