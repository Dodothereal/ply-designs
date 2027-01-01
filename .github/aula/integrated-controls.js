    DRAW['aula-light'] =
      'M12 2.75v2.5m0 13.5v2.5M2.75 12h2.5m13.5 0h2.5M5.45 5.45l1.77 1.77m9.56 9.56 1.77 1.77m0-13.1-1.77 1.77m-9.56 9.56-1.77 1.77M12 7.7a4.3 4.3 0 1 1 0 8.6 4.3 4.3 0 0 1 0-8.6Z'
    DRAW['aula-volume'] = 'M3 9h4l5-4v14l-5-4H3ZM15.5 8.5a5 5 0 0 1 0 7m3-10a9 9 0 0 1 0 13'
    // The left segment returns to the last configurable board. A PC user
    // keeps their Windows / Linux choice when switching to and from the F99.
    const hardware = $k('.kd-device')
    hardware.addEventListener('keydown', (e) => {
      if (session || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return
      e.preventDefault()
      const target = hardware.querySelector(
        e.key === 'Home' || e.key === 'ArrowLeft' ? '[data-value=standard]' : '[data-value=aula]'
      )
      target.focus({ preventScroll: true })
      target.click()
    })
    function updateDeviceLabel() {
      const model = isAula() ? 'AULA F99 Pro' : apple ? 'Mac' : 'PC'
      const label = isAula() ? 'US ANSI' : legends[layout]
      setDrop('layout', $k('.kd-under').clientWidth < 506 ? label.slice(0, 2) : label)
      $a('layout').setAttribute('aria-label', 'Keyboard model and layout: ' + model + ', ' + label)
    }
    function updateDeviceControls() {
      updateDeviceLabel()
      const standard = $a('device')
      setText($('span', standard), standardPref.apple ? 'Mac' : 'PC')
      studio.select(host, 'device', device)
      for (const button of all('[data-act=device]')) {
        button.disabled = !!session
        button.tabIndex = button.dataset.value === device ? 0 : -1
      }
      hardware.dataset.tip = session ? 'Finish the session to switch keyboards' : ''
      board.setAttribute(
        'aria-label',
        (isAula() ? 'AULA F99 Pro keyboard' : 'Keyboard') +
          ' heatmap. Use arrow keys to explore and Enter to select.'
      )
      const b = $a('numpad')
      if (isAula() && b.dataset.hardwareGlyph !== 'aula') {
        b.innerHTML = icon('aula-light', 18)
        b.dataset.hardwareGlyph = 'aula'
      } else if (!isAula() && b.dataset.hardwareGlyph === 'aula') {
        b.innerHTML = icon('numpad', 18)
        delete b.dataset.hardwareGlyph
      }
      studio.press(b, isAula() ? !!aulaDial.light : extension)
      helpMotion(b, isAula() ? 'Toggle simulated backlight' : extension ? 'Hide number pad' : 'Show number pad')
    }
    function changeDevice(next, desiredApple = standardPref.apple) {
      // Device changes are a presentation operation, not a way of editing
      // any data or abandoning an in-progress typing session.
      if (session) return
      if (next === 'standard' && !isAula()) {
        if (apple !== desiredApple) changeLayout({ apple: desiredApple })
        return
      }
      if (next === device) return
      if (isAula()) hideAulaControls()
      else {
        standardPref = { layout, apple, extension }
        standardView = view
      }
      device = next
      if (isAula()) {
        layout = 'us'
        apple = false
        extension = true
        view = 'map'
      } else {
        layout = standardPref.layout
        apple = desiredApple
        extension = standardPref.extension
        view = standardView
      }
      // Never interpolate two incompatible topologies. Settle the newly
      // selected model at its real geometry, retaining the native transitions
      // for changes of view, data, keyboard locale or optional number pad.
      exchange = null
      boardTween = null
      painted.clear()
      fieldGeometry.clear()
      hotParts.clear()
      pressEffects.clear()
      arcSeeds.clear()
      arcGoal.clear()
      readings.clear()
      displayMix = 0
      displayWant = null
      activePointer = null
      boardFocus = null
      camera = { r: +(view === 'relief'), q: +isChords(), extent: +extension }
      caps = getLayout()
      persistKeyboardOptions()
      clearFocus()
      resetFilter()
      $k('.kd-instrument').scrollLeft = 0
      refresh(0, 'device')
      resize()
      if (!still)
        move(
          boardCanvas,
          [
            { opacity: 0.72, transform: 'translateY(3px) scale(.989)' },
            { opacity: 1, transform: 'none' },
          ],
          220,
          ease,
          0,
          'hardware'
        )
      announce(
        isAula()
          ? 'AULA F99 Pro · ANSI US · top-down heatmap'
          : (apple ? 'Mac' : 'Windows / Linux') + ' · ' + legends[layout]
      )
    }

    function layoutMenu(el) {
      menu(
        el,
        [
          'Keyboard model',
          rowItem('', 'Mac', () => changeDevice('standard', true), {
            active: !isAula() && apple,
            disabled: !!session,
          }),
          rowItem('', 'AULA F99 Pro', () => changeDevice('aula'), { active: isAula(), disabled: !!session }),
          rowItem('', 'Windows / Linux', () => changeDevice('standard', false), {
            active: !isAula() && !apple,
            disabled: !!session,
          }),
          null,
          ...(isAula()
            ? [
                'ANSI US · White Black Grey',
                rowItem('aula-light', 'Backlight', dialLight, { active: !!aulaDial.light }),
              ]
            : [
                'Key legends',
                ...Object.keys(legends).map((k) =>
                  rowItem('', legends[k], () => changeLayout({ layout: k }), { active: k === layout })
                ),
                null,
                rowItem('numpad', 'Number pad', () => changeLayout({ extension: !extension }), {
                  active: extension,
                }),
              ]),
          ...(studio.canOpen('trackpad') && !session
            ? [null, rowItem('trackpad', 'Trackpad Stats', () => workspace('trackpad'))]
            : []),
        ],
        { width: 224 }
      )
    }
