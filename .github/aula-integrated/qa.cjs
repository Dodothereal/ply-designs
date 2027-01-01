// Device integration regression: exercise real pointer/touch positions and
// native Ply menus in a fresh, fully offline context. Mac remains the default.
const assert = require('node:assert/strict')
const fs = require('node:fs/promises')
const { pathToFileURL } = require('node:url')
const pause = (p, ms = 650) => p.waitForTimeout(ms)
const board = (p) => p.locator('.keyboard .kd-field')
const dial = (p) => board(p).locator('[data-aula-dial]')
const layout = (p) => p.locator('.keyboard [data-act=layout]')
const model = (p, id) => p.locator(`.keyboard .kd-device [data-value="${id}"]`)
async function checkSwitch(p, id) {
  const choices = p.getByRole('group', { name: 'Keyboard model', exact: true }).getByRole('button')
  assert.equal(await choices.count(), 2, 'Model switch must remain visible')
  for (const name of ['standard', 'aula']) {
    const el = model(p, name)
    assert.ok(await el.isVisible())
    assert.equal(await el.getAttribute('aria-pressed'), String(name === id))
    assert.equal(await el.evaluate((b) => b.tabIndex), name === id ? 0 : -1)
    assert.equal(await el.evaluate((b) => b.classList.contains('selected')), name === id)
  }
  const [row, switcher, options] = await Promise.all(
    ['.kd-under', '.kd-device', '.kd-options'].map((s) => p.locator('.keyboard ' + s).boundingBox())
  )
  assert.ok(
    switcher.x >= row.x - 1 && options.x + options.width <= row.x + row.width + 1,
    'Switch and settings must fit their toolbar'
  )
  const center = p.locator('.keyboard .kd-under :is(.kd-legend,.kd-selection,[data-aula-status]):visible')
  assert.ok((await center.count()) <= 1, 'Only one readout belongs between the controls')
  if (await center.count()) {
    const b = await center.boundingBox()
    assert.ok(
      b.x > switcher.x + switcher.width && b.x + b.width < options.x,
      'Toolbar controls must not overlap'
    )
  }
}
async function switchTo(p, id, touch = false) {
  const target = model(p, id)
  if (touch) await target.tap()
  else await target.click()
  await p.locator(`.keyboard .kd-page[data-device="${id}"]`).waitFor()
  await checkSwitch(p, id)
}
const keys = async (p) =>
  await board(p)
    .locator('[data-cap]')
    .evaluateAll((els) => els.map((e) => e.dataset.cap).sort())
const mode = async (p, id) => {
  await p.locator(`.keyboard [data-act=view][data-value=${id}]`).click()
  await p.locator(`.keyboard [data-act=view][data-value=${id}][aria-pressed=true]`).waitFor()
  await pause(p)
}
const center = async (locator) => {
  let b = await locator.boundingBox()
  assert.ok(b && b.width > 0 && b.height > 0, 'Missing device target')
  return { x: b.x + b.width / 2, y: b.y + b.height / 2 }
}
const hit = async (p, id, touch = false) => {
  const a = await center(board(p).locator(`[data-cap="${id}"]`))
  if (touch) await p.touchscreen.tap(a.x, a.y)
  else await p.mouse.click(a.x, a.y)
}
const selected = async (p, id) => {
  const actual = await board(p)
    .locator('[data-cap][aria-pressed=true]')
    .evaluateAll((els) => els.map((e) => e.dataset.cap))
  assert.deepEqual(actual, [id], `Wrong projected hit: ${id}`)
}
const choose = async (p, label, button = layout(p)) => {
  await button.click()
  await p.getByRole('menuitem').filter({ hasText: label }).first().click()
  await pause(p, 500)
}
const chooseDevice = async (p, name) =>
  choose(p, new RegExp('^' + name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$'))
async function ensureMac(p, { count, iso, pad, view = 'map' } = {}) {
  await checkSwitch(p, 'standard')
  assert.equal(await dial(p).isVisible(), false, 'Mac must not retain an AULA encoder target')
  const cs = await keys(p)
  assert.ok(cs.length >= 78 && cs.length !== 0)
  assert.equal(cs.includes('LaunchApp2'), false)
  if (count != null) assert.equal(cs.length, count)
  if (iso != null) assert.equal(cs.includes('IntlBackslash'), iso)
  if (pad != null) assert.equal(cs.includes('NumpadAdd'), pad)
  if (view)
    assert.equal(
      await p.locator(`.keyboard [data-act=view][data-value=${view}]`).getAttribute('aria-pressed'),
      'true'
    )
  return cs
}
async function ensureAula(p) {
  await checkSwitch(p, 'aula')
  await dial(p).waitFor({ state: 'visible' })
  const cs = await keys(p)
  assert.equal(cs.length, 99)
  assert.equal(new Set(cs).size, 99)
  for (const code of [
    'Escape',
    'LaunchApp2',
    'Delete',
    'ScrollLock',
    'Fn',
    'ArrowUp',
    'NumpadAdd',
    'NumpadEnter',
    'Numpad0',
  ])
    assert.ok(cs.includes(code), `Missing F99 key ${code}`)
  assert.ok(
    !cs.includes('IntlBackslash') && !cs.includes('ControlRight'),
    'AULA has fixed photographed ANSI geometry'
  )
  assert.equal(
    await p.locator('.keyboard [data-act=view][data-value=map]').getAttribute('aria-pressed'),
    'true',
    'AULA must enter the TOP-DOWN Heatmap'
  )
  const row = await Promise.all(
    ['Escape', 'F4', 'F8', 'F12', 'LaunchApp2'].map((c) => center(board(p).locator(`[data-cap="${c}"]`)))
  )
  const y = row.map((r) => r.y)
  assert.ok(
    Math.max(...y) - Math.min(...y) < 2,
    'Top-down F-row must stay horizontal, not the rejected angled pose'
  )
  return cs
}
async function allHits(p, views = ['map', 'relief']) {
  const ids = await keys(p)
  assert.equal(ids.length, 99)
  for (const v of views) {
    await mode(p, v)
    for (const id of ids) {
      await hit(p, id)
      await selected(p, id)
    }
    await p.locator('.keyboard [data-act=dismiss-item]').click()
    console.log(`Ply Mac integrated AULA: all 99 physical ${v} centers verified`)
  }
}
async function dialTest(p, touch) {
  const d = dial(p),
    status = p.locator('.keyboard [data-aula-status]')
  if (touch) {
    const a = await center(d)
    await p.touchscreen.tap(a.x, a.y)
  } else await d.click()
  assert.match(await status.textContent(), /muted/i)
  await d.press('Enter')
  assert.match(await status.textContent(), /60%/)
  await d.press('ArrowUp')
  assert.match(await status.textContent(), /64%/)
  await d.press('ArrowDown')
  assert.match(await status.textContent(), /60%/)
  await d.press('m')
  await d.press('Enter')
  assert.match(await status.textContent(), /Ice.*45%/)
  await d.press('ArrowUp')
  assert.match(await status.textContent(), /50%/)
  await p.locator('.keyboard [data-act=numpad]').click()
  assert.match(await status.textContent(), /0%/)
  await p.locator('.keyboard [data-act=numpad]').click()
  assert.match(await status.textContent(), /50%/)
  await d.press('ArrowDown')
  assert.match(await status.textContent(), /45%/)
  await d.press('m')
  assert.match(await status.textContent(), /volume/i)
  await checkSwitch(p, 'aula')
  if (touch) return
  // Turn from the centre, then along a circular arc on the metal rim.
  const rect = await d.boundingBox(),
    { x, y } = await center(d)
  await p.mouse.move(x, y)
  await p.mouse.down()
  await p.mouse.move(x + rect.width * 0.254, y, { steps: 6 })
  await p.mouse.up()
  assert.match(await status.textContent(), /68%/, 'Drag must turn the dial without also muting')
  await p.mouse.move(x + rect.width * 0.38, y)
  await p.mouse.down()
  for (let i = 1; i <= 8; i++) {
    const a = (-0.45 * i) / 8
    await p.mouse.move(x + rect.width * 0.38 * Math.cos(a), y + rect.height * 0.38 * Math.sin(a))
  }
  await p.mouse.up()
  assert.match(await status.textContent(), /60%/, 'Rim drag should follow the signed angle')
  await p.mouse.wheel(0, -75)
  await p.waitForFunction(() => document.querySelector('[data-aula-status]').textContent.includes('64%'))
  await p.mouse.move(x, y)
  await p.mouse.down()
  await pause(p, 725)
  await p.mouse.up()
  assert.match(await status.textContent(), /Game mode.*45%/, 'A long press changes mode only')
  await d.click()
  assert.match(await status.textContent(), /Sunset/, 'Click cycles one light program')
  await checkSwitch(p, 'aula')
}
async function sourceData(p) {
  return p.evaluate(() =>
    Object.fromEntries(
      Object.keys(localStorage)
        .filter((k) => k.endsWith('keyboard.hours.v1') || k.endsWith('keyboard.sessions.v1'))
        .sort()
        .map((k) => [k, localStorage.getItem(k)])
    )
  )
}
async function download(p, type) {
  await p.locator('.keyboard [data-act=export]').first().click()
  const pending = p.waitForEvent('download')
  await p.getByRole('menuitem').filter({ hasText: type }).first().click()
  const d = await pending
  assert.equal(await d.failure(), null)
  return { name: d.suggestedFilename(), data: await fs.readFile(await d.path()) }
}
async function sharedData(p) {
  const source = p.locator('#bar .context-btn')
  const state0 = await sourceData(p)
  assert.deepEqual(state0, {})
  await chooseDevice(p, 'AULA F99 Pro')
  await ensureAula(p)
  await p.locator('.keyboard [data-act=start]').click()
  await pause(p, 250)
  for (const name of ['standard', 'aula'])
    assert.ok(await model(p, name).isDisabled(), 'Model switch locked during session')
  const switchDisabled = await layout(p).isDisabled()
  if (!switchDisabled) {
    await layout(p).click()
    assert.equal(
      await p
        .getByRole('menuitem')
        .filter({ hasText: /^Mac$/ })
        .isEnabled()
        .catch(() => false),
      false,
      'Switching devices during an active recording must be blocked'
    )
    await p.keyboard.press('Escape')
  }
  // Opening the menu may legitimately pause on focus loss. Resume the
  // same live session (the native Ply model) before trusted typing.
  const pauseButton = p.locator('.keyboard [data-act=pause]')
  if (/Resume/i.test(await pauseButton.getAttribute('aria-label'))) await pauseButton.click()
  await board(p).focus()
  await p.keyboard.press('a', { delay: 50 })
  await p.keyboard.press('a', { delay: 60 })
  await p.keyboard.press('Numpad1', { delay: 55 })
  // Calculator exists only on the F99. Use its actual virtual target while counting.
  await hit(p, 'LaunchApp2')
  await p.locator('.keyboard [data-act=pause]').click()
  await pause(p, 100)
  const stored = await sourceData(p),
    own = Object.keys(stored).find((k) => /ply\.4.*keyboard.hours.v1$/.test(k))
  assert.ok(own, 'Integrated edition must retain original shared keyboard.hours namespace')
  const payload = JSON.parse(stored[own])
  const entries = payload.rows.flatMap((r) => r[1])
  for (const [code, n] of [
    ['KeyA', 2],
    ['Numpad1', 1],
    ['LaunchApp2', 1],
  ])
    assert.equal(entries.find((k) => k[0] === code)?.[1], n, `Missing shared recorded ${code}`)
  await p.keyboard.press('b', { delay: 30 })
  assert.deepEqual(await sourceData(p), stored, 'Paused keys must not be recorded')
  await p.locator('.keyboard [data-act=finish]').click()
  await p.getByRole('dialog').getByRole('button', { name: 'Explore stats' }).click()
  assert.ok(await model(p, 'standard').isEnabled(), 'Model switch available after recording')
  const sessionSaved = await sourceData(p)
  assert.ok(Object.keys(sessionSaved).some((k) => k.endsWith('keyboard.sessions.v1')))
  await choose(p, 'My stats', source)
  const before = JSON.parse((await download(p, 'Back up stats')).data)
  await chooseDevice(p, 'Mac')
  await ensureMac(p, { view: 'map' })
  const mac = JSON.parse((await download(p, 'Back up stats')).data)
  assert.deepEqual(mac, before, 'Device switch may not drop AULA-only records from shared backups')
  const csv = (await download(p, 'Key counts')).data.toString()
  assert.match(csv, /KeyA/)
  assert.match(csv, /LaunchApp2/)
  const png = (await download(p, 'Keyboard image')).data
  assert.equal(png.subarray(0, 8).toString('hex'), '89504e470d0a1a0a')
  // Import AULA and Mac-only physical codes into the native independent source.
  await p
    .locator('input[type=file][aria-label="Open keyboard data"]')
    .setInputFiles({
      name: 'shared-fixture.csv',
      mimeType: 'text/csv',
      buffer: Buffer.from('code,presses\nLaunchApp2,11\nIntlBackslash,4\nKeyA,23\n'),
    })
  await p
    .getByRole('dialog', { name: 'Open keyboard data' })
    .getByRole('button', { name: 'Open', exact: true })
    .click()
  assert.match(await source.textContent(), /Imported/i)
  const imported = JSON.parse((await download(p, 'Back up stats')).data)
  assert.equal(imported.rows.flatMap((r) => r[1]).find((k) => k[0] === 'LaunchApp2')?.[1], 11)
  await switchTo(p, 'aula')
  await ensureAula(p)
  assert.deepEqual(
    JSON.parse((await download(p, 'Back up stats')).data),
    imported,
    'Imported data must remain the same across devices'
  )
  assert.deepEqual(
    await sourceData(p),
    sessionSaved,
    'Browsing and import must not modify shared personal data'
  )
  await p.reload()
  await board(p).waitFor()
  await pause(p)
  await ensureAula(p)
  await choose(p, 'My stats', source)
  assert.deepEqual(
    JSON.parse((await download(p, 'Back up stats')).data),
    before,
    'Shared personal data survives reload'
  )
  await chooseDevice(p, 'Mac')
  await ensureMac(p)
  await choose(p, 'Clear my stats', source)
  await p.getByRole('dialog').getByRole('button', { name: 'Clear stats', exact: true }).click()
  assert.deepEqual(await sourceData(p), {}, 'Native clear should remove the shared stats exactly once')
  console.log(
    'Ply Mac integrated devices: shared trusted recording, CSV/PNG/JSON, AULA-only key, import, persistence and clear passed'
  )
}
async function preferences(p) {
  const before = await ensureMac(p, { count: 78, iso: false, pad: false })
  const total = await p.locator('.keyboard .kd-total').textContent()
  await choose(p, /^DE QWERTZ$/)
  await mode(p, 'relief')
  await p.locator('.keyboard [data-act=numpad]').click()
  await pause(p, 750)
  await p.locator('.keyboard [data-act=numerals]').click()
  await pause(p)
  const mac = await ensureMac(p, { iso: true, pad: true, view: 'relief' })
  const numerals = await p.locator('.keyboard [data-act=numerals]').getAttribute('aria-pressed')
  await switchTo(p, 'aula')
  await ensureAula(p)
  assert.equal(await p.locator('.keyboard [data-act=numerals]').getAttribute('aria-pressed'), numerals)
  await switchTo(p, 'standard')
  assert.deepEqual(await ensureMac(p, { iso: true, pad: true, view: 'relief' }), mac)
  assert.equal(await p.locator('.keyboard [data-act=numerals]').getAttribute('aria-pressed'), numerals)
  assert.equal(await p.locator('.keyboard .kd-total').textContent(), total)
  // Original Windows/PC option remains functional; its optional keypad and
  // locale are restored when returning from fixed AULA ANSI geometry.
  await chooseDevice(p, 'Windows / Linux')
  const pc = await keys(p)
  assert.ok(pc.includes('PrintScreen') && pc.includes('IntlBackslash'))
  assert.equal(await dial(p).isVisible(), false)
  await chooseDevice(p, 'AULA F99 Pro')
  await ensureAula(p)
  await p.reload()
  await board(p).waitFor()
  await pause(p)
  await ensureAula(p)
  await switchTo(p, 'standard')
  assert.equal(await model(p, 'standard').innerText(), 'PC')
  assert.equal(
    await p.locator('.keyboard [data-act=view][data-value=relief]').getAttribute('aria-pressed'),
    'true',
    'Previous PC view lost on reload'
  )
  assert.deepEqual(await keys(p), pc, 'PC hardware layout preference was overwritten')
  await chooseDevice(p, 'Mac')
  await ensureMac(p, { iso: true, pad: true, view: null })
  // Mac ISO/ANSI and extension can still go back to original 78-key state.
  await choose(p, /^US QWERTY$/)
  await p.locator('.keyboard [data-act=numpad]').click()
  await pause(p, 750)
  await mode(p, 'map')
  assert.deepEqual(await ensureMac(p, { count: 78, iso: false, pad: false }), before)
  console.log(
    'Ply Mac integrated: standard vs fixed ANSI model, DE/US, optional pad and shared numerals survived repeated switching/reload'
  )
}
async function mobilePan(p) {
  const frame = p.locator('.keyboard .kd-instrument'),
    expand = p.locator('.keyboard [data-act=expand]').first()
  await expand.click()
  await pause(p, 650)
  const scroll = await frame.evaluate((e) => ({
    w: e.clientWidth,
    extent: e.scrollWidth,
    doc: document.documentElement.scrollWidth,
  }))
  assert.ok(scroll.doc <= 390 + 1, 'Expanded mobile instrument may not overflow entire page')
  if (scroll.extent > scroll.w + 100) {
    const rect = await frame.boundingBox(),
      cy = Math.round(rect.y + rect.height * 0.6),
      start = Math.round(rect.x + rect.width * 0.85),
      end = Math.round(rect.x + rect.width * 0.12)
    await hit(p, 'ControlLeft', true)
    await selected(p, 'ControlLeft')
    await hit(p, 'ControlLeft', true)
    if (p.context().browser().browserType().name() === 'chromium') {
      const cdp = await p.context().newCDPSession(p),
        finger = (x) => [{ x, y: cy, radiusX: 4, radiusY: 4, force: 0.7 }]
      try {
        // A 270px swipe cannot cover 370px of travel without inertia. Slow
        // runners may have none. Finish each gesture before measuring again.
        for (let swipe = 0; swipe < 2; swipe++) {
          const gesture = await frame.evaluateHandle((el) => {
            const state = { ended: false }
            el.addEventListener('scrollend', () => (state.ended = true), { once: true })
            return state
          })
          await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: finger(start) })
          for (let i = 1; i <= 12; i++) {
            await cdp.send('Input.dispatchTouchEvent', {
              type: 'touchMove',
              touchPoints: finger(Math.round(start + ((end - start) * i) / 12)),
            })
            await pause(p, 18)
          }
          await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
          await p.waitForFunction((state) => state.ended, gesture)
          await gesture.dispose()
          if (await frame.evaluate((el) => el.scrollLeft + el.clientWidth >= el.scrollWidth - 1)) break
        }
      } finally {
        await cdp.detach()
      }
    } else {
      // WebKit exposes taps and horizontal wheel input, but no CDP swipe.
      await p.mouse.move(start, cy)
      await p.mouse.wheel(scroll.extent, 0)
    }
    await p.waitForFunction(() => {
      const el = document.querySelector('.keyboard .kd-instrument')
      return el.scrollLeft + el.clientWidth >= el.scrollWidth - 1
    })
    const enter = await board(p).locator('[data-cap=NumpadEnter]').boundingBox()
    assert.ok(
      enter.x >= rect.x && enter.x + enter.width <= rect.x + rect.width,
      'Panning must reveal the entire numpad Enter key before tapping it'
    )
  }
  await hit(p, 'NumpadEnter', true)
  await selected(p, 'NumpadEnter')
  await hit(p, 'NumpadEnter', true)
  // Arrow-key navigation must also pan the expanded board into view.
  await board(p).focus()
  await p.keyboard.press('Home')
  await pause(p, 100)
  assert.ok(await frame.evaluate((e) => e.scrollLeft < 5), 'Home must reveal Escape on the left')
  await p.keyboard.press('End')
  await pause(p, 100)
  const [edge, key] = await Promise.all([
    frame.boundingBox(),
    board(p).locator('[data-cap=NumpadDecimal]').boundingBox(),
  ])
  assert.ok(
    key.x >= edge.x && key.x + key.width <= edge.x + edge.width,
    'End must reveal the last key on the right'
  )
  await expand.click()
  await pause(p)
  assert.equal(await p.evaluate(() => scrollX), 0)
}
async function switchInteractions(p) {
  const first = model(p, 'standard'),
    second = model(p, 'aula')
  const date = await p.locator('.keyboard .kd-date').first().textContent()
  await first.focus()
  await p.keyboard.press('ArrowRight')
  await ensureAula(p)
  assert.ok(await second.evaluate((b) => b === document.activeElement))
  await p.keyboard.press('ArrowLeft')
  await ensureMac(p, { count: 78 })
  assert.ok(await first.evaluate((b) => b === document.activeElement))
  assert.equal(
    await p.locator('.keyboard .kd-date').first().textContent(),
    date,
    'Arrow keys on the switch must not page through dates'
  )
  await p.keyboard.press('End')
  await ensureAula(p)
  await p.keyboard.press('Home')
  await ensureMac(p, { count: 78 })
  // Interrupt both a keyboard tilt and the model animation. Use physical
  // pointer coordinates so a moving overlay cannot mask an unusable button.
  const points = await Promise.all([first, second].map(center))
  await p.locator('.keyboard [data-act=view][data-value=relief]').click()
  for (let i = 0; i < 16; i++) {
    const { x, y } = points[(i + 1) % 2]
    await p.mouse.click(x, y)
    await checkSwitch(p, i % 2 ? 'standard' : 'aula')
  }
  await pause(p, 550)
  await ensureMac(p, { count: 78, view: 'relief' })
  await switchTo(p, 'aula')
  await ensureAula(p)
  await pause(p, 300)
  await hit(p, 'KeyA')
  await selected(p, 'KeyA')
  await checkReplay(p)
  await inspectKeyboard(p)
  await switchTo(p, 'standard')
  await ensureMac(p, { count: 78, view: 'relief' })
  assert.equal(await board(p).locator('[data-cap][aria-pressed=true]').count(), 0)
  assert.equal(await p.locator('.keyboard [data-aula-status]').isVisible(), false)
  console.log(
    'Ply Mac: direct switch, date and focus, 16 interrupted reversals, saved view and selection cleanup passed'
  )
}
async function checkReplay(p) {
  const play = p.locator('.keyboard [data-act=replay-hold]')
  await play.click()
  const pose = await play.evaluate((button) => {
    const pose = {}
    for (const name of ['stem', 'spring', 'aula-leaf']) {
      const el = button.querySelector('.kd-' + name)
      const a = el.getAnimations()[0]
      a.pause()
      a.currentTime = a.effect.getTiming().duration * 0.42
      const m = new DOMMatrix(getComputedStyle(el).transform)
      pose[name] = [m.b, m.d, m.f]
    }
    return pose
  })
  assert.ok(Math.abs(pose.stem[2] - 12) < 0.02, 'Mechanical key travels 12 illustration units')
  assert.ok(Math.abs(pose.spring[1] - 0.54545) < 0.001, 'Spring compresses against the base')
  assert.ok(pose['aula-leaf'][0] > 0.09, 'Leaf makes contact')
  await play.click()
  await p.waitForFunction(() =>
    ['stem', 'spring', 'aula-leaf'].every((name) => {
      const el = document.querySelector('.kd-mechanism .kd-' + name)
      return !el.getAnimations().length && getComputedStyle(el).transform === 'none'
    })
  )
  console.log('Ply Mac: F99 spring, stem and contact replayed from mid-press and returned to rest')
}
async function inspectKeyboard(p) {
  await p.locator('#bar [data-shell=inspect]').click()
  const inspect = p.locator('#inspector')
  await inspect.locator('[data-act=kind][data-value=js]').click()
  for (const [section, fn] of [
    ['Keyboard map', 'aulaPaintCap'],
    ['Hand balance', 'aulaSwitchDrawing'],
  ]) {
    await inspect.locator('[data-act=section]').click()
    await p.getByRole('menuitem').filter({ hasText: section }).first().click()
    const more = inspect.locator('[data-act=more-lines]')
    for (let i = 0; i < 40 && (await more.isVisible()); i++) await more.click()
    assert.ok(await more.isHidden(), 'Inspect failed to load all source lines')
    assert.ok(
      (await inspect.locator('pre').textContent()).includes('function ' + fn + '('),
      'Missing ' + fn + ' in Inspect'
    )
  }
  await inspect.locator('[data-act=close]').click()
  await inspect.waitFor({ state: 'hidden' })
  console.log('Ply Mac: Inspect shows the F99 renderer and mechanical cutaway')
}
async function aulaIntegratedTest(browser, file, { deep = true } = {}) {
  const errors = [],
    external = []
  const open = async (w, h, locale, touch, reducedMotion = 'reduce') => {
    const c = await browser.newContext({
      viewport: { width: w, height: h },
      locale,
      hasTouch: touch,
      reducedMotion,
      offline: true,
      permissions: [],
      acceptDownloads: true,
    })
    const p = await c.newPage()
    p.setDefaultTimeout(7500)
    p.on('pageerror', (e) => errors.push(e.message))
    p.on('request', (r) => {
      ;/^https?:/.test(r.url()) && external.push(r.url())
    })
    await p.clock.setFixedTime(new Date('2027-01-01T00:00:00Z'))
    await p.goto(pathToFileURL(file).href)
    await board(p).waitFor()
    await p.evaluate(() => document.fonts.ready)
    await pause(p)
    return p
  }
  for (const [w, h, locale, touch] of [
    [1440, 900, 'en-US', false],
    [768, 1024, 'en-US', true],
    [390, 844, 'de-DE', true],
  ]) {
    const p = await open(w, h, locale, touch)
    try {
      await ensureMac(p, { count: locale === 'de-DE' ? 79 : 78, iso: locale === 'de-DE', pad: false })
      await switchTo(p, 'aula', touch)
      await ensureAula(p)
      for (const code of ['KeyF', 'NumpadEnter']) {
        await hit(p, code, touch)
        await selected(p, code)
        await hit(p, code, touch)
      }
      await dialTest(p, touch)
      if (w === 390) await mobilePan(p)
      await mode(p, 'relief')
      await hit(p, 'KeyE', touch)
      await selected(p, 'KeyE')
      await switchTo(p, 'standard', touch)
      await ensureMac(p, { count: locale === 'de-DE' ? 79 : 78, iso: locale === 'de-DE', pad: false })
      assert.equal(await p.evaluate(() => scrollX), 0)
      console.log(
        `Ply Mac integrated: ${w}×${h}, ${locale}, real ${touch ? 'touch' : 'pointer'} switching and dial`
      )
    } finally {
      await p.context().close()
    }
  }
  if (deep) {
    let p = await open(1440, 900, 'en-US', false, 'no-preference')
    try {
      await switchInteractions(p)
    } finally {
      await p.context().close()
    }
    p = await open(1440, 900, 'en-US', false)
    try {
      await preferences(p)
    } finally {
      await p.context().close()
    }
    p = await open(1440, 900, 'en-US', false)
    try {
      await chooseDevice(p, 'AULA F99 Pro')
      await allHits(p)
      await chooseDevice(p, 'Mac')
      await sharedData(p)
    } finally {
      await p.context().close()
    }
  }
  assert.deepEqual(errors, [], 'Browser exceptions')
  assert.deepEqual(external, [], 'No device/network requests offline')
}
module.exports = {
  aulaIntegratedTest,
  sharedData,
  preferences,
  chooseDevice,
  ensureAula,
  ensureMac,
  center,
  hit,
  mode,
  pause,
  board,
  layout,
  dial,
  keys,
  switchTo,
  model,
}
