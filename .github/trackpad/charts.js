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

    // Compass sectors are centered on their measured direction. Radial
    // area, rather than radius, encodes the share of swipes in each octant.
    function compass(angles) {
      const peak = Math.max(1, ...angles),
        center = 80
      const polar = (i, r) => [
        center + Math.sin((i * Math.PI) / 4) * r,
        center - Math.cos((i * Math.PI) / 4) * r,
      ]
      const path = (i, r) =>
        polar(i, r)
          .map(v => v.toFixed(2))
          .join(' ')
      const rings = [19, 33, 47, 61].map(
        r => `<circle cx="80" cy="80" r="${r}" fill="none" stroke="#373737" stroke-width=".8"/>`
      )
      const ticks = Array.from(
        { length: 80 },
        (_, i) =>
          `<path d="M${path(i / 10, 58)}L${path(i / 10, i % 10 ? 60 : 64)}" stroke="${i % 10 ? '#555' : '#bcbcbc'}" stroke-width="${i % 10 ? 0.75 : 1.3}"/>`
      )
      const sectors = angles.map((n, i) => {
        const r = Math.sqrt(((54 ** 2 - 10 ** 2) * n) / peak + 10 ** 2)
        return `<g><path d="M${path(i, 9)}L${path(i, 55)}" stroke="#383838" stroke-dasharray="2 3"/>
          ${
            n
              ? `<path d="M${path(i - 0.422, 9)}L${path(i - 0.422, r)}A${r} ${r} 0 0 1 ${path(i + 0.422, r)}L${path(i + 0.422, 9)}A9 9 0 0 0 ${path(i - 0.422, 9)}Z"
          fill="rgb(${Array(3)
            .fill(Math.round(80 + 143 * Math.sqrt(n / peak)))
            .join(
              ','
            )})" stroke="#fdfdfd77" stroke-width=".75" stroke-linejoin="round"><title>${directions[i]} · ${countFmt(n)}</title></path>`
              : ''
          }</g>`
      })
      const arrows = [0, 2, 4, 6].map(
        i =>
          `<path d="M80 2v10m-3.5-6.5L80 2l3.5 3.5" transform="rotate(${i * 45} 80 80)" stroke="#adadad" stroke-width="1.35" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`
      )
      return `<svg class="tp-compass" viewBox="0 0 160 160" role="img" aria-label="${angles.map((n, i) => directions[i] + ' ' + n).join(', ')}">
        ${rings.join('')}${ticks.join('')}${sectors.join('')}${arrows.join('')}
        <circle cx="80" cy="80" r="3" fill="#dedede"/><circle cx="80" cy="80" r="6.5" fill="none" stroke="#696969"/>
      </svg>`
    }
    function clickSplit(d) {
      const shares = [d.clicks - d.right, d.right]
      const groups = shares.map((n, i) => {
        const fill = Math.round(44 + 150 * (n / (d.clicks || 1)))
        return `<rect x="${i * 64 + 13}" y="35" rx="6" width="62" height="90" fill="rgb(${fill},${fill},${fill})"/>
          <g transform="translate(${i * 64 + 44},80)" stroke="${fill > 130 ? '#222' : '#ccc'}" fill="none" stroke-width="1.6">
          <circle r="8"/><circle r="3"/>${i ? '<circle r="12" opacity=".65"/>' : ''}</g>`
      })
      return `<svg class="tp-compass" viewBox="0 0 152 160" aria-hidden="true"><rect x="8" y="30" width="136" height="100" rx="11" fill="#191919" stroke="#797979"/>${groups.join('')}</svg>`
    }
    function updateBreakdown(animate) {
      const d = facts.detail,
        a = d.angles
      const split = mode === 'clicks' || (mode === 'map' && d.clicks && !d.swipes)
      const total = split ? d.clicks : d.swipes
      const rows = split
        ? [
            ['Primary', d.clicks - d.right],
            ['Secondary', d.right],
          ]
        : [
            ['Up', a[0]],
            ['Down', a[4]],
            ['Left', a[6]],
            ['Right', a[2]],
            ['Diagonal', a[1] + a[3] + a[5] + a[7]],
          ]
      find('.tp-lens h2').textContent = split ? 'Click types' : 'Swipe direction'
      find('.tp-lens-count').textContent =
        countFmt(total) + (split ? (total === 1 ? ' click' : ' clicks') : total === 1 ? ' swipe' : ' swipes')
      const summary = find('.tp-summary')
      set(
        summary,
        `${split ? clickSplit(d) : compass(a)}
        <div>${rows.map(([name, n]) => `<div class="tp-stat flex" ${describe(countFmt(n) + ' ' + (split ? 'clicks' : 'swipes'))}><span>${name}</span><strong class="num">${percent(n, total)}</strong></div>`).join('')}</div>`
      )
      if (animate)
        move(
          $('.tp-compass', summary),
          [
            { opacity: 0.4, scale: 0.94 },
            { opacity: 1, scale: 1 },
          ],
          330,
          ease
        )
    }

    // The full period stays in view while brushing. Only the map, totals
    // and columns inside the selected window use the filtered rows.
    let plotBox
    function drawActivity(animate = false) {
      const dims = sizeCanvas(plot)
      if (!dims) return
      const [ctx, w, h] = dims
      const { bins, matrix, hourly, days, max } = facts.series
      const x0 = matrix ? 28 : 0,
        right = matrix ? 1 : 38
      const width = Math.max(1, w - x0 - right),
        height = Math.max(1, h - 28),
        y0 = 5
      const dx = width / (matrix ? 24 : bins.length),
        dy = height / 7
      plotBox = { x0, y0, dx, dy }
      const high = Math.max(1, max)
      ctx.font = '11.5px Geist, system-ui, sans-serif'
      ctx.textBaseline = 'middle'
      ctx.textAlign = 'left'
      if (!matrix) {
        const increment = 10 ** Math.floor(Math.log10(high))
        const unit = [1, 2, 2.5, 4, 5, 6, 8, 10].find(v => v * increment >= high)
        const ceiling = Math.round(unit * increment)
        const divisions = [4, 5, 3, 2, 1].find(n => ceiling % n === 0)
        for (let j = 0; j <= divisions; j++) {
          const y = Math.round(y0 + height * (1 - j / divisions)) + 0.5
          ctx.strokeStyle = j ? '#272727' : '#373737'
          ctx.lineWidth = 1
          ctx.beginPath()
          ctx.moveTo(0, y)
          ctx.lineTo(width, y)
          ctx.stroke()
          ctx.textAlign = 'right'
          ctx.fillStyle = '#aaa'
          ctx.fillText(short((ceiling * j) / divisions), w - 1, y + 1)
        }
        for (let i = 0; i < bins.length; i++) {
          if (!bins[i]) continue
          const v = bins[i],
            bar = Math.max(1, (v / ceiling) * height)
          const gap = Math.min(7, dx * 0.29),
            bw = Math.max(0.65, dx - gap)
          const on = !brush || (i >= brush[0] && i <= brush[1])
          const level = Math.round((on ? 76 : 34) + Math.sqrt(v / high) * (on ? 151 : 39))
          ctx.fillStyle = chartIndex === i ? '#fff' : `rgb(${level},${level},${level})`
          rounded(ctx, dx * i + gap / 2, y0 + height - bar, bw, bar, Math.min(bw * 0.22, bar / 2, 2))
          ctx.fill()
        }
      } else {
        for (let i = 0; i < bins.length; i++) {
          const v = bins[i],
            on = !brush || (i >= brush[0] && i <= brush[1])
          const level = Math.round(33 + Math.sqrt(v / high) * (on ? 205 : 42))
          ctx.fillStyle = chartIndex === i ? '#fff' : `rgb(${level},${level},${level})`
          rounded(
            ctx,
            x0 + (i % 24) * dx + 1,
            y0 + Math.floor(i / 24) * dy + 1,
            dx - 2,
            dy - 2,
            Math.min(3, dx * 0.18)
          )
          ctx.fill()
        }
        ctx.fillStyle = '#a5a5a5'
        for (let i = 0; i < 7; i += 2)
          ctx.fillText(['Mon', '', 'Wed', '', 'Fri', '', 'Sun'][i], 0, y0 + dy * (i + 0.5))
      }
      const hours = matrix || hourly || days === 1
      const total = hours ? 24 : days
      const step = hours ? (width > 540 ? 3 : 6) : Math.ceil(total / Math.max(1, Math.floor(width / 60)))
      ctx.fillStyle = '#aaa'
      ctx.textAlign = 'center'
      for (let i = 0; i < total; i += step) {
        const x = x0 + (width * (i + 0.5)) / total
        if (i && width + x0 - x < 16) break
        const label = hours ? pad2(i) + ':00' : fmtDate(dayAt(facts.start, i))
        ctx.fillText(label, clamp(x, x0 + 17, x0 + width - 17), h - 6)
      }
      if (!matrix && (seriesDrag || brush)) {
        const [start, stop] = seriesDrag
          ? [Math.min(seriesDrag.from, seriesDrag.to), Math.max(seriesDrag.from, seriesDrag.to)]
          : brush
        ctx.fillStyle = '#ffffff10'
        ctx.fillRect(dx * start, y0, (stop - start + 1) * dx, height)
        ctx.fillStyle = '#ffffff73'
        for (const i of [start, stop + 1]) ctx.fillRect(Math.floor(dx * i), y0, 1, height)
      }
      if (animate) move(plot, [{ opacity: 0.42 }, { opacity: 1 }], 260, ease)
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
        const y = matrix ? y0 + Math.floor(i / 24) * dy : y0
        set(bubble, `<span>${esc(label(i))}</span><b>${countFmt(bins[i])}</b>`)
        bubble.style.left = clamp(x - bubble.offsetWidth / 2, 0, plot.clientWidth - bubble.offsetWidth) + 'px'
        bubble.style.top = y - bubble.offsetHeight - 3 + 'px'
        if (plot.matches(':focus-visible')) announce(label(i) + ', ' + countFmt(bins[i]))
      }
      drawActivity()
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
