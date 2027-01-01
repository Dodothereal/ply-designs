// Actual integrated workspace evidence. Existing Ply Mac catalog preview
// and walkthrough are left intact; new material only documents the AULA
// device within that original template. No browser styles or DOM rewrites.
const fs = require('node:fs'),
  path = require('node:path')
const { pathToFileURL } = require('node:url')
const { spawnSync } = require('node:child_process')
const { performance } = require('node:perf_hooks')
const { chromium } = require('playwright')
const {
  switchTo,
  model,
  hit,
  ensureAula,
  ensureMac,
  mode,
  pause,
  board,
  layout,
  dial,
  center,
} = require('./qa.cjs')
const root = path.resolve(__dirname, '../..'),
  index = process.env.PLY_MAC_HTML || path.join(root, 'ply-mac/index.html'),
  dir = path.join(root, 'ply-mac/images')
fs.mkdirSync(path.join(root, 'test-results'), { recursive: true })
fs.mkdirSync(dir, { recursive: true })
const stage = fs.mkdtempSync(path.join(root, 'test-results', 'integrated-captures-'))
const options = {
  headless: true,
  args: ['--disable-background-timer-throttling', '--disable-renderer-backgrounding'],
}
if (process.env.CHROME_BIN) options.executablePath = process.env.CHROME_BIN
else options.channel = process.env.BROWSER_CHANNEL || 'chrome'
function convert(args) {
  const r = spawnSync(
    process.env.FFMPEG || 'ffmpeg',
    ['-hide_banner', '-loglevel', 'error', '-y', ...args],
    { encoding: 'utf8' }
  )
  if (r.status !== 0) throw Error('ffmpeg: ' + (r.stderr || r.error))
}
async function open(b, w = 1440, h = 900, dpr = 1, touch = false) {
  const c = await b.newContext({
    viewport: { width: w, height: h },
    deviceScaleFactor: dpr,
    hasTouch: touch,
    locale: 'en-US',
    offline: true,
  })
  const p = await c.newPage()
  p.setDefaultTimeout(7500)
  await p.clock.setFixedTime(new Date('2027-01-01T00:00:00Z'))
  await p.goto(pathToFileURL(index).href)
  await board(p).waitFor()
  await p.evaluate(() => document.fonts.ready)
  await pause(p, 900)
  return p
}
async function clean(p) {
  await p.mouse.move(1, 1)
  await pause(p, 450)
}
async function still(p, name, clip) {
  const png = path.join(stage, name + '.png')
  await p.screenshot({ path: png, clip, scale: 'device' })
  convert([
    '-i',
    png,
    '-c:v',
    'libwebp',
    '-quality',
    '94',
    '-compression_level',
    '5',
    path.join(dir, name + '.webp'),
  ])
  return png
}
async function evidence(b) {
  const p = await open(b, 1600, 1000, 1.5)
  await ensureMac(p, { count: 78, iso: false, pad: false })
  await clean(p)
  // Same frame and data for both models. Include the switch at its actual
  // location beneath each board. Keep the comparison at native resolution.
  const rect0 = await board(p).boundingBox(),
    controls = await p.locator('.keyboard .kd-under').boundingBox()
  const clip = {
    x: rect0.x - 9,
    y: rect0.y - 8,
    width: rect0.width + 18,
    height: controls.y + controls.height - rect0.y + 23,
  }
  const mac = path.join(stage, 'mac.png'),
    aula = path.join(stage, 'aula.png')
  await p.screenshot({ path: mac, clip })
  await layout(p).click()
  await pause(p, 450)
  await still(p, 'aula-chooser')
  await p.keyboard.press('Escape')
  await pause(p, 300)
  await switchTo(p, 'aula')
  await ensureAula(p)
  await clean(p)
  await still(p, 'aula-top-down')
  await p.screenshot({ path: aula, clip })
  convert([
    '-i',
    mac,
    '-i',
    aula,
    '-filter_complex',
    '[0:v][1:v]vstack=inputs=2',
    '-c:v',
    'libwebp',
    '-quality',
    '95',
    path.join(dir, 'aula-models.webp'),
  ])
  await p.locator('.keyboard [data-act=expand]').first().click()
  await pause(p, 900)
  await clean(p)
  await still(p, 'aula-expanded')
  const rect = await board(p).boundingBox(),
    left = await board(p).locator('[data-cap=F10]').boundingBox(),
    knob = await dial(p).boundingBox(),
    bottom = await board(p).locator('[data-cap=Numpad0]').boundingBox()
  const margin = rect.width * 0.035 + 13,
    x = Math.max(0, left.x - 1),
    y = Math.max(0, knob.y - margin + 19),
    right = Math.min(1600, rect.x + rect.width + 6),
    down = Math.min(1000, bottom.y + bottom.height + margin)
  await still(p, 'aula-detail', { x, y, width: right - x, height: down - y })
  await mode(p, 'relief')
  await clean(p)
  await still(p, 'aula-relief')
  await p.context().close()
  const phone = await open(b, 390, 844, 2, true)
  await switchTo(phone, 'aula', true)
  await ensureAula(phone)
  await clean(phone)
  await still(phone, 'aula-mobile')
  await phone.context().close()
  console.log('Captured original Mac, F99 overhead, switch, close-up, Relief and phone layout in', stage)
}
async function movie(b) {
  const p = await open(b),
    client = await p.context().newCDPSession(p),
    frames = []
  let i = 0
  const write = (buffer) => {
    const file = `frame-${String(i++).padStart(5, '0')}.jpg`
    fs.writeFileSync(path.join(stage, file), buffer)
    frames.push({ file, t: performance.now() })
  }
  write(await p.screenshot({ type: 'jpeg', quality: 94 }))
  client.on('Page.screencastFrame', async (f) => {
    await client.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {})
    write(Buffer.from(f.data, 'base64'))
  })
  await client.send('Page.startScreencast', {
    format: 'jpeg',
    quality: 94,
    maxWidth: 1440,
    maxHeight: 900,
    everyNthFrame: 1,
  })
  const expand = p.locator('.keyboard [data-act=expand]')
  await pause(p, 950)
  await model(p, 'aula').hover()
  await pause(p, 260)
  await switchTo(p, 'aula')
  await pause(p, 1150)
  await ensureAula(p)
  await hit(p, 'KeyE')
  await pause(p, 850)
  await p.locator('.keyboard [data-act=replay-hold]').click()
  await pause(p, 820)
  await p.locator('.keyboard [data-act=dismiss-item]').click()
  await pause(p, 510)
  await expand.click()
  await clean(p)
  await pause(p, 650)
  const { x, y } = await center(dial(p))
  await p.mouse.move(x, y)
  await p.mouse.down()
  await pause(p, 760)
  await p.mouse.up()
  await pause(p, 300)
  await p.mouse.down()
  await p.mouse.move(x + 55, y, { steps: 16 })
  await p.mouse.up()
  await pause(p, 650)
  await dial(p).click()
  await clean(p)
  await pause(p, 680)
  await mode(p, 'relief')
  await clean(p)
  await pause(p, 540)
  await mode(p, 'chords')
  await clean(p)
  await pause(p, 540)
  await mode(p, 'map')
  await clean(p)
  await expand.click()
  await pause(p, 760)
  await switchTo(p, 'standard')
  await ensureMac(p, { count: 78 })
  await clean(p)
  await pause(p, 760)
  await client.send('Page.stopScreencast')
  const end = performance.now()
  await client.detach()
  await p.context().close()
  if (frames.length < 5) throw Error('No actual frames recorded')
  fs.writeFileSync(
    path.join(stage, 'frames.txt'),
    frames
      .map(
        (f, n) =>
          `file '${f.file}'\nduration ${Math.max(0.001, ((frames[n + 1]?.t || end) - f.t) / 1000).toFixed(4)}\n`
      )
      .join('') + `file '${frames.at(-1).file}'\n`
  )
  convert([
    '-f',
    'concat',
    '-safe',
    '1',
    '-i',
    path.join(stage, 'frames.txt'),
    '-an',
    '-vf',
    'fps=60,format=yuv420p',
    '-c:v',
    'libx264',
    '-preset',
    'medium',
    '-crf',
    '16',
    '-movflags',
    '+faststart',
    path.join(dir, 'aula-switching.mp4'),
  ])
  console.log(
    `Real integrated device switching demo: ${frames.length} actual frame captures, ${((end - frames[0].t) / 1000).toFixed(2)}s, silent 1440x900/60 output`
  )
}
;(async () => {
  const b = await chromium.launch(options)
  try {
    const m = process.argv[2]
    if (m !== 'movie') await evidence(b)
    if (m !== 'images') await movie(b)
  } finally {
    await b.close()
  }
})().catch((e) => {
  console.error(e)
  process.exit(1)
})
