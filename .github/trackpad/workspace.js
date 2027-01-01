'use strict'
register({
  id: 'trackpad',
  name: 'Trackpad Stats',
  icon: 'trackpad',
  studio: true,
  tags: 'trackpad Magic Trackpad Mac MacBook macOS touch gestures pad clicks taps swipe scroll heatmap pointer zones direction',
  init(host, paired = null) {
    const find = sel => $(sel, host)
    const action = id => byAct(host, id)
    const ranges = [
      ['1', 'Today'],
      ['7', '7D'],
      ['30', '30D'],
      ['all', 'All'],
    ]
    const views = [
      ['map', 'Heatmap', 'keymap'],
      ['clicks', 'Clicks', 'padclick'],
      ['swipes', 'Swipes', 'padswipe'],
    ]
    const graphs = [
      ['time', 'Activity', 'daily'],
      ['hour', 'By hour', 'clock'],
      ['week', 'By weekday', 'matrix'],
    ]
    const drop = (act, label, cl = '') =>
      `<button class="hit tp-drop ${cl}" data-act="${act}" aria-haspopup="menu"><span>${label}</span>${icon('down', 14, 2)}</button>`
    const prefs = paired ? {} : loadData('trackpad.view', {})
    const models = {
      macbook: { name: 'MacBook', ratio: 1.6, inset: 0.002, corner: 0.032, rows: 70 },
      magic: {
        name: 'Magic Trackpad',
        ratio: 160 / 114.9,
        inset: 0.004,
        corner: 0.063,
        depth: 0.021,
        rows: 80,
      },
    }
    let model = prefs.model === 'magic' ? 'magic' : 'macbook'
    let profile = models[model]
    let active = false,
      expanded = false,
      grid = !!prefs.grid,
      showMarks = prefs.marks !== false
    let showContours = prefs.contours === true,
      byPosition = false,
      lens = null
    let source = 'sample',
      mode = 'map',
      chart = 'time',
      span = '7',
      end = currentDay(),
      customStart = end
    let facts,
      heat,
      grain,
      zone = null,
      previewZone = null,
      brush = null,
      probe = null,
      replay = null
    let session = null,
      contact = null,
      pulse = null,
      seriesDrag = null,
      chartIndex = null
    let animation = 0,
      tick = 0,
      wheelTimer = 0
    const sources = { saved: [], imported: [], session: [] }
    const names = {
      sample: 'Sample data',
      saved: 'My gestures',
      imported: 'Imported data',
      session: 'This session',
    }
    const tools = studio.tools(
      seg(ranges, span, 'span') +
        sep +
        ib('transfers', 'Export trackpad stats', 'export') +
        ib('upload', 'Open trackpad data', 'import'),
      `<div class="tp-run flex" data-ui="Trackpad session">
        <div class="tp-session-actions flex" hidden>
          ${btn('pause', 'Pause', 'pause')}
          ${btn('square', 'End', 'finish', 'solid', 'aria-label="End session"')}
        </div>
        <div class="tp-begin flex">
          ${btn('play', 'Start session', 'start', 'solid', `aria-label="Start session" ${describe('Record gestures on this surface only')}`)}
          ${ib('down', 'Session options', 'options', 'solid', 14, 'aria-haspopup="menu"')}
        </div>
      </div>`,
      `<div class="tp-period flex">
        ${drop('period', '', 'tp-date')}${ib('left', 'Previous period', 'prev', 'sm', 16)}${ib('right', 'Next period', 'next', 'sm', 16)}
      </div><span class="tp-timer num" hidden></span>`
    )
    set(
      host,
      tools +
        `
      <div class="tp-page scroll slim grow">
        <section class="tp-main" data-ui="Trackpad map">
          <div class="tp-overview">
            <div class="tp-number">
              <div class="tp-label flex">
                <span></span>
                <button type="button" class="hit tp-chip" data-act="clear-zone" aria-label="Clear selected zone" hidden><span></span>${icon('close', 13)}</button>
              </div>
              <div class="tp-current"><strong class="tp-total num">0</strong><span class="tp-change num"></span></div>
            </div>
            <div class="tp-readouts">
              <div class="tp-read"><span></span><strong></strong></div>
              <div class="tp-read"><span></span><strong></strong></div>
            </div>
            <div class="tp-modes segment" role="group" aria-label="Trackpad visualization">
              ${views.map(([key, label, glyph], i) => `<button data-act="view" data-value="${key}" aria-pressed="${!i}" class="${i ? '' : 'selected'}" ${tip(label, String(i + 1))}>${icon(glyph, 18)}<span>${label}</span></button>`).join('')}
            </div>
          </div>
          <div class="tp-instrument">
            <canvas class="tp-deck" aria-hidden="true"></canvas>
            <div class="tp-pad" role="group" tabindex="0">
              <canvas class="tp-glass" aria-hidden="true"></canvas>
              <canvas class="tp-transition" aria-hidden="true" hidden></canvas>
              <canvas class="tp-overlay" aria-hidden="true"></canvas>
              <div class="tp-idle" hidden></div>
              <div class="tp-file-target" hidden>${icon('upload', 26)}Drop a trackpad recording</div>
            </div>
            <div class="tp-reading" hidden>
              <div class="tp-probe-main flex"><b></b><span></span></div>
              <div class="tp-probe-parts flex" hidden><span></span><i></i><span></span></div>
            </div>
            <div class="tp-playing num" hidden></div>
          </div>
          <div class="tp-under flex">
            <div class="tp-device segment" role="group" aria-label="Trackpad model">
              <button type="button" data-act="model" data-value="macbook" aria-label="MacBook" aria-keyshortcuts="ArrowLeft Home">
                <svg width="22" height="15" viewBox="0 0 22 15" fill="none" stroke="currentColor" stroke-width="1.25" aria-hidden="true">
                  <rect x="2.5" y="1.5" width="17" height="11.5" rx="1.6"/>
                  <path d="M.8 13.2h20.4M9.3 11.2h3.4" stroke-linecap="round"/>
                </svg><span>Mac<span class="tp-long">Book</span></span>
              </button>
              <button type="button" data-act="model" data-value="magic" aria-label="Magic Trackpad" aria-keyshortcuts="ArrowRight End">
                <svg width="19" height="15" viewBox="0 0 19 15" fill="none" stroke="currentColor" stroke-width="1.25" aria-hidden="true">
                  <rect x=".9" y="1.25" width="17.2" height="12.5" rx="2.3"/>
                  <path d="M2.4 11.9h14.2" stroke-width=".8" opacity=".65"/>
                </svg><span>Magic<span class="tp-product"> Trackpad</span></span>
              </button>
            </div>
            <div class="tp-scale flex" ${describe('Gestures within a 5 mm radius')}><span>0</span><canvas width="208" height="16" aria-hidden="true"></canvas><span></span></div>
            <div class="tp-options flex">
              ${ib('tune', 'Trackpad display options', 'device', 'sm', 17, 'aria-haspopup="menu"')}
              ${ib('play', 'Replay gestures', 'replay', 'sm', 16, 'aria-pressed="false"')}
              ${ib('grid', 'Show zones', 'grid', 'sm', 17, `aria-pressed="${grid}"`)}
              ${ib('expand', 'Expand trackpad', 'expand', 'sm', 17, 'aria-pressed="false"')}
            </div>
          </div>
        </section>
        <section class="tp-ranks" data-ui="Zone ranking">
          <div class="tp-head flex">
            ${drop('sort', 'Top zones')}<span class="grow"></span>${ib('info', 'How zones are counted', 'explain', 'sm', 17)}
          </div>
          <div class="tp-columns"><span>Zone</span><span class="tp-kind"></span><span>Share</span></div>
          <div class="tp-rows scroll slim"></div>
        </section>
        <section class="tp-trend" data-ui="Activity timeline">
          <div class="tp-head flex">
            ${drop('graph-menu', 'Activity')}
            <button class="hit tp-chip" data-act="clear-time" aria-label="Clear time filter" hidden><span></span>${icon('close', 13)}</button>
            <span class="grow"></span><span class="tp-peak num"></span>
            <div class="tp-picks flex" role="group" aria-label="Chart type">
              ${graphs.map(([key, label, glyph], i) => ib(glyph, label, 'graph', 'sm', 17, `data-value="${key}" aria-pressed="${!i}"`)).join('')}
            </div>
          </div>
          <div class="tp-plot">
            <canvas tabindex="0" role="group" aria-label="Activity. Use arrow keys to inspect and Enter to filter."></canvas>
            <div class="tp-bubble num" hidden></div>
          </div>
        </section>
        <section class="tp-lens" data-ui="Gesture breakdown">
          <div class="tp-head flex">
            ${drop('breakdown', 'Touch balance')}
            ${ib('info', 'About this breakdown', 'about-breakdown', 'sm', 15)}
            <span class="grow"></span>
            ${ib('left', 'Previous breakdown', 'prev-breakdown', 'sm', 15)}
            ${ib('right', 'Next breakdown', 'next-breakdown', 'sm', 15)}
          </div>
          <div class="tp-summary"></div>
        </section>
      </div>
      <input type="file" accept=".json,application/json" hidden aria-label="Open trackpad JSON">
      <div class="tp-announce" role="status" aria-live="polite"></div>`
    )
    const page = find('.tp-page'),
      instrument = find('.tp-instrument'),
      pad = find('.tp-pad')
    const surface = find('.tp-glass'),
      overlay = find('.tp-overlay'),
      reading = find('.tp-reading')
    const plot = find('.tp-plot canvas'),
      bubble = find('.tp-bubble'),
      ranking = find('.tp-rows')
    const announce = msg => {
      find('.tp-announce').textContent = msg
    }
    const recording = () => !!session && !session.paused
    function namedButton(id, glyph, name) {
      const button = action(id)
      button.setAttribute('aria-label', name)
      button.dataset.tip = name
      set(button, icon(glyph, 17))
    }

    // include data
    // include deck
    // include glass
    // include surface
    // include charts
    // include session

    function updateSource() {
      if (paired) return
      if (!active) return
      studio.context(session ? (recording() ? 'Recording' : 'Paused') : names[source], sourceMenu)
      find('.context-btn').disabled = !!session
      if (facts) updateDates()
    }
    function refresh(animate = false, keepSurface = false) {
      if (!active) return
      stopReplay()
      previewZone = null
      cancelTouch()
      markProbe(null)
      reading.hidden = bubble.hidden = true
      chartIndex = null
      facts = snapshot()
      paired?.touch(facts.map, zone == null ? null : zoneName(zone), mode)
      if (!keepSurface) heat = contactField(facts.map.events)
      updateHeader(animate)
      rankZones(animate)
      updateBreakdown(animate)
      if (keepSurface) drawOverlay()
      else drawSurface(animate)
      drawActivity(animate)
    }
    function updateDates() {
      const caption = periodText(facts.start, end)
      const shortLabel = span === 'custom' ? 'Dates' : ranges.find(item => item[0] === span)[1]
      const label = $('span', action('period')),
        context = find('.context-btn span')
      const days = fmtDate(facts.start) + (facts.start === end ? '' : ' – ' + fmtDate(end))
      for (const text of [caption, days, shortLabel]) {
        label.textContent = text
        if (
          label.scrollWidth <= label.clientWidth &&
          (!context || context.scrollWidth <= context.clientWidth)
        )
          break
      }
      action('period').setAttribute('aria-label', caption)
      action('prev').disabled = span === 'all' || facts.start <= facts.lo
      action('next').disabled = span === 'all' || end >= facts.hi
      studio.select(host, 'span', span)
    }
    function updateHeader(animate) {
      updateDates()
      const d = facts.detail,
        total = d.total,
        prev = facts.previous
      const title = mode === 'map' ? 'Gestures' : mode === 'clicks' ? 'Clicks' : 'Swipes'
      find('.tp-label > span').textContent = title
      find('.tp-kind').textContent = title
      const number = find('.tp-total'),
        text = countFmt(total)
      if (number.textContent !== text && animate)
        move(
          number,
          [
            { translate: '0 .2em', opacity: 0.28 },
            { translate: '0 0', opacity: 1 },
          ],
          235
        )
      number.textContent = text
      const diff = prev ? Math.round(((total - prev) / prev) * 1000) / 10 : 0
      const change = find('.tp-change')
      change.textContent = prev ? (diff > 0 ? '+' : '') + diff + '%' : ''
      change.dataset.tip = prev ? `${countFmt(prev)} in the previous period` : ''
      const labels =
        mode === 'map'
          ? [
              ['Clicks', d.clicks],
              ['Swipes', d.swipes],
            ]
          : mode === 'clicks'
            ? [
                ['Primary', d.clicks - d.right],
                ['Secondary', d.right],
              ]
            : [
                ['Up + down', d.angles[0] + d.angles[4]],
                ['Left + right', d.angles[2] + d.angles[6]],
              ]
      $$('.tp-read', host).forEach((el, i) => {
        $('span', el).textContent = labels[i][0]
        $('strong', el).textContent = countFmt(labels[i][1])
      })
      studio.select(host, 'view', mode)
      find('.tp-scale span:last-child').textContent = short(heat.peak)
      studio.select(host, 'model', model)
      pad.setAttribute(
        'aria-label',
        profile.name +
          ' ' +
          (mode === 'map' ? 'heatmap' : title.toLowerCase()) +
          '. Hold to inspect a spot, or use arrow keys to explore and Enter to select a zone.'
      )
      action('clear-zone').hidden = zone == null
      if (zone != null) $('span', action('clear-zone')).textContent = zoneName(zone)
      action('replay').disabled = !total || !!session
      const idle = find('.tp-idle')
      idle.hidden = !!contact || (!!facts.map.total && !session?.paused)
      idle.textContent = session?.paused
        ? 'Session paused'
        : session
          ? 'Click or swipe here'
          : mode === 'clicks'
            ? 'No clicks in this range'
            : mode === 'swipes'
              ? 'No swipes in this range'
              : 'No gestures in this range'
      studio.press(action('grid'), grid)
      action('grid').dataset.tip = grid ? 'Hide zones' : 'Show zones'
      action('grid').setAttribute('aria-label', action('grid').dataset.tip)
      studio.select(host, 'graph', chart)
      $('span', action('graph-menu')).textContent = graphs.find(item => item[0] === chart)[1]
      action('clear-time').hidden = !brush
      if (brush) {
        const { label } = facts.series
        $('span', action('clear-time')).textContent =
          label(brush[0]) + (brush[0] === brush[1] ? '' : ' – ' + label(brush[1]))
      }
      find('.tp-peak').textContent =
        !brush && facts.series.max
          ? 'Peak · ' + facts.series.label(facts.series.peak) + '  ' + short(facts.series.max)
          : ''
    }
    function setRange(value, to = bounds()[1]) {
      if (session) return
      brush = null
      span = value
      end = to
      refresh(true)
    }
    function shiftDate(dir) {
      if (session || action(dir > 0 ? 'next' : 'prev').disabled) return
      const n = facts.series.days
      const target = clamp(dayAt(end, n * dir), dayAt(facts.lo, n - 1), facts.hi)
      if (span === 'custom') customStart = dayAt(target, 1 - n)
      setRange(span, target)
    }
    function datesDialog() {
      const input = (label, key, value) =>
        `<label>${label}<input class="field" type="date" name="${key}" min="${dateKey(facts.lo)}" max="${dateKey(facts.hi)}" value="${dateKey(value)}" required></label>`
      dialog({
        title: 'Date range',
        accept: 'Apply',
        body: `<div class="fields">${input('From', 'start', Math.max(facts.start, facts.lo))}${input('To', 'end', end)}<div class="error" role="alert"></div></div>`,
        submit(data, el) {
          const a = parseDay(data.start),
            b = parseDay(data.end)
          if (!(a <= b && a >= facts.lo && b <= facts.hi)) {
            $('.error', el).textContent = 'Choose a start date on or before the end date.'
            return false
          }
          customStart = a
          setRange('custom', b)
        },
      })
    }
    function view(value) {
      if (mode === value) return
      mode = value
      lens = null
      refresh(true)
    }
    function graph(value) {
      const keepSurface = !brush
      chart = value
      brush = null
      refresh(true, keepSurface)
    }
    function toggleLayer(key) {
      if (key === 'grid') grid = !grid
      if (key === 'marks') showMarks = !showMarks
      if (key === 'contours') showContours = !showContours
      saveDisplay()
      updateHeader(false)
      drawSurface(key !== 'grid')
    }
    function saveDisplay() {
      if (paired) return
      saveData('trackpad.view', { model, grid, marks: showMarks, contours: showContours })
    }
    find('.tp-device').onkeydown = event => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return
      event.preventDefault()
      event.stopPropagation()
      selectModel(['ArrowLeft', 'Home'].includes(event.key) ? 'macbook' : 'magic')
      find('.tp-device [aria-pressed="true"]').focus()
    }
    function deviceMenu(button) {
      menu(
        button,
        [
          profile.name,
          rowItem('padclick', 'Gesture marks', () => toggleLayer('marks'), { active: showMarks }),
          rowItem('ridge', 'Density contours', () => toggleLayer('contours'), { active: showContours }),
          rowItem('grid', 'Zone grid', () => toggleLayer('grid'), { active: grid }),
          null,
          rowItem('info', 'Reading the map', explain),
          ...(studio.canOpen('keyboard') && !session
            ? [null, rowItem('keystats', 'Keyboard Stats', () => workspace('keyboard'))]
            : []),
        ],
        { width: 218 }
      )
    }
    function explain() {
      dialog({
        title: 'Reading the map',
        body: `<div class="tp-guide">
        <p>Brighter areas saw more gestures. Hover or touch and hold to count gestures within 5 mm on the illustrated surface. Each gesture counts once per spot. The scale runs from zero to the busiest spot.</p>
        <p>On a busy heatmap, dots show where you click and short lines follow the angle of your swipes. Switch to Clicks to see primary dots and secondary rings. Nearby clicks share a mark.</p>
        <p>Swipes shows individual paths from the first dot to the arrowhead. Busy areas show a sample of the paths. All gestures contribute to the shading.</p>
        <p>Each gesture belongs to the zone where it started. Select a zone to see its activity. Drag across the chart to narrow the time range.</p>
        <p>Browser sessions cover this surface only. Open a Mac recording to see physical contact positions.</p></div>`,
        accept: 'Done',
        actions: '<button class="btn solid" data-dismiss>Done</button>',
      })
    }
    function sortZones(button) {
      menu(
        button,
        [
          ['Top zones', false],
          ['By position', true],
        ].map(([label, order]) =>
          rowItem(
            order ? 'grid' : 'daily',
            label,
            () => {
              byPosition = order
              rankZones(true)
            },
            { active: byPosition === order }
          )
        )
      )
    }
    function resize() {
      if (!active || !facts) return
      cancelTouch()
      markProbe(null)
      reading.hidden = bubble.hidden = true
      updateDates()
      drawSurface()
      drawActivity(false)
    }
    const observer = new ResizeObserver(resize)
    studio.events(host, {
      view: (_, v) => view(v),
      graph: (_, v) => graph(v),
      span: (_, v) => setRange(v),
      'graph-menu': button =>
        menu(
          button,
          graphs.map(([k, label, glyph]) => rowItem(glyph, label, () => graph(k), { active: chart === k }))
        ),
      period: button =>
        menu(button, [
          ...ranges.map(([k, label]) => rowItem('', label, () => setRange(k), { active: span === k })),
          null,
          rowItem('calendar', 'Custom range', datesDialog, { active: span === 'custom' }),
        ]),
      prev: () => shiftDate(-1),
      next: () => shiftDate(1),
      'clear-zone': () => selectZone(null),
      'clear-time': () => {
        brush = null
        refresh(true)
      },
      sort: sortZones,
      breakdown: breakdownMenu,
      'prev-breakdown': () => cycleBreakdown(-1),
      'next-breakdown': () => cycleBreakdown(1),
      'about-breakdown': explainBreakdown,
      grid: () => toggleLayer('grid'),
      device: deviceMenu,
      model: (_, v) => selectModel(v),
      explain,
      replay: playGestures,
      expand: toggleExpanded,
      start: startSession,
      pause: togglePause,
      finish: endSession,
      options: sessionMenu,
      export: exportMenu,
      import: openData,
    })
    function key(e, k, mod) {
      if (mod || e.altKey || e.shiftKey) return
      if (k === 'escape') {
        if (replay) stopReplay()
        else if (recording()) togglePause()
        else if (zone != null) selectZone(null)
        else if (brush) {
          brush = null
          refresh(true)
        } else if (expanded) toggleExpanded()
        else return
      } else if (['1', '2', '3'].includes(k)) view(views[+k - 1][0])
      else if (k === 'g') toggleLayer('grid')
      else if (k === 'f') toggleExpanded()
      else if (k === 'r') playGestures()
      else if (k === 'arrowleft' || k === 'arrowright') shiftDate(k === 'arrowleft' ? -1 : 1)
      else return
      e.preventDefault()
    }
    const commands = () => [
      ...(session
        ? [
            rowItem(
              recording() ? 'pause' : 'play',
              recording() ? 'Pause session' : 'Resume session',
              togglePause
            ),
            rowItem('square', 'End session', endSession),
          ]
        : [
            rowItem('play', 'Start trackpad session', startSession),
            rowItem('upload', 'Open trackpad data', openData),
            rowItem('trackpad', 'Record on a Mac', macRecorder),
          ]),
      ...views.map(([k, label, glyph]) => rowItem(glyph, label + ' view', () => view(k))),
      ...Object.entries(models).map(([v, { name }]) =>
        rowItem('trackpad', name, () => selectModel(v), { active: model === v })
      ),
      rowItem('grid', grid ? 'Hide zones' : 'Show zones', () => toggleLayer('grid')),
      rowItem('expand', expanded ? 'Collapse trackpad' : 'Expand trackpad', toggleExpanded),
      rowItem('info', 'Reading the trackpad map', explain),
    ]
    legendPaint()
    return {
      paired: paired && {
        range: setRange, clear: () => selectZone(null), view, playGestures,
        start: startSession, pause: togglePause, end: endSession, running: recording, open: () => !!session,
        reload() { if (!session) sources.saved = savedGestures() },
        source: useSource,
      },
      enter() {
        active = true
        observer.observe(instrument)
        observer.observe(plot)
        window.addEventListener('blur', suspend)
        document.addEventListener('visibilitychange', onVisibility)
        if (source === 'sample' && span !== 'custom' && facts?.hi !== currentDay()) end = currentDay()
        refresh()
      },
      leave() {
        suspend()
        active = false
        forgetDrop()
        observer.disconnect()
        window.removeEventListener('blur', suspend)
        document.removeEventListener('visibilitychange', onVisibility)
        cancelAnimationFrame(animation)
        cancelAnimationFrame(plotFrame)
        stopTransition()
        endChange()
        pulse = null
        seriesDrag = null
        stopReplay()
      },
      bar: updateSource,
      resize,
      key,
      commands,
      replay: playGestures,
      keys: [
        ['Trackpad view', '1 – 3'],
        ['Show zones', 'G'],
        ['Expand trackpad', 'F'],
        ['Replay gestures', 'R'],
        ['Previous or next period', '← →'],
        ['Pause or clear selection', 'Esc'],
      ],
      sources: {
        'Trackpad map': [
          contactField,
          drawDeck,
          paintKeys,
          magicBase,
          exportImage,
          housing,
          paintPad,
          drawSensors,
          traceInk,
          swipeMarks,
          clickMarks,
          drawOverlay,
          playGestures,
        ],
        'Zone ranking': [zoneOf, summarize, rankZones, selectZone],
        'Gesture breakdown': [bearing, updateBreakdown, fingerprint, balance, compass],
        'Activity timeline': [
          timeSeries,
          activityLayout,
          activityAxes,
          drawActivity,
          paintActivity,
          plotFocus,
        ],
        'Trackpad session': [startSession, pointerDown, pointerUp, wheel, addGesture, parseData],
      },
    }
  },
})
