    function zoneGlyph(z) {
      return `<svg width="32" height="24" viewBox="0 0 32 24" fill="none" aria-hidden="true">
        <rect x="1" y="1" width="30" height="22" rx="4" fill="#222" stroke="#525252"/>
        ${zones.map((_, i) => `<rect x="${4 + (i % 3) * 8.4}" y="${4 + Math.floor(i / 3) * 5.7}" width="7" height="4.65" rx="1.25" fill="${i === z ? '#e5e5e5' : '#3b3b3b'}"/>`).join('')}
      </svg>`
    }
    const zoneButtons = zones.map((name, i) => {
      const button = document.createElement('button')
      button.type = 'button'
      button.className = 'tp-line'
      button.dataset.keyed = i
      set(
        button,
        `<span class="tp-place flex">${zoneGlyph(i)}<span>${name}</span></span><i><i></i></i><span class="num"></span><span class="num"></span>`
      )
      const preview = z => {
        if (session) return
        previewZone = z
        drawOverlay()
      }
      button.onclick = () => selectZone(i)
      button.onpointerenter = e => {
        if (e.pointerType === 'mouse') preview(i)
      }
      button.onpointerleave = () => preview(null)
      button.onfocus = () => {
        if (button.matches(':focus-visible')) preview(i)
      }
      button.onblur = () => preview(null)
      return button
    })
    function rankZones(animate) {
      const { n, total } = facts.map
      const peak = Math.max(1, ...n)
      const order = zones.map((_, i) => i)
      if (!byPosition) order.sort((a, b) => n[b] - n[a])
      $('span', action('sort')).textContent = byPosition ? 'By position' : 'Top zones'
      const old = animate ? positionMap(ranking) : null
      const focused = document.activeElement
      for (const [pos, z] of order.entries()) {
        const button = zoneButtons[z]
        const amount = n[z]
        button.disabled = !!session
        const share = percent(amount, total)
        button.setAttribute('aria-label', `${zones[z]}, ${countFmt(amount)}, ${share}`)
        studio.press(button, zone === z)
        button.style.setProperty('--share', amount / peak)
        button.children[2].textContent = countFmt(amount)
        button.lastChild.textContent = share
        if (ranking.children[pos] !== button) ranking.insertBefore(button, ranking.children[pos] || null)
      }
      if (zoneButtons.includes(focused) && focused !== document.activeElement)
        focused.focus({ preventScroll: true })
      if (old) reorder(ranking, old, 340)
    }

    // Radial divisions use the same zero and maximum for all eight bearings.
    // Fractionally lit end marks preserve small nonzero values.
    function compass(angles) {
      const peak = Math.max(1, ...angles)
      const ticks = Array.from(
        { length: 96 },
        (_, i) =>
          `<path d="M0 -63v${i % 12 ? (i % 6 ? 2.3 : 4) : 5}" transform="rotate(${i * 3.75})" stroke="${i % 12 ? '#525252' : '#aaa'}"/>`
      )
      const spokes = angles.map((n, i) => {
        const strength = n / peak
        const title = directions[i] + ' · ' + countFmt(n)
        const arcs = Array.from({ length: 11 }, (_, j) => {
          const r = 13 + j * 4.06
          const x = r * 0.302,
            y = r * 0.9533
          const v = clamp(strength * 11 - j)
          const light = Math.round(48 + v * (140 + j * 6))
          return `<path d="M${-x} ${-y}A${r} ${r} 0 0 1 ${x} ${-y}" stroke="rgb(${light},${light},${light})"/>`
        })
        return `<g transform="rotate(${45 * i})" ${describe(title)}>
          <title>${title}</title>
          <path d="M-25 -60H25L0 0Z" fill="transparent"/>
          <g stroke-width="2.1">${arcs.join('')}</g>
          <path d="M0 -67v-10m-3.5 3.5L0 -77l3.5 3.5" stroke="${i % 2 ? '#737373' : '#ccc'}" stroke-width="1.25"/>
        </g>`
      })
      return `<svg class="tp-compass" viewBox="-80 -80 160 160" fill="none" stroke-linecap="round" stroke-linejoin="round" role="img"
        aria-label="${angles.map((n, i) => directions[i] + ' ' + n).join(', ')}">
        <circle r="7" stroke="#505050"/><circle r="2.5" fill="#ddd"/>
        ${ticks.join('')}${spokes.join('')}
      </svg>`
    }

    // Stylized ridges, drawn from fixed curves. Only their illumination
    // uses data, specifically the half where each gesture began.
    function fingerprint(right, strength) {
      const curves = [
        'M18 15C34 1 61 -2 79 13',
        'M9 33C19 7 59 -2 82 20Q89 27 92 37',
        'M5 56C6 18 42 4 67 16C84 24 90 38 91 55',
        'M4 75C12 58 4 39 23 24C35 14 53 12 68 21',
        'M73 25C91 41 82 58 95 76',
        'M7 82C18 62 8 45 26 28C39 16 60 17 73 31Q81 40 82 57Q83 72 94 82',
        'M9 88C26 63 13 48 30 32C42 21 62 23 72 38C82 53 70 66 92 89',
        'M11 94C31 71 18 52 33 36C43 26 59 27 68 40C76 53 66 72 90 94',
        'M15 99C28 82 28 71 29 56C31 31 56 26 65 44C72 57 62 73 87 99',
        'M18 104C23 97 29 91 31 81',
        'M33 74C35 64 31 54 39 45C45 38 56 38 60 47C67 60 59 76 83 103',
        'M22 108C39 90 38 75 39 58C40 45 51 41 56 49C61 57 54 80 80 107',
        'M26 112C45 91 42 75 44 58C45 49 51 47 52 57C54 70 51 85 76 111',
        'M47 58C47 77 48 95 71 115',
        'M47 84C45 94 40 105 30 115',
        'M48 91C45 102 39 110 35 118',
        'M49 99C47 106 45 110 39 119',
        'M51 97C55 106 59 111 67 118',
        'M51 105C54 111 58 116 62 120',
        'M50 110C49 114 47 118 45 121',
        'M51 115L56 121',
      ]
      const ink = Math.round(93 + 151 * Math.sqrt(strength))
      const id = 'tp-ink-' + (right ? 'r' : 'l')
      return `<svg viewBox="-4 -4 108 136" fill="none" stroke-width="1.96" stroke-linecap="round" aria-hidden="true">
        <defs><linearGradient id="${id}" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0" stop-color="rgb(${ink},${ink},${ink})"/>
          <stop offset="${0.16 + strength * 0.5}" stop-color="rgb(${ink},${ink},${ink})"/>
          <stop offset="1" stop-color="#484848"/>
        </linearGradient></defs>
        <g transform="${right ? 'translate(100,0) scale(-1 1)' : ''} rotate(-12,50,62)" stroke="url(#${id})">
          <path d="${curves.join('')}"/>
        </g>
      </svg>`
    }
    function balance(share, labels, counts, types) {
      const summary = find('.tp-summary')
      const total = counts[0] + counts[1]
      const visual = (side, i) => {
        const percent = total
          ? ((i ? 1000 - Math.round(share * 1000) : Math.round(share * 1000)) / 10).toFixed(1) + '%'
          : '—'
        const strength = total ? counts[i] / total : 0
        const caption = `<span class="tp-ratio"><strong>${percent}</strong>${labels[i]}</span>`
        const image = types ? clickPrint(i, strength) : fingerprint(i, strength)
        const attrs = types
          ? ''
          : `aria-pressed="${zone === side}" data-side="${side}" ${session ? 'disabled' : ''}`
        const tag = types ? 'div' : 'button'
        return `<${tag} class="tp-half" ${attrs} ${describe(countFmt(counts[i]) + ' ' + (types ? 'clicks' : (counts[i] === 1 ? 'gesture' : 'gestures') + ' on the ' + side))}>
          ${caption}${image}
        </${tag}>`
      }
      set(
        summary,
        `<div class="tp-balances">${visual('left', 0)}${visual('right', 1)}</div>
        <div class="tp-divider" style="--pct:${share * 100}%"><i></i><i></i></div>`
      )
      for (const b of $$('[data-side]', summary)) {
        const side = b.dataset.side
        const preview = v => {
          if (session) return
          previewZone = v
          drawOverlay()
        }
        b.onpointerenter = e => {
          if (e.pointerType === 'mouse') preview(side)
        }
        b.onpointerleave = b.onblur = () => preview(null)
        b.onfocus = () => {
          if (b.matches(':focus-visible')) preview(side)
        }
        b.onclick = () => selectZone(side)
      }
    }
    function clickPrint(secondary, strength) {
      const dots = []
      for (let j = 0; j <= 12; j++)
        for (let i = 0; i < 11; i++) {
          const x = i - 5,
            y = j - 6
          const d = Math.hypot(x * 0.94, y * 0.815)
          if (d > 5.04) continue
          const v = clamp(1.11 - d / 4.98)
          const radius = 1.5 + v * 1.72
          const alpha = 0.09 + v * (0.47 + 0.43 * Math.sqrt(strength))
          dots.push(`<circle cx="${x * 8.6 + 50}" cy="${y * 8.6 + 62}" r="${radius}" opacity="${alpha}"/>`)
        }
      return `<svg viewBox="0 0 100 124" aria-hidden="true" fill="${secondary ? 'none' : '#fff'}" stroke="${secondary ? '#fff' : 'none'}" stroke-width="1.45">${dots.join('')}</svg>`
    }
    const breakdowns = {
      balance: [
        'Touch balance',
        'trackpad',
        'Each gesture counts once, on the half where it started. Select either side to filter the activity and totals. The line art represents the two halves of the glass.',
      ],
      direction: [
        'Swipe direction',
        'padswipe',
        'Directions run from the first point of each swipe to its last. The longest set of lines marks the busiest direction. The diagonal share includes all four corners.',
      ],
      types: [
        'Click types',
        'padclick',
        'Filled dots indicate primary clicks. Rings indicate secondary clicks. The percentages include only clicks in the selected area and time range.',
      ],
    }
    const lensOptions = () =>
      mode === 'clicks'
        ? ['types', 'balance']
        : mode === 'swipes'
          ? ['direction', 'balance']
          : ['balance', 'direction', 'types']
    const currentLens = () => lens ?? lensOptions()[0]
    function chooseBreakdown(value) {
      lens = value
      updateBreakdown(true)
    }
    function cycleBreakdown(dir) {
      const options = lensOptions()
      chooseBreakdown(options[(options.indexOf(currentLens()) + dir + options.length) % options.length])
    }
    function breakdownMenu(button) {
      menu(
        button,
        lensOptions().map(k =>
          rowItem(breakdowns[k][1], breakdowns[k][0], () => chooseBreakdown(k), {
            active: currentLens() === k,
          })
        )
      )
    }
    function explainBreakdown() {
      const [title, , desc] = breakdowns[currentLens()]
      dialog({
        title,
        body: `<div class="tp-guide"><p>${desc}</p></div>`,
        actions: '<button class="btn solid" data-dismiss>Done</button>',
      })
    }
    function updateBreakdown(animate) {
      const key = currentLens()
      const d = key === 'balance' && typeof zone === 'string' ? facts.map : facts.detail
      const summary = find('.tp-summary')
      const focused = summary.contains(document.activeElement) ? document.activeElement?.dataset.side : null
      $('span', action('breakdown')).textContent = breakdowns[key][0]
      summary.dataset.lens = key
      if (key === 'direction') {
        const a = d.angles
        const values = [
          ['Up', a[0]],
          ['Down', a[4]],
          ['Left', a[6]],
          ['Right', a[2]],
          ['Diagonal', a[1] + a[3] + a[5] + a[7]],
        ]
        set(
          summary,
          `${compass(a)}
          <div class="tp-stats">${values.map(([name, n]) => `<div class="tp-stat flex" ${describe(countFmt(n) + ' ' + (n === 1 ? 'swipe' : 'swipes'))}><span>${name}</span><strong class="num">${percent(n, d.swipes)}</strong></div>`).join('')}</div>`
        )
      } else {
        const types = key === 'types'
        const left = types
          ? d.clicks - d.right
          : d.events.reduce((sum, e) => sum + (halfOf(e.p[0]) === 'left' ? 1 : 0), 0)
        const total = types ? d.clicks : d.total
        balance(
          total ? left / total : 0.5,
          types ? ['Primary', 'Secondary'] : ['Left', 'Right'],
          [left, total - left],
          types
        )
      }
      if (focused) $(`[data-side="${focused}"]`, summary)?.focus({ preventScroll: true })
      if (animate)
        move(
          summary,
          [
            { opacity: 0.42, translate: '0 3px' },
            { opacity: 1, translate: '0 0' },
          ],
          280,
          ease
        )
    }

    // The full period stays in view while brushing. Only the map, totals
    // and columns inside the selected window use the filtered rows.
    let plotBox, plotFrame
    function activityLayout(w, h) {
      const { bins, matrix, hourly, days, max } = facts.series
      // Leave space for a thousands suffix even on a narrow phone.
      const x0 = w < 470 && max < 1000 ? 29 : 39,
        y0 = 11,
        width = Math.max(1, w - x0 - 3),
        height = Math.max(8, h - y0 - 28)
      const dx = width / (matrix ? 24 : bins.length),
        dy = height / 7
      const bw = Math.max(0.55, dx - Math.min(4, dx * 0.27))
      // When there is a middle tick, both marks should count whole gestures.
      const increment = max < 20 ? 2 : max < 100 ? 10 : 10 ** Math.floor(Math.log10(max)) / 2
      const ceiling = max < 2 ? 1 : Math.ceil(max / increment) * increment
      const bars = bins.map((n, i) => {
        const x = x0 + (matrix ? i % 24 : i) * dx + (dx - bw) / 2
        const heightPx = matrix ? Math.max(1, dy - 3) : Math.max(1.5, (n / ceiling) * height)
        const y = matrix ? y0 + Math.floor(i / 24) * dy + 1.5 : y0 + height - heightPx
        const level = matrix
          ? n
            ? 56 + 179 * (n / max) ** 0.53
            : 39
          : n
            ? 99 + 125 * (n / ceiling) ** 0.53
            : 54
        return [x, y, bw, heightPx, level]
      })
      const hours = matrix || hourly || days === 1
      const count = hours ? 24 : days
      const step = hours
        ? width < 410
          ? 6
          : width < 680
            ? 4
            : 3
        : Math.ceil(days / Math.max(3, Math.floor(width / 58)))
      const labels = []
      for (let i = 0; i < count; i += step) {
        const date = dayAt(facts.start, i)
        const text = hours
          ? pad2(i) + ':00'
          : days <= 7
            ? fmtDate(date, { weekday: 'short' }) + ' ' + new Date(date).getDate()
            : fmtDate(date)
        labels.push({ text, x: x0 + (width * (i + 0.5)) / count })
      }
      return { x0, y0, width, height, dx, dy, matrix, days, hours, labels, bars, ceiling }
    }
    function activityAxes(ctx, m) {
      const { x0, y0, width, height, matrix, days, hours, labels, dy, ceiling } = m
      const bottom = y0 + height
      const labelEnd = x0 - (x0 < 39 ? 7 : 9)
      ctx.font = `440 ${width < 440 ? 10 : 11.5}px Geist, sans-serif`
      ctx.textBaseline = 'middle'
      ctx.textAlign = 'right'
      ctx.fillStyle = '#a1a1a1'
      ctx.lineWidth = 1
      if (matrix) {
        ;['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].forEach((label, i) =>
          ctx.fillText(label, labelEnd, y0 + dy * (i + 0.5), labelEnd - 1)
        )
      } else {
        ctx.setLineDash([2, 3])
        ctx.strokeStyle = '#ffffff1a'
        ctx.beginPath()
        for (const fraction of [0, 0.5, 1]) {
          if (fraction === 0.5 && (height < 76 || ceiling <= 2)) continue
          const y = bottom - fraction * height
          ctx.moveTo(x0, y)
          ctx.lineTo(x0 + width, y)
          ctx.fillText(short(ceiling * fraction), labelEnd, y, labelEnd - 1)
        }
        ctx.stroke()
        ctx.setLineDash([])
        ctx.lineWidth = 0.8
        ctx.strokeStyle = '#ffffff16'
        ctx.beginPath()
        const rules = hours
          ? labels.map(l => l.x)
          : days <= 10
            ? Array.from({ length: days - 1 }, (_, i) => x0 + (width * (i + 1)) / days)
            : []
        for (const x of rules) {
          ctx.moveTo(x, y0)
          ctx.lineTo(x, bottom + 3)
        }
        ctx.stroke()
      }
      ctx.textAlign = 'center'
      let last = -10
      for (const { text, x } of labels) {
        const size = ctx.measureText(text).width
        const cx = clamp(x, x0 - size * 0.23, x0 + width - size / 2)
        if (cx - size / 2 <= last + 6) continue
        ctx.fillText(text, cx, bottom + 18)
        last = cx + size / 2
      }
    }
    function paintActivity(from, progress = 1) {
      if (!active || !plotBox) return
      const dims = sizeCanvas(plot)
      if (!dims) return
      const [ctx] = dims
      const { matrix, x0, y0, width, height, dx, dy, bars } = plotBox
      if (from) {
        ctx.globalAlpha = 1 - progress
        activityAxes(ctx, from)
        ctx.globalAlpha = progress
      }
      activityAxes(ctx, plotBox)
      ctx.globalAlpha = 1
      if (chartIndex != null) {
        const x = x0 + (matrix ? chartIndex % 24 : chartIndex) * dx
        ctx.fillStyle = '#ffffff0a'
        ctx.fillRect(x, y0, dx, height)
        if (matrix) ctx.fillRect(x0, y0 + Math.floor(chartIndex / 24) * dy, width, dy)
        else {
          ctx.fillStyle = '#ffffff58'
          ctx.fillRect(x + dx / 2 - 0.5, y0, 1, height)
        }
      }
      const range = seriesDrag
        ? [Math.min(seriesDrag.from, seriesDrag.to), Math.max(seriesDrag.from, seriesDrag.to)]
        : brush
      for (let i = 0; i < bars.length; i++) {
        const selected = !range || (i >= range[0] && i <= range[1])
        ctx.globalAlpha = selected ? 1 : 0.25
        let box = bars[i]
        if (from) {
          const a = from.bars[Math.floor(((i + 0.5) * from.bars.length) / bars.length)]
          const delay = (i * 0.098) / bars.length
          const t = clamp((progress - delay) / (1 - delay))
          const u = t * t * (6 + t * (3 * t - 8))
          box = box.map((v, k) => mix(a[k], v, u))
        }
        const [x, y, w, h, tint] = box
        const level = chartIndex === i ? 250 : Math.round(tint)
        ctx.fillStyle = `rgb(${level},${level},${level})`
        const r = Math.min(w / 3.1, h * 0.5, 3)
        rounded(ctx, x, y, w, h, r)
        ctx.fill()
        if (!matrix && h > 3) {
          ctx.fillStyle = `rgba(250,250,250,${0.55 * progress})`
          rounded(ctx, x, y, w, Math.min(1.65, h), r * 0.4)
          ctx.fill()
        }
      }
      ctx.globalAlpha = 1
      if (range) {
        ctx.fillStyle = '#ffffff0e'
        ctx.strokeStyle = '#edededb3'
        ctx.lineWidth = 1
        let start = range[0]
        while (start <= range[1]) {
          const end = matrix ? Math.min(range[1], start - (start % 24) + 23) : range[1]
          const x = x0 + (matrix ? start % 24 : start) * dx
          const y = matrix ? y0 + Math.floor(start / 24) * dy : y0
          const w = (end - start + 1) * dx
          rounded(ctx, x - 1, y - 1, w + 2, (matrix ? dy : height) + 2, Math.min(5, w * 0.25))
          ctx.fill()
          ctx.stroke()
          start = end + 1
        }
      }
    }
    function drawActivity(animate = false) {
      cancelAnimationFrame(plotFrame)
      if (plot.clientWidth < 10 || plot.clientHeight < 20) return
      const from = plotBox
      plotBox = activityLayout(plot.clientWidth, plot.clientHeight)
      if (!from || !animate || still || !pace || session) return paintActivity()
      const start = performance.now()
      function draw(t) {
        if (!active) return
        const progress = clamp((t - start) / (380 * pace))
        if (progress === 1) return paintActivity()
        paintActivity(from, progress)
        plotFrame = requestAnimationFrame(draw)
      }
      draw(start)
    }
    function plotAt(e) {
      const { x0, y0, dx, dy } = plotBox,
        r = plot.getBoundingClientRect()
      const x = Math.floor((e.clientX - r.left - x0) / dx)
      const y = Math.floor((e.clientY - r.top - y0) / dy)
      return facts.series.matrix
        ? clamp(y, 0, 6) * 24 + clamp(x, 0, 23)
        : clamp(x, 0, facts.series.bins.length - 1)
    }
    function plotFocus(i) {
      if (!plotBox) return
      chartIndex = i
      bubble.hidden = i == null
      if (i != null) {
        const { x0, y0, dx, dy } = plotBox,
          { bins, label, matrix } = facts.series
        const x = x0 + ((matrix ? i % 24 : i) + 0.5) * dx
        const y = plotBox.bars[i][1]
        set(bubble, `<span>${esc(label(i))}</span><b>${countFmt(bins[i])}</b>`)
        bubble.style.left = clamp(x - bubble.offsetWidth / 2, 0, plot.clientWidth - bubble.offsetWidth) + 'px'
        bubble.style.top = Math.max(-18, y - bubble.offsetHeight - 8) + 'px'
        if (plot.matches(':focus-visible')) announce(label(i) + ', ' + countFmt(bins[i]))
      }
      cancelAnimationFrame(plotFrame)
      paintActivity()
    }
    function selectTime(i, j = i) {
      if (session) return
      const a = Math.min(i, j),
        b = Math.max(i, j)
      brush = brush && brush[0] === a && brush[1] === b ? null : [a, b]
      refresh(true)
    }
    plot.onpointerdown = e => {
      if (e.button || !e.isPrimary || session || !plotBox) return
      const i = plotAt(e)
      plot.setPointerCapture(e.pointerId)
      seriesDrag = { from: i, to: i, id: e.pointerId }
      plotFocus(i)
    }
    plot.onpointermove = e => {
      if (!plotBox || !e.isPrimary) return
      const i = plotAt(e)
      if (seriesDrag) seriesDrag.to = i
      if (i !== chartIndex) plotFocus(i)
    }
    plot.onpointerup = e => {
      if (seriesDrag?.id !== e.pointerId) return
      const { from } = seriesDrag
      seriesDrag = null
      selectTime(from, plotAt(e))
    }
    plot.onpointercancel = () => {
      seriesDrag = null
      plotFocus(null)
    }
    plot.onpointerleave = () => {
      if (!seriesDrag) plotFocus(null)
    }
    plot.onblur = () => plotFocus(null)
    plot.onkeydown = e => {
      if (e.ctrlKey || e.metaKey || session) return
      const { matrix, bins, peak } = facts.series
      const current = chartIndex ?? peak
      const jump = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: matrix ? -24 : -1, ArrowDown: matrix ? 24 : 1 }
      if (jump[e.key]) plotFocus(clamp(current + jump[e.key], 0, bins.length - 1))
      else if (e.key === 'Home' || e.key === 'End') plotFocus(e.key === 'Home' ? 0 : bins.length - 1)
      else if (e.key === 'Enter' || e.key === ' ') selectTime(current)
      else return
      e.preventDefault()
    }
