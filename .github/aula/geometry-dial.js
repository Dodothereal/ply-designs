    // Manual p.6: Office turns control volume; press mutes. Game turns set
    // brightness; press cycles effects. A short browser hold simulates the
    // hardware's long press. No OS audio, actual keyboard or devices accessed.
    const aulaDial = {
      mode: 'volume',
      volume: 60,
      light: 45,
      lastLight: 45,
      muted: false,
      turn: 0,
      effect: 0,
      down: 0,
      num: true,
      flash: 0,
      box: null,
    }
    const aulaDialBtn = $k('[data-aula-dial]')
    const aulaDialStatus = $k('[data-aula-status]')
    let dialTimer = 0,
      statusTimer = 0,
      modeFlashTimer = 0,
      dragDial = null,
      suppressClick = false
    const dialValue = () =>
      aulaDial.mode === 'volume' ? (aulaDial.muted ? 'Muted' : aulaDial.volume + '%') : aulaDial.light + '%'
    const dialText = () => (aulaDial.mode === 'volume' ? 'Volume' : 'Backlight') + ' · ' + dialValue()
    function revealDial(note = dialText(), light = aulaDial.mode === 'light') {
      set(aulaDialStatus, icon(light ? 'aula-light' : 'aula-volume', 13) + '<span>' + esc(note) + '</span>')
      const value = light ? aulaDial.light + '%' : dialValue()
      aulaDialStatus.dataset.brief = (light ? 'Light' : 'Vol') + ' · ' + value
      aulaDialStatus.dataset.level = value
      aulaDialStatus.hidden = false
      clearTimeout(statusTimer)
      statusTimer = setTimeout(() => {
        aulaDialStatus.hidden = true
        requestBoard()
      }, 1900)
      aulaDialBtn.setAttribute(
        'aria-label',
        'Demo dial: ' +
          dialText() +
          '. ' +
          (aulaDial.mode === 'light' ? 'Press cycles RGB effects. ' : 'Press toggles mute. ') +
          'Arrows adjust; M changes mode.'
      )
      aulaDialBtn.title =
        aulaDial.mode === 'light'
          ? 'Game mode · press for next RGB effect · scroll/turn to adjust · hold to switch'
          : 'Office mode · click to mute · scroll/turn to adjust · hold to switch'
      studio.press($a('numpad'), !!aulaDial.light)
      announce(note)
      requestBoard()
    }
    function dialMode() {
      aulaDial.mode = aulaDial.mode === 'volume' ? 'light' : 'volume'
      aulaDial.flash = aulaDial.mode === 'light' ? 1 : 2
      clearTimeout(modeFlashTimer)
      modeFlashTimer = setTimeout(() => {
        aulaDial.flash = 0
        requestBoard()
      }, 390)
      revealDial((aulaDial.mode === 'light' ? 'Game mode · ' : 'Office mode · ') + dialText())
    }
    function dialAdjust(step) {
      if (!step) return
      aulaDial.turn += step
      if (aulaDial.mode === 'volume') {
        aulaDial.volume = clamp(aulaDial.volume + step * 4, 0, 100)
        aulaDial.muted = aulaDial.volume === 0
      } else {
        aulaDial.light = clamp(aulaDial.light + step * 5, 0, 100)
        if (aulaDial.light) aulaDial.lastLight = aulaDial.light
      }
      revealDial()
    }
    function dialEffect() {
      aulaDial.effect = (aulaDial.effect + 1) % aulaEffectNames.length
      revealDial('Backlight · ' + aulaEffectNames[aulaDial.effect] + ' · ' + aulaDial.light + '%')
    }
    function dialLight() {
      aulaDial.light = aulaDial.light ? 0 : aulaDial.lastLight
      revealDial('Backlight · ' + aulaDial.light + '%', true)
    }
    aulaDialBtn.title = 'Office mode · click to mute · scroll/turn to adjust · hold to switch'
    function dialPosition(e) {
      const rect = aulaDialBtn.getBoundingClientRect()
      const x = e.clientX - rect.x - rect.width / 2,
        y = e.clientY - rect.y - rect.height / 2
      const xx = x / Math.max(1, rect.width / 2),
        yy = y / Math.max(1, rect.height / 2)
      return {
        x: e.clientX,
        y: e.clientY,
        angle: Math.atan2(yy, xx),
        radius: Math.hypot(xx, yy),
        diameter: Math.max(rect.width, rect.height),
      }
    }
    aulaDialBtn.addEventListener('pointerenter', () => setHover(null))
    aulaDialBtn.addEventListener('pointerdown', (e) => {
      if (!e.isPrimary || e.button !== 0) return
      e.stopPropagation()
      aulaDialBtn.setPointerCapture(e.pointerId)
      const point = dialPosition(e)
      dragDial = { ...point, polar: point.radius > 0.34, accum: 0, last: 0 }
      suppressClick = false
      aulaDial.down = 1
      requestBoard()
      clearTimeout(dialTimer)
      dialTimer = setTimeout(() => {
        suppressClick = true
        dialMode()
      }, 650)
    })
    aulaDialBtn.addEventListener('pointermove', (e) => {
      e.stopPropagation()
      if (!dragDial) return
      const point = dialPosition(e)
      const delta = point.x - dragDial.x - (point.y - dragDial.y)
      if (Math.abs(delta) > 3 || Math.abs(point.radius - dragDial.radius) > 0.25) clearTimeout(dialTimer)
      if (dragDial.polar && point.radius > 0.12) {
        let sweep = point.angle - dragDial.angle
        if (sweep > Math.PI) sweep -= Math.PI * 2
        if (sweep < -Math.PI) sweep += Math.PI * 2
        dragDial.accum += sweep
        dragDial.angle = point.angle
      }
      const d = dragDial.polar ? dragDial.accum / 0.18 : delta / Math.max(4, dragDial.diameter * 0.1)
      const ticks = Math.trunc(d),
        diff = ticks - dragDial.last
      if (diff) {
        clearTimeout(dialTimer)
        suppressClick = true
        dragDial.last = ticks
        dialAdjust(diff)
      }
    })
    for (const kind of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      aulaDialBtn.addEventListener(kind, (e) => {
        e.stopPropagation()
        clearTimeout(dialTimer)
        dragDial = null
        aulaDial.down = 0
        requestBoard()
        if (kind === 'pointercancel') suppressClick = true
      })
    }
    aulaDialBtn.addEventListener('click', (e) => {
      e.stopPropagation()
      if (suppressClick) {
        suppressClick = false
        return
      }
      if (aulaDial.mode === 'light') {
        dialEffect()
        return
      }
      aulaDial.muted = !aulaDial.muted
      revealDial()
    })
    aulaDialBtn.addEventListener(
      'wheel',
      (e) => {
        if (e.ctrlKey || !e.deltaY) return
        e.preventDefault()
        e.stopPropagation()
        dialAdjust(e.deltaY < 0 ? 1 : -1)
      },
      { passive: false }
    )
    aulaDialBtn.addEventListener('keydown', (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return
      const key = e.key.toLowerCase()
      if (!['arrowleft', 'arrowright', 'arrowup', 'arrowdown', 'm', 'enter', ' '].includes(key)) return
      e.stopPropagation()
      if (key === 'enter' || key === ' ') {
        suppressClick = false
        return
      }
      e.preventDefault()
      if (key === 'm') {
        if (!e.repeat) dialMode()
        return
      }
      dialAdjust(key === 'arrowleft' || key === 'arrowdown' ? -1 : 1)
    })

    // A renderer change must not leave the AULA hit target, timer, or
    // transient announcement over a notebook/PC layout.
    function hideAulaControls() {
      if (aulaDialBtn.hidden) return
      aulaDialBtn.hidden = true
      aulaDialStatus.hidden = true
      clearTimeout(dialTimer)
      clearTimeout(statusTimer)
      clearTimeout(modeFlashTimer)
      aulaDial.down = 0
      aulaDial.flash = 0
      dragDial = null
      suppressClick = false
    }
