    // Browser input lives strictly on this instrument. A wheel burst is a
    // relative path from the pointer. Absolute trackpad contacts enter only
    // through an explicit, local file import from the Mac recorder.
    const format = 'ply-trackpad/1',
      savedKey = 'trackpad.gestures'
    const picker = find('input[type=file]')
    let importedOrigin = 'surface'
    function parseData(value) {
      const bad = () => {
        throw Error('Choose a valid Ply trackpad JSON file.')
      }
      if (
        !value ||
        value.format !== format ||
        !Array.isArray(value.events) ||
        !value.events.length ||
        value.events.length > 65000 ||
        !['mac', 'surface', 'sample'].includes(value.origin)
      )
        bad()
      let points = 0,
        travel = 0
      const events = value.events
        .map(row => {
          if (
            !row ||
            !['click', 'secondary', 'swipe', 'scroll'].includes(row.k) ||
            !Number.isSafeInteger(row.t) ||
            row.t < 0 ||
            row.t > 4102444800000 ||
            !Number.isFinite(row.d) ||
            row.d < 0 ||
            row.d > dayMs ||
            !Array.isArray(row.p) ||
            (swiped(row) ? row.p.length < 2 : row.p.length !== 1) ||
            row.p.length > 96 ||
            (points += row.p.length) > 800000
          )
            bad()
          const p = row.p.map(pair => {
            if (
              !Array.isArray(pair) ||
              pair.length !== 2 ||
              !pair.every(n => Number.isFinite(n) && n >= 0 && n <= 1)
            )
              bad()
            return pair
          })
          for (let i = 1; i < p.length; i++) travel += distance(p[i - 1], p[i])
          if (travel > 4000000) bad()
          return { k: row.k, t: row.t, d: row.d, p }
        })
        .sort((a, b) => a.t - b.t)
      if (daysBetween(events[0].t, events.at(-1).t) > 365) bad()
      return events
    }
    function savedGestures() {
      const local = loadData(savedKey, null)
      if (!local || local.origin !== 'surface') return []
      try {
        const cutoff = dayAt(currentDay(), -364)
        return parseData(local)
          .filter(e => e.t >= cutoff)
          .slice(-2000)
      } catch {
        return []
      }
    }
    // Both editions share one browser origin. A cleared history must not
    // return when a second, already-open tab records its next gesture.
    sources.saved = savedGestures()
    window.addEventListener('storage', e => {
      if (e.key !== null && e.key !== STORE + savedKey) return
      sources.saved = savedGestures()
      if (!sources.saved.length) {
        sources.session = []
        if (session) {
          contact = null
          session.previous = 'sample'
          if (recording()) togglePause()
          else refresh()
        } else if (source === 'saved' || source === 'session') useSource('sample')
      } else if (source === 'saved' && active) refresh()
    })
    function sourceMenu(button) {
      if (session) return
      menu(
        button,
        [
          ...['sample', 'saved', 'session', 'imported']
            .filter(k => k === 'sample' || sources[k]?.length)
            .map(k =>
              rowItem(
                k === 'sample' ? 'layers' : k === 'imported' ? 'upload' : 'trackpad',
                names[k],
                () => useSource(k),
                { active: source === k }
              )
            ),
          null,
          rowItem('upload', 'Open trackpad data', openData),
          rowItem('trackpad', 'Record on a Mac', macRecorder),
          ...(sources.saved.length
            ? [null, rowItem('trash', 'Clear my gestures', clearSaved, { danger: true })]
            : []),
        ],
        { width: 218 }
      )
    }
    function useSource(k) {
      if (session) return
      zone = brush = null
      source = k
      mode = 'map'
      lens = null
      chart = 'time'
      updateSource()
      setRange(k === 'sample' ? '7' : 'all')
    }
    function clearSaved() {
      confirmAction(
        'Clear my gestures?',
        'This removes browser sessions from this device. Sample data and exported files stay available.',
        'Clear',
        () => {
          sources.saved = []
          sources.session = []
          saveData(savedKey, null)
          if (source === 'saved' || source === 'session') useSource('sample')
          toast('Saved gestures cleared')
        },
        true
      )
    }
    function sessionMenu(button) {
      menu(
        button,
        [
          rowItem('play', 'Record on this surface', startSession),
          rowItem('trackpad', 'Record on a Mac', macRecorder),
          rowItem('upload', 'Open trackpad data', openData),
          null,
          rowItem('info', 'Reading the map', explain),
        ],
        { width: 232 }
      )
    }
    function macRecorder() {
      dialog({
        title: 'Record on a Mac',
        body: `<div class="tp-guide"><p>Use the optional Mac recorder for physical finger positions. It reads trackpad contacts only in its own recording window.</p>
          <p>Save the Swift file, then run it in Terminal from the download folder. This requires the Xcode Command Line Tools.</p>
          <code>swift TrackpadRecorder.swift</code>
          <p>Start a session, try clicks and swipes, then save the JSON file. Drop it on the pad or choose <b>Open trackpad data</b>.</p></div>`,
        accept: 'Save Swift file',
        submit: () => saveBlob(recorderSource(), 'TrackpadRecorder.swift', 'text/plain'),
      })
    }
    function recorderSource() {
      return '__MAC_RECORDER__'
    }
    function openData() {
      if (session) return
      picker.value = ''
      picker.click()
    }
    let readToken = 0
    const dropTarget = find('.tp-file-target')
    function forgetDrop() {
      dropTarget.hidden = true
      readToken++
    }
    picker.onchange = () => readRecording(picker.files[0])
    host.ondragover = e => {
      if (!e.dataTransfer.types.includes('Files')) return
      e.preventDefault()
      e.dataTransfer.dropEffect = session ? 'none' : 'copy'
      dropTarget.hidden = !!session
    }
    host.ondragleave = e => {
      if (!host.contains(e.relatedTarget)) dropTarget.hidden = true
    }
    host.ondrop = e => {
      if (!e.dataTransfer.types.includes('Files')) return
      e.preventDefault()
      dropTarget.hidden = true
      if (session) return
      if (e.dataTransfer.files.length !== 1) return toast('Open one trackpad recording at a time.')
      readRecording(e.dataTransfer.files[0])
    }
    async function readRecording(file) {
      if (!file || session) return
      const request = ++readToken
      try {
        if (file.size > 32000000) throw Error()
        const text = await file.text()
        if (!active || session || request !== readToken) return
        const data = JSON.parse(text)
        const imported = parseData(data)
        sources.imported = imported
        importedOrigin = data.origin
        names.imported = importedOrigin === 'mac' ? 'Mac recording' : 'Imported data'
        useSource('imported')
        toast(`Opened ${countFmt(imported.length)} ${imported.length === 1 ? 'gesture' : 'gestures'}`)
      } catch {
        if (request === readToken)
          toast('Could not open this file. Choose a valid Ply trackpad JSON recording.')
      } finally {
        if (request === readToken) picker.value = ''
      }
    }
    function exportMenu(button) {
      const selected = facts.detail.events
      const basename = 'Ply-Trackpad-' + dateKey(facts.end)
      const origin = source === 'imported' ? importedOrigin : source === 'sample' ? 'sample' : 'surface'
      menu(
        button,
        [
          `${countFmt(selected.length)} gestures in view`,
          rowItem('photo', 'Heatmap image', () => {
            exportImage(selected, false).toBlob(file => file && saveBlob(file, basename + '.png'))
          }),
          rowItem('trackpad', 'Device image', () => {
            const name = basename + '-' + profile.name.replace(' ', '-') + '.png'
            exportImage(selected, true).toBlob(file => file && saveBlob(file, name))
          }),
          rowItem(
            'jsonview',
            'Gesture data · JSON',
            () => {
              saveBlob(
                JSON.stringify({ format, origin, events: selected }),
                basename + '.json',
                'application/json'
              )
            },
            { disabled: !selected.length }
          ),
          rowItem(
            'files',
            'Gesture list · CSV',
            () => {
              const csv = ['time,kind,duration_ms,start_x,start_y,end_x,end_y,zone,direction,origin']
              for (const e of selected)
                csv.push(
                  [
                    new Date(e.t).toISOString(),
                    e.k,
                    e.d,
                    ...e.p[0],
                    ...e.p.at(-1),
                    zones[zoneOf(e.p[0])],
                    swiped(e) ? directions[bearing(e)] : '',
                    origin,
                  ].join(',')
                )
              saveBlob(csv.join('\r\n'), basename + '.csv', 'text/csv;charset=utf-8')
            },
            { disabled: !selected.length }
          ),
        ],
        { width: 224 }
      )
    }
    function timer() {
      if (!session) return
      const seconds = Math.floor(
        (session.elapsed + (recording() ? performance.now() - session.since : 0)) / 1000
      )
      find('.tp-timer').textContent = pad2(Math.floor(seconds / 60)) + ':' + pad2(seconds % 60)
    }
    function sessionControls() {
      host.classList.toggle('tp-running', !!session)
      host.classList.toggle('tp-counting', recording())
      find('.tp-period').hidden = find('.tp-begin').hidden = !!session
      find('.tp-session-actions').hidden = find('.tp-timer').hidden = !session
      const name = recording() ? 'Pause' : 'Resume'
      action('pause').setAttribute('aria-label', name + ' session')
      set(action('pause'), icon(recording() ? 'pause' : 'play', 16) + `<span>${name}</span>`)
      clearInterval(tick)
      if (recording()) tick = setInterval(timer, 250)
      timer()
      updateSource()
      refresh()
    }
    function startSession() {
      if (session || !active) return
      forgetDrop()
      stopReplay()
      session = { since: performance.now(), elapsed: 0, paused: false, previous: source }
      sources.session = []
      mode = 'map'
      lens = null
      chart = 'time'
      source = 'session'
      span = 'all'
      zone = brush = null
      page.scrollTop = 0
      sessionControls()
      toast(
        'Click, drag or scroll on the pad. Only gestures here are saved on this device.',
        null,
        null,
        4500
      )
    }
    function togglePause() {
      if (!session) return
      if (recording()) {
        finishWheel()
        if (!session) return
        contact = null
        session.elapsed += performance.now() - session.since
      } else session.since = performance.now()
      session.paused = !session.paused
      sessionControls()
    }
    function endSession() {
      if (!session) return
      finishWheel()
      // Committing a wheel gesture may already have reached the session cap.
      if (!session) return
      contact = null
      const n = sources.session.length,
        prev = session.previous
      session = null
      if (!n) source = prev === 'session' ? (sources.saved.length ? 'saved' : 'sample') : prev
      sessionControls()
      useSource(source)
      toast(n ? `${countFmt(n)} ${n === 1 ? 'gesture' : 'gestures'} · Session ended` : 'No gestures recorded')
    }
    function suspend() {
      cancelTouch()
      if (recording()) togglePause()
      stopReplay()
      inspectPad(null)
    }
    function onVisibility() {
      if (document.hidden) suspend()
    }
    function feedback(p) {
      cancelAnimationFrame(animation)
      pulse = null
      if (still) return
      const t0 = performance.now()
      pulse = { p, age: 0 }
      function step(now) {
        if (!pulse || !active) return
        pulse.age = clamp((now - t0) / (365 * (pace || 1)))
        if (pulse.age === 1) pulse = null
        drawOverlay()
        if (pulse) animation = requestAnimationFrame(step)
      }
      animation = requestAnimationFrame(step)
    }
    // Preserve the curve and the exact endpoints, bounding long strokes and
    // stored precision. A small motion threshold distinguishes a tap from a drag.
    function addGesture(c) {
      if (!recording()) return
      const moved = c.points.some(point => distance(c.points[0], point) >= 1.65)
      if (c.kind === 'scroll' && !moved) {
        updateHeader(false)
        drawOverlay()
        return
      }
      const k = moved ? (c.kind === 'scroll' ? 'scroll' : 'swipe') : c.kind
      const n = moved ? Math.min(c.points.length, 48) : 1
      const p = Array.from({ length: n }, (_, i) =>
        c.points[n === 1 ? 0 : Math.round((i * (c.points.length - 1)) / (n - 1))].map(v => +v.toFixed(5))
      )
      const row = { t: c.time, k, p, d: Math.round(clamp(performance.now() - c.start, 0, dayMs)) }
      sources.session.push(row)
      sources.saved.push(row)
      const cutoff = dayAt(currentDay(), -364)
      while (sources.saved.length > 2000 || sources.saved[0]?.t < cutoff) sources.saved.shift()
      saveData(savedKey, { format, origin: 'surface', events: sources.saved })
      refresh()
      feedback(p)
      if (sources.session.length >= 10000) endSession()
    }
    // A quick tap still selects its zone. Wait for a deliberate hold before
    // inspecting a spot so touching the glass to scroll stays effortless.
    let touchProbe = null,
      suppressTap = false
    function cancelTouch() {
      if (!touchProbe) return
      clearTimeout(touchProbe.timer)
      touchProbe = null
      if (suppressTap && probe) inspectPad(null)
    }
    function pointerDown(e) {
      if (!e.isPrimary || (e.button !== 0 && e.button !== 2)) return
      cancelTouch()
      suppressTap = false
      if (e.pointerType === 'touch' && !session && !replay) {
        const point = position(e)
        const timer = setTimeout(() => {
          suppressTap = true
          inspectPad(point)
        }, 330)
        touchProbe = { id: e.pointerId, x: e.clientX, y: e.clientY, timer }
        return
      }
      if (!recording()) return
      finishWheel()
      if (!recording()) return
      e.preventDefault()
      pad.setPointerCapture(e.pointerId)
      contact = {
        id: e.pointerId,
        kind: e.button === 2 ? 'secondary' : 'click',
        points: [position(e)],
        start: performance.now(),
        time: Date.now(),
      }
      find('.tp-idle').hidden = true
      drawOverlay()
    }
    function extend(point) {
      const p = contact.points
      if (distance(p.at(-1), point) < 0.25) return
      if (p.length >= 384) contact.points = p.filter((_, i) => !(i % 2))
      contact.points.push(point)
    }
    function pointerUp(e) {
      if (touchProbe?.id === e.pointerId) return cancelTouch()
      if (!contact || contact.id !== e.pointerId || !recording()) return
      extend(position(e))
      const ended = contact
      contact = null
      addGesture(ended)
    }
    function finishWheel() {
      clearTimeout(wheelTimer)
      if (contact?.kind !== 'scroll') return
      const ended = contact
      contact = null
      addGesture(ended)
    }
    function wheel(e) {
      if (!recording() || e.ctrlKey || e.metaKey || (contact && contact.kind !== 'scroll')) return
      e.preventDefault()
      if (!contact) {
        contact = { kind: 'scroll', points: [position(e)], start: performance.now(), time: Date.now() }
        find('.tp-idle').hidden = true
      }
      const [x, y] = contact.points.at(-1)
      const k = [1, 16, pad.offsetHeight][e.deltaMode] || 1
      extend([clamp(x - (e.deltaX * k) / pad.offsetWidth), clamp(y - (e.deltaY * k) / pad.offsetHeight)])
      drawOverlay()
      clearTimeout(wheelTimer)
      wheelTimer = setTimeout(finishWheel, 165)
    }
    pad.onpointerdown = pointerDown
    pad.onpointerup = pointerUp
    pad.onlostpointercapture = pad.onpointercancel = e => {
      if (touchProbe?.id === e.pointerId) cancelTouch()
      if (contact?.id === e.pointerId) {
        contact = null
        updateHeader(false)
        drawOverlay()
      }
    }
    pad.onpointermove = e => {
      if (!e.isPrimary) return
      if (touchProbe?.id === e.pointerId) {
        if (suppressTap) inspectPad(position(e))
        else if (Math.hypot(e.clientX - touchProbe.x, e.clientY - touchProbe.y) > 8) cancelTouch()
        return
      }
      if (contact?.id === e.pointerId) {
        extend(position(e))
        drawOverlay()
      } else if (e.pointerType !== 'touch' && !session && !replay) inspectPad(position(e))
    }
    pad.addEventListener('wheel', wheel, { passive: false })
    pad.oncontextmenu = e => {
      if (session || touchProbe || suppressTap) e.preventDefault()
    }
    pad.onpointerleave = pad.onblur = () => inspectPad(null)
    pad.onkeydown = padKey
    pad.onclick = e => {
      if (session || !e.detail || suppressTap) return
      if (replay) return stopReplay()
      selectZone(zoneOf(position(e)))
    }
