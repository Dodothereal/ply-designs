// Exercise the real public file offline. The board is canvas-rendered; clicking
// the accessible target's screen centre tests the actual projected hit regions.
const assert = require('node:assert/strict')
const { pathToFileURL } = require('node:url')

const capSelector = (code) => `button[data-cap="${code}"]`
const pause = (page, ms = 750) => page.waitForTimeout(ms)
async function center(p, locator) {
  const box = await locator.boundingBox()
  assert.ok(box && box.width > 0 && box.height > 0, 'Missing projected target')
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 }
}
async function hit(p, code, tap = false) {
  const point = await center(p, p.locator(capSelector(code)))
  if (tap) await p.touchscreen.tap(point.x, point.y)
  else await p.mouse.click(point.x, point.y)
}
async function selected(p, code, expected) {
  await p.waitForFunction(([c,e]) => document.querySelector(`button[data-cap="${c}"]`)?.getAttribute('aria-pressed') === String(e), [code,expected])
}
async function mode(p, name) {
  await p.locator(`button[data-act=view][data-value=${name}]`).click()
  await p.locator(`button[data-act=view][data-value=${name}][aria-pressed=true]`).waitFor()
  await pause(p)
}
const sizes = [[1440,900,false], [768,1024,true], [390,844,true]]
async function aulaTest(browser, file) {
  for (const [width, height, touch] of sizes) {
    const ctx = await browser.newContext({ viewport: {width,height}, hasTouch:touch, reducedMotion:touch?'reduce':'no-preference', locale:'en-US', permissions:[], offline:true })
    const p = await ctx.newPage()
    const lost=[], external=[]
    p.on('pageerror', e => lost.push(e.message))
    p.on('request', r => { if (/^https?:/.test(r.url())) external.push(r.url()) })
    try {
      await p.goto(pathToFileURL(file).href)
      await p.evaluate(() => document.fonts.ready)
      const board=p.locator('.kd-field'), buttons=board.locator('button[data-cap]'), dial=p.locator('[data-aula-dial]')
      await board.waitFor(); await dial.waitFor({state:'attached'}); await pause(p)
      const keys=await buttons.evaluateAll(els => els.map(el=>({code:el.dataset.cap, label:el.getAttribute('aria-label'), width:el.offsetWidth, height:el.offsetHeight})))
      assert.equal(keys.length,99, 'F99 Pro has 99 physical keycaps; the rotary dial is separate')
      assert.equal(new Set(keys.map(k=>k.code)).size,99)
      assert.equal(await dial.count(),1)
      assert.ok(keys.every(k=>k.width>0 && k.height>0 && k.label),'Every physical key needs a placed, named target')
      const found=Object.fromEntries(keys.map(k=>[k.code,k]))
      for(const c of ['KeyF','Space','Fn','ArrowUp','NumLock','NumpadAdd','NumpadEnter','Numpad0','Delete','ScrollLock','LaunchApp2']) assert.ok(found[c], `Missing ${c}`)
      assert.ok(found.Space.width > 4*found.KeyF.width,'Normal-size spacebar')
      assert.ok(found.Numpad0.width > 1.65*found.KeyF.width, 'Double-width numpad zero')
      assert.ok(found.NumpadEnter.height > 1.65*found.KeyF.height && found.NumpadAdd.height > 1.65*found.KeyF.height,'Tall numpad caps')
      assert.equal(await p.locator('#t3-usage').count(),0)
      assert.equal((await p.locator('#bar .context-btn').textContent()).trim(),'Sample data')
      // Exercise both halves of the device, including a double-height cap.
      for(const code of ['KeyF','NumpadEnter']) {
        await hit(p,code,touch); await selected(p,code,true)
        await hit(p,code,touch); await selected(p,code,false)
      }
      await mode(p,'relief')
      await hit(p,'KeyA',touch); await selected(p,'KeyA',true)
      await hit(p,'KeyA',touch); await selected(p,'KeyA',false)
      if(!touch) {
        await board.focus(); await board.press('Home'); await board.press('Enter'); await selected(p,'Escape',true)
        await board.press('Enter'); await selected(p,'Escape',false)
        const initial=await dial.getAttribute('aria-label'); assert.ok(initial,'Rotary control must have a name')
        const status = p.locator('[data-aula-status]')
        await dial.focus(); await dial.press('ArrowUp'); assert.match(await status.textContent(), /64%/)
        await dial.press('ArrowDown'); assert.match(await status.textContent(), /60%/)
        await dial.press('Enter'); assert.match(await status.textContent(), /muted/i)
        await dial.press('Enter'); assert.match(await status.textContent(), /60%/)
        await dial.press('m'); assert.match(await status.textContent(), /backlight/i)
        await dial.press('ArrowUp'); assert.match(await status.textContent(), /79%/)
        await dial.press('ArrowDown'); await dial.press('m')
        // Exercise the real pointer path too: a wheel detent is four volume
        // points, a horizontal 10px drag is two detents, and hold is not click.
        const knob=await center(p,dial)
        await p.mouse.move(knob.x,knob.y); await p.mouse.wheel(0,-50)
        await p.waitForFunction(()=>document.querySelector('[data-aula-status]').textContent.includes('64%'))
        await p.mouse.down(); await p.mouse.move(knob.x+10,knob.y,{steps:5}); await p.mouse.up()
        assert.ok(Number((await status.textContent()).match(/(\d+)%/)?.[1])>64,'Dragging the rotary control should increase the simulated volume')
        // Drag around the actual projected rim, crossing a quarter turn.
        const box=await dial.boundingBox(), rx=box.width*.34, ry=box.height*.34
        const beforeTurn=Number((await status.textContent()).match(/(\d+)%/)?.[1])
        await p.mouse.move(knob.x+rx,knob.y); await p.mouse.down()
        for(let i=1;i<=8;i++){const a=i*Math.PI/16;await p.mouse.move(knob.x+Math.cos(a)*rx,knob.y+Math.sin(a)*ry)}
        await p.mouse.up();assert.ok(Number((await status.textContent()).match(/(\d+)%/)?.[1])>beforeTurn,'Rotating the rim should change volume')
        await p.mouse.move(knob.x,knob.y); await p.mouse.down(); await pause(p,800); await p.mouse.up()
        assert.match(await status.textContent(), /backlight/i)
        await p.mouse.click(knob.x,knob.y); assert.match(await status.textContent(), /Ice.*74%/)
        await p.mouse.click(knob.x,knob.y); assert.match(await status.textContent(), /Sunset.*74%/)
        await p.locator('[data-act=numpad]').click();assert.match(await status.textContent(), /0%/)
        await p.locator('[data-act=numpad]').click();assert.match(await status.textContent(), /74%/)
      }
      await mode(p,'chords'); await mode(p,'map')
      if(width===390) {
        const expand=p.locator('[data-act=expand]').first(), frame=p.locator('.kd-instrument')
        await expand.click(); await pause(p)
        const scroll=await frame.evaluate(e=>({width:e.clientWidth, extent:e.scrollWidth, documentFits:document.documentElement.scrollWidth<=innerWidth+1}))
        assert.ok(scroll.extent>scroll.width+100 && scroll.documentFits,'Only the instrument, not the page, should scroll sideways')
        await hit(p,'ControlLeft',true); await selected(p,'ControlLeft',true)
        await hit(p,'ControlLeft',true); await selected(p,'ControlLeft',false)
        const view=await frame.boundingBox(), cy=Math.round(view.y+view.height*.60)
        const swipe=await p.context().newCDPSession(p)
        const finger=(x)=>[{x,y:cy,radiusX:4,radiusY:4,force:.7}]
        const start=Math.round(view.x+view.width*.85), end=Math.round(view.x+view.width*.12)
        await swipe.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:finger(start)})
        for(let i=1;i<=12;i++) {
          await swipe.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:finger(Math.round(start+(end-start)*i/12))})
          await pause(p,18)
        }
        await swipe.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]}); await swipe.detach()
        await p.waitForFunction(()=>document.querySelector('.kd-instrument').scrollLeft>80)
        await pause(p,350)
        await hit(p,'NumpadEnter',true); await selected(p,'NumpadEnter',true)
        await hit(p,'NumpadEnter',true); await selected(p,'NumpadEnter',false)
        const knob=await center(p,dial)
        await p.touchscreen.tap(knob.x,knob.y)
        assert.match(await p.locator('[data-aula-status]').textContent(), /muted/i)
        assert.equal(await p.evaluate(()=>scrollX),0,'Gesture must stay inside the instrument')
        await expand.click(); await pause(p); assert.equal(await p.locator('.kd-page.kd-full').count(),0)
      }
      assert.equal(await p.evaluate(()=>scrollX),0)
      const rect=await board.boundingBox()
      assert.ok(rect.width>width*.45 && rect.x>=-1 && rect.x+rect.width<=width+1,`Board spills outside ${width}px view`)
      assert.deepEqual(lost,[], 'Browser exception'); assert.deepEqual(external,[],'Template requested network while offline')
      console.log(`AULA: ${width}×${height}, ${keys.length} keys + dial, ${touch?'touch/reduced motion':'pointer/keyboard'}`)
    } finally { await ctx.close() }
  }
}
module.exports={aulaTest, hit, mode, pause, center}
