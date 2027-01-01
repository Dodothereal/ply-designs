// Browser checks for the templates and the optional two-person call kit.
// Run with Node 22 or newer. All media is generated in a disposable browser context.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const { pathToFileURL } = require('node:url')
const { createHash } = require('node:crypto')
const { spawn } = require('node:child_process')
const readline = require('node:readline')
const { once } = require('node:events')
const { chromium } = require('playwright')
const catalog = require('./catalog.json')
const root = path.resolve(__dirname, '..')
const folder = process.argv[2] && path.resolve(process.argv[2])
const concerns = []
const options = {
  headless: true,
  args: [
    '--autoplay-policy=no-user-gesture-required',
    '--disable-background-timer-throttling',
    '--disable-renderer-backgrounding',
    '--disable-backgrounding-occluded-windows',
  ],
}
if (process.env.CHROME_BIN) options.executablePath = process.env.CHROME_BIN
if (process.env.BROWSER_CHANNEL) options.channel = process.env.BROWSER_CHANNEL
const getFile = (item) =>
  folder ? path.join(folder, item.file) : path.join(root, item.folder, 'index.html')
const sha = (bytes) => createHash('sha256').update(bytes).digest('hex')
const wait = (p, fn, arg, timeout = 15000) => p.waitForFunction(fn, arg, { timeout, polling: 60 })
const click = (p, sel) =>
  p
    .locator(sel + ':visible')
    .first()
    .click()
const action = (p, key, view = '#bar') => click(p, view + ' [data-do="' + key + '"]')
const dock = (p, key) => action(p, key, '#dock')

function simulatedMedia(n) {
  // No device permissions or hardware capture. Keep the peer connection local.
  const streams = (window.__captures = []),
    peers = (window.__peers = [])
  const Peer = window.RTCPeerConnection
  window.RTCPeerConnection = class extends Peer {
    constructor(config) {
      super({ ...config, iceServers: [] })
      peers.push(this)
    }
  }
  function picture(cam) {
    const c = document.createElement('canvas')
    c.width = cam ? 480 : n ? 320 : 960
    c.height = cam ? 360 : n ? 608 : 540
    const ctx = c.getContext('2d', { alpha: false })
    let i = 0
    function draw() {
      ctx.fillStyle = cam ? (n ? '#711659' : '#183428') : n ? '#772605' : '#021953'
      ctx.fillRect(0, 0, c.width, c.height)
      ctx.fillStyle = 'white'
      ctx.font = '18px sans-serif'
      ctx.fillText((cam ? 'Camera ' : 'Screen ') + n + ' / ' + ++i, 22, 44)
      ctx.fillRect(11, 60, (i * 8) % (c.width - 22), 7)
    }
    draw()
    const timer = setInterval(draw, 48)
    const track = c.captureStream(20).getVideoTracks()[0]
    const stop = track.stop.bind(track)
    track.stop = () => {
      clearInterval(timer)
      stop()
    }
    streams.push(track)
    return track
  }
  function tone() {
    const ctx = new AudioContext(),
      target = ctx.createMediaStreamDestination()
    const gain = ctx.createGain(),
      wave = ctx.createOscillator()
    gain.gain.value = 0.001
    wave.frequency.value = n ? 330 : 220
    wave.connect(gain).connect(target)
    wave.start()
    ctx.resume()
    const track = target.stream.getAudioTracks()[0],
      stop = track.stop.bind(track)
    track.stop = () => {
      wave.stop()
      ctx.close()
      stop()
    }
    streams.push(track)
    return track
  }
  if (!window.MediaDevices) throw Error('MediaDevices unavailable')
  MediaDevices.prototype.getUserMedia = async (options) =>
    new MediaStream([...(options.audio ? [tone()] : []), ...(options.video ? [picture(true)] : [])])
  MediaDevices.prototype.getDisplayMedia = async (options) =>
    new MediaStream([picture(false), ...(options.audio ? [tone()] : [])])
  window.__simulation = true
}
async function newPage(b, device, media = false) {
  const p = await b.newPage({
    viewport: device ? { width: 390, height: 844 } : { width: 1366, height: 860 },
    hasTouch: !!device,
    reducedMotion: 'no-preference',
    permissions: [],
    locale: 'en-US',
  })
  p.setDefaultTimeout(12500)
  p.on('pageerror', (e) => concerns.push(e.message.slice(0, 180)))
  if (media) await p.addInitScript(simulatedMedia, device)
  return p
}
async function prepare(p, name, mode) {
  assert(await p.evaluate(() => window.__simulation && __captures.length === 0))
  if (mode) await action(p, mode)
  await p.locator('[name=display]').fill(name)
  for (const kind of ['mic', 'cam']) {
    await action(p, 'pre-' + kind, '#sheet')
    await p.locator('#sheet [data-do="pre-' + kind + '"][aria-pressed="true"]').waitFor()
  }
  await wait(p, () => document.querySelector('.pre-camera video')?.videoWidth > 0)
}
async function ready(p) {
  await click(p, '#ready [type=submit]')
}
async function fourVideos(p) {
  await wait(
    p,
    () =>
      ['me', 'them', 'mine', 'theirs'].every((id) => {
        const v = document.querySelector('#tile-' + id + ' video')
        return (
          v?.srcObject?.getVideoTracks()[0]?.readyState === 'live' &&
          v.videoWidth > 0 &&
          v.currentTime > 0.1 &&
          !v.paused
        )
      }) &&
      [...document.querySelectorAll('audio')].some(
        (el) => el.srcObject?.getAudioTracks().length && !el.paused,
      ),
    null,
    22500,
  )
}
async function received(p) {
  return p.evaluate(async () => {
    const stats = [...(await __peers[0].getStats()).values()].filter(
      (s) => s.type === 'inbound-rtp',
    )
    return {
      frames: stats
        .filter((s) => s.kind === 'video')
        .sort((a, b) => a.mid.localeCompare(b.mid))
        .map((s) => s.framesDecoded || 0),
      audio: stats.filter((s) => s.kind === 'audio').reduce((a, s) => a + s.bytesReceived, 0),
    }
  })
}
async function callTest(b1, b2, url, hosted) {
  const a = await newPage(b1, 0, true)
  const b = await newPage(b2, 1, true)
  try {
    await a.goto(url)
    await prepare(a, 'Ari', 'new')
    await ready(a)
    await a.locator('#manual-value').waitFor({ state: 'attached', timeout: 19500 })
    const invite = await a.locator('#manual-value').inputValue()
    if (hosted) assert(invite.startsWith(url + '/#call='))
    else assert(invite.startsWith('tandem-invite-'))
    await b.goto(hosted ? invite : url)
    await prepare(b, 'Jo', hosted ? null : 'join')
    if (!hosted) await b.locator('[name=invite]').fill(invite)
    await ready(b)
    if (hosted) await action(a, 'admit', '#sheet')
    else {
      await b.locator('#manual-value').waitFor({ state: 'attached', timeout: 19500 })
      const response = await b.locator('#manual-value').inputValue()
      assert(response.startsWith('tandem-reply-'))
      await a.locator('#reply-in').fill(response)
      await click(a, '#reply-form [type=submit]')
    }
    const pages = [a, b]
    await Promise.all(
      pages.map((p) => p.locator('#app[data-state="live"]').waitFor({ timeout: 24000 })),
    )
    await Promise.all(pages.map((p) => dock(p, 'share')))
    await Promise.all(pages.map(fourVideos))
    const first = await Promise.all(pages.map(received))
    await a.waitForTimeout(1250)
    const second = await Promise.all(pages.map(received))
    const gains = second.map(({ frames, audio }, i) => {
      assert(frames.length === 2 && first[i].frames.length === 2 && audio > first[i].audio)
      return frames.map((v, k) => v - first[i].frames[k])
    })
    assert(
      gains.flat().every((f) => f > 0),
      'A received stream is stuck',
    )
    await action(a, 'compare')
    await a.locator('#stage[data-layout=compare]').waitFor()
    await dock(a, 'chat')
    await a.locator('#compose textarea').fill('Two screens <b>check</b>')
    await a.locator('#compose textarea').press('Enter')
    await wait(b, () => document.querySelector('#unread')?.textContent === '1')
    await dock(b, 'chat')
    await b.locator('#history .msg').waitFor()
    assert.equal(await b.locator('#history .msg').textContent(), 'Two screens <b>check</b>')
    assert.equal(await b.locator('#history b').count(), 0)
    await Promise.all(pages.map((p) => dock(p, 'chat')))
    await dock(a, 'share')
    await b.locator('#tile-theirs').waitFor({ state: 'hidden' })
    const remaining = await a.evaluate(
      () => document.querySelector('#tile-theirs video').currentTime,
    )
    await wait(
      a,
      (t) => document.querySelector('#tile-theirs video').currentTime > t + 0.15,
      remaining,
    )
    await dock(a, 'share')
    await Promise.all(pages.map(fourVideos))
    await dock(b, 'mic')
    await a.locator('#tile-them .silence').waitFor()
    await dock(b, 'mic')
    await a.locator('#tile-them .silence').waitFor({ state: 'hidden' })
    await dock(a, 'hang')
    for (const p of pages) {
      await p.locator('#sheet[data-kind="end"]').waitFor()
      await wait(
        p,
        () =>
          __captures.length >= 3 &&
          __captures.every((t) => t.readyState === 'ended') &&
          __peers.every((pc) => pc.connectionState === 'closed'),
      )
      await action(p, 'back-preview', '#sheet')
      await p.locator('#app[data-state=preview]').waitFor()
      assert.equal(await p.locator('#history').textContent(), '')
    }
    console.log(
      ' ',
      hosted ? 'app kit' : 'standalone',
      'decoded frame changes on both receivers',
      JSON.stringify(gains),
      'audio, text, stop, restart, mute and hang-up passed',
    )
  } finally {
    await Promise.all([a.close(), b.close()])
  }
}
async function withServer(dir, run) {
  const env = { ...process.env, HOST: '127.0.0.1', PORT: '0', TANDEM_ORIGIN: '', TANDEM_ICE: '[]' }
  const child = spawn(process.execPath, [path.join(dir, 'server.mjs')], {
    cwd: dir,
    env,
    stdio: ['ignore', 'pipe', 'inherit'],
  })
  const output = readline.createInterface({ input: child.stdout })
  try {
    const [line] = await once(output, 'line', { signal: AbortSignal.timeout(10000) })
    const url = line.trim().split(/\s+/).at(-1)
    assert(/^http:\/\/127\.0\.0\.1:\d+$/.test(url))
    await run(url)
  } finally {
    output.close()
    if (child.exitCode === null) {
      const end = once(child, 'exit')
      child.kill()
      await end
    }
  }
}
async function viewTest(b, item) {
  const p = await newPage(b, 0)
  try {
    await p.context().setOffline(true)
    await p.goto(pathToFileURL(getFile(item)).href)
    await p.evaluate(() => document.fonts.ready)
    assert.equal(await p.locator('#t3-usage').count(), 0)
    if (item.folder.startsWith('ply')) {
      const trackpad = item.folder === 'ply-trackpad'
      const keyboard = item.folder === 'ply-keyboard' || item.folder === 'ply-mac'
      await p.locator(trackpad ? '.trackpad .tp-pad' : keyboard ? '.keyboard .kd-field' : '.tokens .tk-total').waitFor()
      assert.equal(await p.locator('#bar .context-btn').textContent(), 'Sample data')
      if (trackpad) {
        await click(p, '.trackpad [data-act=view][data-value=swipes]')
        await p.locator('.trackpad [data-value=swipes][aria-pressed=true]').waitFor()
        await click(p, '#rail [data-app=keyboard]')
        await p.locator('.keyboard .kd-field:visible').waitFor()
        await p.goBack()
        await p.locator('.trackpad .tp-pad:visible').waitFor()
      } else if (keyboard) {
        await click(p, '[data-act=view][data-value=relief]')
        await p.waitForTimeout(650)
        const key = p.locator('button[data-cap="KeyA"]')
        const k = await key.boundingBox()
        for (const expected of ['true', 'false', 'true', 'false']) {
          await p.mouse.click(k.x + k.width / 2, k.y + k.height / 2)
          await wait(
            p,
            (x) => document.querySelector('[data-cap=KeyA]')?.getAttribute('aria-pressed') === x,
            expected,
          )
        }
        await click(p, '[data-act=view][data-value=chords]')
        await p.locator('[data-value=chords][aria-pressed=true]').waitFor()
      } else {
        await click(p, '.tokens [data-act=view][data-value="5"]')
        await p.locator('.tokens [data-act=view][data-value="5"][aria-pressed=true]').waitFor()
        await click(p, '#rail [data-app=git]')
        await p.locator('.workspace.git').waitFor()
      }
      await click(p, '#bar [data-shell=inspect]')
      await p.locator('#inspector [data-act=download]').waitFor()
      await p.keyboard.press('Escape')
      await click(p, '#bar [data-shell=search]')
      await p.locator('.searchbar input').fill('Photos')
      await p.locator('.searchbar input').press('Enter')
      await p.locator('.workspace.photos').waitFor()
    } else if (item.folder === 'spris') {
      await click(p, '.feature .action-line [data-do=details]')
      await p.locator('.detail').waitFor()
      assert.equal(await p.locator('.scene-grid').count(), 0)
      await click(p, '.detail .btn.play')
      await wait(p, () =>
        [...document.querySelectorAll('video')].some(
          (v) => v.videoWidth > 0 && !v.paused && v.currentTime > 0.2 && !v.muted,
        ),
      )
      assert.equal(await p.locator('.scene-grid, .tray-scenes').count(), 0)
      await p.keyboard.press('Escape')
      await p.locator('.detail').waitFor()
      await click(p, '[data-do=tab-detail][data-id=Scenes]')
      await p.locator('.scene-grid .scene').first().waitFor()
      assert.equal(await p.locator('.scene-grid .scene').count(), 6)
      await p.keyboard.press('Escape')
    } else {
      for (const [key, mode] of [
        ['2', 'focus'],
        ['3', 'compare'],
        ['1', 'grid'],
      ]) {
        await p.keyboard.press(key)
        await p.locator('#stage[data-layout=' + mode + ']').waitFor()
      }
      await p.locator('#app[data-state=preview]').waitFor()
    }
    for (const [width, height] of [
      [390, 844],
      [834, 1194],
      [1180, 820],
      [1440, 900],
    ]) {
      await p.setViewportSize({ width, height })
      await p.waitForTimeout(210)
      // Offstage panels can extend scrollWidth even while the viewport is locked.
      // Check real input and the bounds of the active controls.
      await p.mouse.move(9, 13)
      await p.mouse.wheel(500, 0)
      await p.waitForTimeout(130)
      const escaped = await p.evaluate(() => {
        const nodes = document.querySelectorAll('#bar button,#dock button')
        return [...nodes]
          .filter((e) => {
            const r = e.getBoundingClientRect()
            if (
              !r.width ||
              !r.height ||
              e.closest('[inert]') ||
              getComputedStyle(e).visibility === 'hidden'
            )
              return false
            return r.left < -1 || r.right > innerWidth + 1
          })
          .map((e) => e.dataset.do || e.getAttribute('aria-label'))
      })
      assert.equal(
        await p.evaluate(() => scrollX),
        0,
        'Unexpected horizontal scrolling at ' + width,
      )
      assert.deepEqual(escaped, [], 'Off-screen controls at ' + width + ': ' + escaped)
    }
  } finally {
    await p.close()
  }
}
// Use fresh browser processes for each scenario, including a fresh pair for
// link calls. No profile, permission, cached page or connection can carry over.
async function withBrowsers(count, run) {
  const browsers = []
  try {
    for (let i = 0; i < count; i++) browsers.push(await chromium.launch(options))
    if (!reported) {
      console.log('Testing', process.platform, process.arch, browsers[0].version())
      reported = true
    }
    await run(...browsers)
  } finally {
    await Promise.all(browsers.map((b) => b.close()))
  }
}
let reported = false
async function main() {
  for (const item of catalog) {
    const file = getFile(item)
    const digest = sha(fs.readFileSync(file))
    console.log(item.name, digest.slice(0, 16))
    if (folder)
      assert.equal(digest, sha(fs.readFileSync(path.join(root, item.folder, 'index.html'))))
    await withBrowsers(1, (b) => viewTest(b, item))
    if (item.folder === 'ply-mac') {
      const { aulaIntegratedTest } = require('./aula-integrated/qa.cjs')
      await withBrowsers(1, (b) => aulaIntegratedTest(b, file))
    }
    if (item.folder === 'ply-mac' || item.folder === 'ply-trackpad') {
      const { trackpadTest } = require('./trackpad/qa.cjs')
      await withBrowsers(1, (b) => trackpadTest(b, file, item.folder === 'ply-trackpad'))
    }
    if (item.kit) {
      await withBrowsers(2, (a, b) => callTest(a, b, pathToFileURL(file).href, false))
      if (folder) {
        await withServer(path.join(folder, 'kits', item.folder), (url) =>
          withBrowsers(2, (a, b) => callTest(a, b, url, true)),
        )
      }
    }
    assert.deepEqual(concerns, [])
  }
  console.log(`All ${catalog.length} browser checks passed`)
}
main().catch((e) => {
  console.error(
    e.message?.slice(0, 650),
    e.stack
      ?.split('\n')
      .filter((x) => x.includes('check.cjs'))
      .join('\n'),
    concerns.slice(0, 4),
  )
  process.exitCode = 1
})
