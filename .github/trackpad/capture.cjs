// Record the actual offline page in a throwaway browser. Only the built-in
// sample and scripted gestures are ever visible in the capture.
const path = require('node:path')
const fs = require('node:fs')
const { pathToFileURL } = require('node:url')
const { spawnSync } = require('node:child_process')
const { chromium } = require('playwright')
const root = path.resolve(__dirname, '../..')
const dir = path.join(root, 'ply-trackpad')
const temp = path.join(root, '_build')
fs.mkdirSync(temp, { recursive: true })
const stage = fs.mkdtempSync(path.join(temp, 'trackpad-capture-'))
function ffmpeg(args) {
  const r = spawnSync(process.env.FFMPEG || 'ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...args], {
    encoding: 'utf8',
  })
  if (r.status !== 0) throw Error(r.stderr || r.error)
}
async function page(browser, phone = false) {
  const p = await browser.newPage({
    offline: true,
    viewport: phone ? { width: 390, height: 844 } : { width: 1440, height: 900 },
    deviceScaleFactor: phone ? 2 : 1,
    hasTouch: phone,
    locale: 'en-US',
    timezoneId: 'Europe/Berlin',
  })
  p.setDefaultTimeout(7500)
  await p.clock.setFixedTime(new Date('2027-01-01T10:00:00Z'))
  await p.goto(pathToFileURL(path.join(dir, 'index.html')).href)
  await p.locator('.tp-pad').waitFor()
  await p.evaluate(() => document.fonts.ready)
  await p.mouse.move(phone ? 1 : 136, phone ? 1 : 220)
  await p.waitForTimeout(900)
  return p
}
async function screenshot(p, name) {
  const png = path.join(stage, name + '.png')
  await p.screenshot({ path: png })
  ffmpeg([
    '-i',
    png,
    '-c:v',
    'libwebp',
    '-quality',
    '95',
    '-compression_level',
    '5',
    path.join(dir, name + '.webp'),
  ])
}
async function capture(browser) {
  const phone = await page(browser, true)
  await screenshot(phone, 'mobile')
  await phone.context().close()
  const p = await page(browser)
  await screenshot(p, 'preview')
  const frames = [],
    client = await p.context().newCDPSession(p)
  const chapters = []
  const start = performance.now()
  const elapsed = () => Math.round(performance.now() - start) / 1000
  const chapter = label => chapters.push([elapsed(), label])
  const frame = data => {
    const file = `frame-${String(frames.length).padStart(5, '0')}.jpg`
    frames.push({ file, t: elapsed() })
    fs.writeFileSync(path.join(stage, file), data)
  }
  const pause = ms => p.waitForTimeout(ms)
  const click = async (action, value = '') => {
    await p.locator(`.trackpad [data-act=${action}]${value ? '[data-value=' + value + ']' : ''}`).click()
    await p.mouse.move(136, 220)
  }
  const r = await p.locator('.tp-pad').boundingBox()
  const at = (x, y) => [r.x + r.width * x, r.y + r.height * y]
  const gesture = async (x, y, dx, dy) => {
    await p.mouse.move(...at(x, y))
    await p.mouse.down()
    for (let j = 1; j <= 23; j++) {
      const t = (1 - Math.cos((j * Math.PI) / 23)) / 2
      await p.mouse.move(
        ...at(x + dx * t + dy * 0.11 * Math.sin(t * Math.PI), y + dy * t - dx * 0.09 * Math.sin(t * Math.PI))
      )
    }
    await p.mouse.up()
  }
  frame(await p.screenshot({ type: 'jpeg', quality: 96 }))
  frames[0].t = 0
  chapters.push([0, 'Read the heatmap'])
  client.on('Page.screencastFrame', f => {
    client.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {})
    frame(Buffer.from(f.data, 'base64'))
  })
  await client.send('Page.startScreencast', {
    format: 'jpeg',
    quality: 96,
    maxWidth: 1440,
    maxHeight: 900,
    everyNthFrame: 1,
  })
  await pause(1200)
  await p.mouse.move(...at(0.28, 0.735))
  await pause(1070)
  await p.mouse.move(...at(0.64, 0.4), { steps: 30 })
  await pause(930)
  chapter('Select a zone')
  await p.mouse.click(...at(0.64, 0.4))
  await pause(850)
  await click('graph', 'week')
  await pause(920)
  await click('clear-zone')
  await click('graph', 'time')
  await pause(600)
  chapter('Switch trackpads')
  await click('model', 'magic')
  await pause(1490)
  chapter('Click locations')
  await click('view', 'clicks')
  await pause(1900)
  chapter('Swipe paths')
  await click('view', 'swipes')
  await pause(1530)
  await click('model', 'macbook')
  await pause(1090)
  await click('view', 'map')
  await pause(700)
  chapter('Touch balance')
  await p.locator('.tp-half[data-side=left]').hover()
  await pause(430)
  await p.locator('.tp-half[data-side=left]').click()
  await p.mouse.move(136, 220)
  await pause(1010)
  await click('clear-zone')
  await pause(690)
  chapter('Record on the glass')
  await click('start')
  await pause(780)
  for (const [x, y, button] of [
    [0.25, 0.78, 'left'],
    [0.33, 0.74, 'left'],
    [0.305, 0.79, 'left'],
    [0.77, 0.74, 'right'],
  ]) {
    await p.mouse.click(...at(x, y), { button })
    await pause(255)
  }
  await gesture(0.6, 0.68, 0.085, -0.51)
  await pause(400)
  await gesture(0.73, 0.38, -0.46, -0.095)
  await pause(450)
  await click('finish')
  await pause(550)
  chapter('Replay gestures')
  await click('replay')
  await p.locator('.tp-playing').waitFor()
  await p.locator('.tp-playing').waitFor({ state: 'hidden', timeout: 12000 })
  await pause(530)
  await p.locator('#bar .context-btn').click()
  await pause(300)
  await p.getByRole('menuitem').filter({ hasText: 'Sample data' }).click()
  await p.mouse.move(136, 220)
  await pause(1100)
  await client.send('Page.stopScreencast')
  const end = elapsed()
  await client.detach()
  await p.context().close()
  if (frames.length < 100) throw Error('Too few frames')
  fs.writeFileSync(
    path.join(stage, 'frames.txt'),
    frames
      .map(
        (f, i) =>
          `file '${f.file}'\noption framerate 60\nduration ${Math.max(0.001, (frames[i + 1]?.t || end) - f.t).toFixed(4)}\n`
      )
      .join('') + `file '${frames.at(-1).file}'\noption framerate 60\n`
  )
  ffmpeg([
    '-f',
    'concat',
    '-safe',
    '0',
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
    path.join(dir, 'demo.mp4'),
  ])
  console.log(JSON.stringify({ frames: frames.length, end, chapters, stage }))
}
;(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_BIN,
    channel: process.env.CHROME_BIN ? undefined : process.env.BROWSER_CHANNEL || 'chrome',
    args: ['--disable-background-timer-throttling', '--disable-renderer-backgrounding'],
  })
  try {
    await capture(browser)
  } finally {
    await browser.close()
  }
})().catch(err => {
  console.error(err)
  process.exitCode = 1
})
