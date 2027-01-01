// Exercise the shipped HTML offline. All contacts here are synthetic.
const assert = require('node:assert/strict')
const fs = require('node:fs/promises')
const path = require('node:path')
const os = require('node:os')
const { pathToFileURL } = require('node:url')

const root = path.resolve(__dirname, '../..')
const host = p => p.locator('.trackpad')
const act = (p, id, value) => host(p).locator(`[data-act="${id}"]${value ? `[data-value="${value}"]` : ''}`)
const menu = (p, label) => p.getByRole('menuitem').filter({ hasText: label }).first()
const total = async p => Number((await p.locator('.tp-total').textContent()).replaceAll(',', ''))
const summary = async p =>
  p.locator('.tp-read strong').evaluateAll(nodes => nodes.map(n => Number(n.textContent.replaceAll(',', ''))))
const rail = (p, id) => p.locator(`#rail [data-app="${id}"]`)
const context = p => p.locator('#bar .context-btn')
const pad = p => p.locator('.tp-pad')
const upload = (p, obj) =>
  host(p)
    .locator('input[type=file]')
    .setInputFiles({
      name: 'recording.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(obj)),
    })
const press = async (p, key, value) => act(p, key, value).click()
const waitTotal = (p, n) =>
  p.waitForFunction(
    n => Number(document.querySelector('.tp-total')?.textContent.replaceAll(',', '')) === n,
    n
  )
async function getDownload(p, button) {
  const waiting = p.waitForEvent('download')
  await button.click()
  const file = await waiting
  assert.equal(await file.failure(), null)
  return { name: file.suggestedFilename(), bytes: await fs.readFile(await file.path()) }
}
async function exportFile(p, name) {
  await press(p, 'export')
  return getDownload(p, menu(p, name))
}
async function checkLayout(p, width, height, model = 'macbook') {
  await p.setViewportSize({ width, height })
  await p.evaluate(
    () => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))
  )
  const rect = await pad(p).boundingBox()
  assert.equal(await act(p, 'model', model).getAttribute('aria-pressed'), 'true')
  const ratio = model === 'macbook' ? 1.6 : 160 / 114.9
  assert.ok(
    rect && rect.width > 245 && Math.abs(rect.width / rect.height - ratio) < 0.01,
    `Glass geometry for ${model} at ${width}`
  )
  const frame = await p.locator('.tp-instrument').boundingBox()
  assert.ok(
    rect.x >= frame.x - 0.1 &&
      rect.y >= frame.y - 0.1 &&
      rect.x + rect.width <= frame.x + frame.width + 0.1 &&
      rect.y + rect.height <= frame.y + frame.height + 0.1,
    'All glass is reachable'
  )
  const overflows = await host(p).evaluate(el =>
    [
      ...el.querySelectorAll(
        '.tp-overview,.tp-page,.tp-under,.tp-summary,.tp-rows,.tp-date span,.context-btn span'
      ),
    ]
      .filter(node => node.clientWidth && node.scrollWidth > node.clientWidth + 2)
      .map(node => node.className)
  )
  assert.deepEqual(overflows, [], `Clipped controls at ${width}`)
}

async function explore(p, url) {
  await p.goto(url + '#keyboard')
  await rail(p, 'trackpad').click()
  await pad(p).waitFor()
  assert.equal(new URL(p.url()).hash, '#trackpad')
  assert.equal(await p.title(), 'Trackpad Stats · Ply')
  await p.goBack()
  await p.locator('.kd-device:visible').waitFor()
  await p.keyboard.press('Control+k')
  const search = p.getByRole('combobox', { name: 'Search apps and actions' })
  await search.fill('Trackpad Stats')
  await search.press('Enter')
  await pad(p).waitFor()
  const n = await total(p),
    [clicks, swipes] = await summary(p)
  assert.ok(n > 1500 && clicks > 0 && swipes > 0 && n === clicks + swipes)
  const counts = await p
    .locator('.tp-line')
    .evaluateAll(nodes => nodes.map(b => Number(b.children[2].textContent.replaceAll(',', ''))))
  assert.equal(counts.length, 9)
  assert.equal(
    counts.reduce((a, b) => a + b),
    n
  )
  assert.deepEqual(
    counts,
    [...counts].sort((a, b) => b - a)
  )
  assert.equal(await act(p, 'breakdown').innerText(), 'Touch balance')
  const boxBefore = await pad(p).boundingBox()
  await press(p, 'model', 'magic')
  await checkLayout(p, 1440, 900, 'magic')
  assert.ok((await pad(p).boundingBox()).width > boxBefore.width)
  assert.equal(await total(p), n)
  await act(p, 'model', 'magic').press('Home')
  await checkLayout(p, 1440, 900)
  await press(p, 'device')
  await menu(p, 'Density contours').click()
  await press(p, 'device')
  await menu(p, 'Density contours').click()
  await press(p, 'view', 'clicks')
  assert.equal(await act(p, 'breakdown').innerText(), 'Click types')
  assert.equal(await total(p), clicks)
  assert.equal(
    (await summary(p)).reduce((a, b) => a + b),
    clicks
  )
  await p.keyboard.press('3')
  assert.equal(await total(p), swipes)
  assert.equal(await act(p, 'breakdown').innerText(), 'Swipe direction')
  await press(p, 'next-breakdown')
  assert.equal(await act(p, 'breakdown').innerText(), 'Touch balance')
  await press(p, 'prev-breakdown')
  assert.equal(await act(p, 'breakdown').innerText(), 'Swipe direction')
  await p.keyboard.press('1')
  await pad(p).hover()
  assert.match(await p.locator('.tp-reading').innerText(), /within 5 mm/)
  await p.locator('.tp-line').first().click()
  assert.equal(await total(p), counts[0])
  await press(p, 'clear-zone')
  await pad(p).focus()
  await pad(p).press('Home')
  await pad(p).press('Enter')
  assert.equal(await act(p, 'clear-zone').textContent(), 'Top left')
  await p.keyboard.press('Escape')
  assert.equal(await total(p), n)
  await press(p, 'grid')
  assert.equal(await act(p, 'grid').getAttribute('aria-pressed'), 'true')
  await press(p, 'expand')
  assert.equal(await p.locator('.tp-ranks').isVisible(), false)
  await p.keyboard.press('Escape')
  await press(p, 'replay')
  await p.locator('.tp-playing').waitFor()
  await press(p, 'replay')
  await press(p, 'span', '1')
  assert.ok((await total(p)) < n)
  await press(p, 'prev')
  assert.equal(await act(p, 'next').isEnabled(), true)
  await press(p, 'span', 'all')
  assert.ok((await total(p)) > n * 4)
  await press(p, 'span', '7')
  assert.equal(await total(p), n)
  await press(p, 'graph', 'week')
  const plot = p.locator('.tp-plot canvas')
  await plot.press('Enter')
  assert.ok((await total(p)) > 0 && (await total(p)) < n)
  await press(p, 'clear-time')
  await press(p, 'graph', 'hour')
  const box = await plot.boundingBox()
  await p.mouse.move(box.x + box.width * 0.34, box.y + 55)
  await p.mouse.down()
  await p.mouse.move(box.x + box.width * 0.65, box.y + 65, { steps: 5 })
  await p.mouse.up()
  assert.ok((await total(p)) > 0 && (await total(p)) < n)
  await press(p, 'graph', 'time')
  assert.equal(await total(p), n)
  for (const [w, h] of [
    [980, 740],
    [1160, 768],
    [1440, 900],
  ])
    await checkLayout(p, w, h)
  console.log('Trackpad Stats navigation, heatmap, zone totals, filters, replay and responsive layout passed')
}

async function record(p) {
  await press(p, 'start')
  const rect = await pad(p).boundingBox()
  const at = (x, y) => [rect.x + x * rect.width, rect.y + y * rect.height]
  await p.mouse.click(...at(0.2, 0.8))
  await p.mouse.click(...at(0.8, 0.8), { button: 'right' })
  await p.mouse.move(...at(0.5, 0.75))
  await p.mouse.down()
  await p.mouse.move(...at(0.5, 0.2), { steps: 12 })
  await p.mouse.up()
  assert.equal(await total(p), 3)
  await p.mouse.move(...at(0.65, 0.5))
  await p.mouse.wheel(75, 0)
  await waitTotal(p, 4)
  await press(p, 'model', 'magic')
  assert.equal(await total(p), 4)
  await press(p, 'pause')
  await p.mouse.click(...at(0.5, 0.5))
  assert.equal(await total(p), 4)
  await press(p, 'pause')
  await rail(p, 'keyboard').click()
  await p.locator('.kd-device:visible').waitFor()
  await rail(p, 'trackpad').click()
  await act(p, 'pause').waitFor()
  assert.equal(await act(p, 'pause').getAttribute('aria-label'), 'Resume session')
  await press(p, 'finish')
  assert.equal(await total(p), 4)
  assert.deepEqual(await summary(p), [2, 2])
  const captured = JSON.parse((await exportFile(p, 'Gesture data')).bytes)
  assert.equal(captured.origin, 'surface')
  assert.deepEqual(
    captured.events.map(e => e.k),
    ['click', 'secondary', 'swipe', 'scroll']
  )
  assert.ok(captured.events[2].p.length >= 2)
  assert.ok(captured.events[2].p[0][1] > 0.73 && captured.events[2].p.at(-1)[1] < 0.22)
  await p.reload()
  await pad(p).waitFor()
  assert.equal(await context(p).innerText(), 'Sample data')
  assert.equal(await act(p, 'model', 'magic').getAttribute('aria-pressed'), 'true')
  await press(p, 'model', 'macbook')
  await context(p).click()
  await menu(p, 'My gestures').click()
  assert.equal(await total(p), 4)
  await context(p).click()
  await menu(p, 'Clear my gestures').click()
  await p.getByRole('dialog').getByRole('button', { name: 'Clear', exact: true }).click()
  assert.equal(await context(p).innerText(), 'Sample data')
  assert.equal(await p.evaluate(() => JSON.parse(localStorage.getItem('ply.4.trackpad.gestures'))), null)
  console.log(
    'Trackpad Stats click, secondary click, drag, scroll, auto-pause and local session controls passed'
  )
}
// Same contacts as "swift ply-mac/TrackpadRecorder.swift --self-test".
// A local Mac run can supply the encoder's actual output via PLY_TRACKPAD_TEST.
const native = {
  format: 'ply-trackpad/1',
  origin: 'mac',
  events: [
    { k: 'click', t: 1798790500000, d: 0, p: [[0.25, 0.28]] },
    { k: 'secondary', t: 1798790501000, d: 0, p: [[0.75, 0.28]] },
    {
      k: 'swipe',
      t: 1798790502000,
      d: 360,
      p: [
        [0.5, 0.28],
        [0.5, 0.7],
      ],
    },
  ],
}
async function exchange(p) {
  const fixture = process.env.PLY_TRACKPAD_TEST
    ? JSON.parse(await fs.readFile(process.env.PLY_TRACKPAD_TEST))
    : native
  assert.deepEqual(fixture, native)
  const dataTransfer = await p.evaluateHandle(obj => {
    const data = new DataTransfer()
    data.items.add(new File([JSON.stringify(obj)], 'Mac-session.json', { type: 'application/json' }))
    return data
  }, fixture)
  await pad(p).dispatchEvent('dragover', { dataTransfer })
  await p.locator('.tp-file-target').waitFor()
  await pad(p).dispatchEvent('drop', { dataTransfer })
  await dataTransfer.dispose()
  await p.locator('.tp-file-target').waitFor({ state: 'hidden' })
  await waitTotal(p, 3)
  assert.equal(await context(p).innerText(), 'Mac recording')
  assert.deepEqual(await summary(p), [2, 1])
  // The swipe begins in Top center but also passes through the center.
  // Local counts follow the path. The ranking counts just its start.
  await pad(p).hover()
  assert.equal(await p.locator('.tp-probe-main span').textContent(), '1 gesture within 5 mm')
  assert.deepEqual(await p.locator('.tp-probe-parts span').allTextContents(), ['0 clicks', '1 swipe'])
  assert.equal(await p.locator('.tp-line.tp-hover').getAttribute('data-keyed'), '4')
  await press(p, 'view', 'clicks')
  const box = await pad(p).boundingBox()
  await pad(p).hover({ position: { x: box.width * 0.75, y: box.height * 0.28 } })
  assert.deepEqual(await p.locator('.tp-probe-parts span').allTextContents(), ['0 primary', '1 secondary'])
  await press(p, 'view', 'map')
  assert.equal(await p.locator('.tp-line.tp-hover').count(), 0)
  assert.deepEqual(await p.locator('.tp-half strong').allTextContents(), ['33.3%', '66.7%'])
  await p.locator('.tp-half[data-side=left]').click()
  await waitTotal(p, 1)
  assert.deepEqual(await summary(p), [1, 0])
  await press(p, 'model', 'magic')
  assert.equal(await act(p, 'clear-zone').textContent(), 'Left half')
  assert.deepEqual(await summary(p), [1, 0])
  await p.locator('.tp-half[data-side=right]').click()
  await waitTotal(p, 2)
  assert.deepEqual(await summary(p), [1, 1])
  const selected = JSON.parse((await exportFile(p, 'Gesture data')).bytes)
  assert.deepEqual(selected.events, native.events.slice(1))
  await press(p, 'clear-zone')
  await press(p, 'breakdown')
  await menu(p, 'Swipe direction').click()
  assert.equal(await p.locator('.tp-stat').filter({ hasText: 'Down' }).locator('strong').innerText(), '100%')
  for (const z of [0, 1, 2])
    assert.equal(await p.locator(`.tp-line[data-keyed="${z}"] .num`).first().textContent(), '1')
  assert.equal(
    await p.locator('.tp-scale span').last().textContent(),
    '1',
    'A long swipe must only count once per sensor'
  )
  await upload(p, { ...native, events: [{ ...native.events[0], p: [[0.5, 1.1]] }] })
  await p.getByText('Could not open this file.', { exact: false }).first().waitFor()
  assert.deepEqual(JSON.parse((await exportFile(p, 'Gesture data')).bytes), native)
  const csv = (await exportFile(p, 'Gesture list')).bytes.toString()
  assert.match(csv, /Top center,Down,mac/)
  assert.equal(csv.split('\r\n').length, 4)
  for (const [model, glass, framed] of [
    ['macbook', 1500, 1013],
    ['magic', 1724, 1774],
  ]) {
    await press(p, 'model', model)
    for (const [label, h] of [
      ['Heatmap image', glass],
      ['Device image', framed],
    ]) {
      const img = (await exportFile(p, label)).bytes
      assert.equal(img.toString('ascii', 1, 4), 'PNG')
      assert.equal(img.readUInt32BE(16), 2400)
      assert.equal(img.readUInt32BE(20), h)
    }
  }
  await press(p, 'model', 'macbook')
  await press(p, 'options')
  await menu(p, 'Record on a Mac').click()
  const swift = await getDownload(p, p.getByRole('button', { name: 'Save Swift file' }))
  assert.equal(swift.name, 'TrackpadRecorder.swift')
  assert.deepEqual(swift.bytes, await fs.readFile(path.join(root, 'ply-mac', swift.name)))
  await p.locator('#bar [data-shell=inspect]').click()
  const inspect = p.locator('#inspector')
  await inspect.locator('[data-act=kind][data-value=js]').click()
  await inspect.locator('[data-act=section]').click()
  await menu(p, 'Trackpad map').click()
  assert.match(await inspect.locator('pre').textContent(), /function contactField\(/)
  const html = await getDownload(p, inspect.locator('[data-act=download]'))
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'ply-trackpad-'))
  try {
    const file = path.join(dir, 'Trackpad.html')
    await fs.writeFile(file, html.bytes)
    await p.goto(pathToFileURL(file).href)
    await pad(p).waitFor()
    assert.equal(await p.title(), 'Trackpad Stats · Ply')
    assert.equal(await context(p).innerText(), 'Sample data')
    assert.ok((await total(p)) > 1500)
  } finally {
    await fs.rm(dir, { recursive: true, force: true })
  }
  console.log(
    'Trackpad Stats Mac recording, validation, data and image exports, Swift source and offline Inspect export passed'
  )
}

async function checkMacBookFinish(p, url) {
  await p.goto(url + '#macbook')
  const deck = p.locator('.macbook .tp-deck')
  await deck.waitFor()
  // Sample the uninterrupted metal just outside both grilles, averaging
  // over the grain on either side of the original palm-rest crop.
  const edges = await deck.evaluate(canvas => {
    const { width, height } = canvas
    const scale = Math.min(width / 1000, height / 722)
    const left = (width - 1000 * scale) / 2
    const seam = (height - 722 * scale) / 2 + 300 * scale
    const ctx = canvas.getContext('2d')
    function mean(x, y) {
      const { data } = ctx.getImageData(
        Math.round(left + x * scale), Math.round(seam + y * scale),
        Math.round(16 * scale), Math.round(13 * scale)
      )
      let sum = 0
      for (let i = 0; i < data.length; i += 4) sum += data[i] + data[i + 1] + data[i + 2]
      return (sum * 4) / (data.length * 3)
    }
    return [6, 978].map(x => [mean(x, -15), mean(x, 2)])
  })
  for (const [above, below] of edges) {
    assert.ok(above > 0 && Math.abs(above - below) < 3, `MacBook frame seam: ${above} to ${below}`)
  }
  console.log('MacBook frame lighting is continuous on both sides')
}

async function mobile(p, url) {
  await p.goto(url + '#trackpad')
  await pad(p).waitFor()
  await checkLayout(p, 390, 844)
  // DOM bounds alone miss clipped text drawn inside a canvas. Exercise
  // both the gesture scale and weekday labels with the actual chart font.
  const ticks = await p.locator('.tp-plot canvas').evaluate(canvas => {
    const ctx = canvas.getContext('2d')
    const draw = ctx.fillText
    const marks = []
    ctx.fillText = function (text, x, y, limit) {
      if (this.textAlign === 'right') {
        const width = Math.min(this.measureText(text).width, limit ?? Infinity)
        marks.push({ text, left: x - width })
      }
      return draw.apply(this, arguments)
    }
    try {
      for (const value of ['swipes', 'week', 'time', 'map'])
        canvas.closest('.trackpad').querySelector(`[data-value="${value}"]`).click()
    } finally {
      ctx.fillText = draw
    }
    return marks
  })
  assert.ok(ticks.some(t => t.text === 'Wed') && ticks.some(t => t.text === '0'))
  assert.deepEqual(ticks.filter(t => t.left < 0 || /^\d+\.\d+$/.test(t.text)), [])
  await act(p, 'model', 'magic').tap()
  await checkLayout(p, 390, 844, 'magic')
  await act(p, 'model', 'macbook').tap()
  await checkLayout(p, 390, 844)
  await rail(p, 'keyboard').tap()
  await p.locator('.kd-device:visible').waitFor()
  await rail(p, 'trackpad').tap()
  await pad(p).tap()
  await act(p, 'clear-zone').waitFor()
  await act(p, 'clear-zone').tap()
  const glass = await pad(p).boundingBox()
  const point = {
    clientX: glass.x + glass.width * 0.5,
    clientY: glass.y + glass.height * 0.5,
    pointerId: 22,
    pointerType: 'touch',
    isPrimary: true,
    button: 0,
  }
  await pad(p).dispatchEvent('pointerdown', point)
  await p.locator('.tp-reading').waitFor()
  assert.equal(await p.locator('.tp-reading b').textContent(), 'Center')
  await pad(p).dispatchEvent('pointermove', { ...point, clientX: glass.x + glass.width * 0.78 })
  assert.equal(await p.locator('.tp-reading b').textContent(), 'Middle right')
  await pad(p).dispatchEvent('pointerup', point)
  await pad(p).dispatchEvent('click', { ...point, detail: 1 })
  assert.equal(await p.locator('.tp-reading').isVisible(), false)
  assert.equal(await act(p, 'clear-zone').isVisible(), false, 'Touch inspection must not select a zone')
  await pad(p).tap()
  await act(p, 'clear-zone').tap()
  await act(p, 'start').tap()
  await pad(p).tap()
  await waitTotal(p, 1)
  if (p.context().browser().browserType().name() === 'chromium') {
    const cdp = await p.context().newCDPSession(p)
    try {
      const r = await pad(p).boundingBox()
      const touch = (type, y) =>
        cdp.send('Input.dispatchTouchEvent', {
          type,
          touchPoints: y ? [{ x: r.x + r.width * 0.6, y: r.y + r.height * y }] : [],
        })
      await touch('touchStart', 0.8)
      for (const y of [0.7, 0.6, 0.5, 0.4, 0.3]) await touch('touchMove', y)
      await touch('touchEnd')
      await waitTotal(p, 2)
      assert.deepEqual(await summary(p), [1, 1])
    } finally {
      await cdp.detach()
    }
  }
  await act(p, 'finish').tap()
  await checkLayout(p, 320, 640)
  await act(p, 'model', 'magic').tap()
  await checkLayout(p, 320, 640, 'magic')
  await act(p, 'model', 'macbook').tap()
  await checkLayout(p, 768, 1024)
  console.log('Trackpad Stats mobile navigation, touch input and small screens passed')
}

async function motion(p, url) {
  await p.goto(url)
  await pad(p).waitFor()
  const n = await total(p)
  for (const name of ['magic', 'macbook', 'magic', 'macbook'])
    await act(p, 'model', name).evaluate(b => b.click())
  await p.waitForFunction(
    () =>
      document.querySelectorAll('.tp-deck').length === 1 &&
      document.querySelector('.tp-pad').getAnimations().length === 0
  )
  await checkLayout(p, 1440, 900)
  for (const key of ['3', '2', '1', '2', '1']) await p.keyboard.press(key)
  await p.locator('.tp-transition').waitFor({ state: 'hidden' })
  assert.equal(await total(p), n)
  await p.keyboard.press('r')
  await p.locator('.tp-playing').waitFor()
  await p.keyboard.press('3')
  await p.locator('.tp-playing').waitFor({ state: 'hidden' })
  await p.keyboard.press('1')
  await rail(p, 'keyboard').click()
  await p.locator('.kd-device:visible').waitFor()
  await p.goBack()
  await pad(p).waitFor()
  await p.locator('.tp-transition').waitFor({ state: 'hidden' })
  assert.equal(await total(p), n)
  console.log('Trackpad Stats default route, interrupted transitions and history passed')
}

async function trackpadTest(
  browser,
  file,
  direct = path.basename(file).toLowerCase() === 'ply-trackpad.html' ||
    path.basename(path.dirname(file)) === 'ply-trackpad'
) {
  const url = pathToFileURL(file).href,
    errors = [],
    external = []
  for (const variant of direct ? ['motion'] : ['desktop', 'touch']) {
    const touch = variant === 'touch'
    const p = await browser.newPage({
      offline: true,
      viewport: touch ? { width: 390, height: 844 } : { width: 1440, height: 900 },
      hasTouch: touch,
      locale: 'en-US',
      reducedMotion: variant === 'motion' ? 'no-preference' : 'reduce',
    })
    p.setDefaultTimeout(9000)
    p.on('pageerror', err => errors.push(err.message))
    p.on('request', req => {
      if (/^https?:/.test(req.url())) external.push(req.url())
    })
    try {
      await p.clock.setFixedTime(new Date('2027-01-01T14:00:00Z'))
      if (variant === 'motion') await motion(p, url)
      else if (touch) await mobile(p, url)
      else {
        await explore(p, url)
        await record(p)
        await exchange(p)
        await checkMacBookFinish(p, url)
      }
    } finally {
      await p.context().close()
    }
  }
  assert.deepEqual(errors, [], 'Trackpad browser exceptions')
  assert.deepEqual(external, [], 'No network requests from Trackpad Stats')
}
module.exports = { trackpadTest }
if (require.main === module) {
  const { chromium, webkit } = require('playwright')
  ;(async () => {
    const browser = process.env.WEBKIT
      ? await webkit.launch({ executablePath: process.env.WEBKIT })
      : await chromium.launch({
          channel: process.env.BROWSER_CHANNEL,
          executablePath: process.env.CHROME_BIN,
        })
    try {
      await trackpadTest(browser, path.resolve(process.argv[2] || 'ply-mac/index.html'))
    } finally {
      await browser.close()
    }
  })().catch(e => {
    console.error(e)
    process.exitCode = 1
  })
}
