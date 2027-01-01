    function sizeCanvas(canvas) {
      const w = canvas.clientWidth,
        h = canvas.clientHeight
      if (!w || !h) return
      const width = w * 2,
        height = h * 2
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width
        canvas.height = height
      }
      const ctx = canvas.getContext('2d')
      ctx.setTransform(width / w, 0, 0, height / h, 0, 0)
      ctx.clearRect(0, 0, w, h)
      return [ctx, w, h]
    }
    // Keep the bevel still while the density and marks dissolve. Release
    // the extra pixel buffer when the transition finishes or we leave.
    const transition = find('.tp-transition')
    let fade
    function stopTransition() {
      if (!fade) return
      fade.cancel()
      fade = null
      transition.hidden = true
      transition.width = transition.height = 0
    }
    function drawSurface(animate = false) {
      fitDevice()
      const dissolve = animate && !still && !session && surface.clientWidth && surface.animate
      if (dissolve) {
        if (fade) {
          const ctx = surface.getContext('2d')
          ctx.save()
          ctx.resetTransform()
          ctx.globalAlpha = Number(getComputedStyle(transition).opacity)
          ctx.drawImage(transition, 0, 0)
          ctx.restore()
          fade.cancel()
        }
        transition.width = surface.width
        transition.height = surface.height
        transition.getContext('2d').drawImage(surface, 0, 0)
        transition.hidden = false
        fade = transition.animate([{ opacity: 1 }, { opacity: 0 }], {
          duration: 280 * pace,
          easing: ease,
          fill: 'forwards',
        })
        fade.onfinish = e => {
          if (e.target === fade) stopTransition()
        }
      } else stopTransition()
      const dims = sizeCanvas(surface)
      if (!dims || !heat) return
      paintPad(...dims, heat, facts.map.events)
      drawOverlay()
    }
    function position(event) {
      const rect = pad.getBoundingClientRect(),
        b = rect.width * profile.inset
      return [
        clamp((event.clientX - rect.x - b) / (rect.width - 2 * b)),
        clamp((event.clientY - rect.y - b) / (rect.height - 2 * b)),
      ]
    }
    function focusZone(ctx, w, h, z) {
      const half = typeof z === 'string'
      const width = half ? w / 2 : w / 3,
        height = half ? h : h / 3
      const x = half ? (z === 'left' ? 0 : width) : (z % 3) * width
      const y = half ? 0 : Math.floor(z / 3) * height
      const edge = Math.max(0, (w * (profile.corner - profile.inset)) / (1 - 2 * profile.inset) - 1.5)
      const inner = Math.max(4, w * 0.016)
      const corners = [
        x === 0 && y === 0 ? edge : inner,
        x + width >= w - 0.01 && y === 0 ? edge : inner,
        x + width >= w - 0.01 && y + height >= h - 0.01 ? edge : inner,
        x === 0 && y + height >= h - 0.01 ? edge : inner,
      ]
      ctx.fillStyle = '#090909ad'
      ctx.beginPath()
      ctx.rect(0, 0, w, h)
      ctx.roundRect(x + 1.5, y + 1.5, width - 3, height - 3, corners)
      ctx.fill('evenodd')
      ctx.lineWidth = 1.1
      ctx.strokeStyle = '#fffd'
      ctx.beginPath()
      ctx.roundRect(x + 1.5, y + 1.5, width - 3, height - 3, corners)
      ctx.stroke()
    }
    function drawOverlay() {
      const dims = sizeCanvas(overlay)
      if (!dims) return
      const [ctx, width, height] = dims
      const b = width * profile.inset,
        w = width - 2 * b,
        h = height - 2 * b
      ctx.save()
      glass(ctx, width, height)
      ctx.clip()
      ctx.translate(b, b)
      if (grid || typeof (previewZone ?? zone) === 'number') {
        ctx.setLineDash([2, 4])
        ctx.strokeStyle = '#ffffff69'
        ctx.lineWidth = 1
        ctx.beginPath()
        for (const n of [1 / 3, 2 / 3]) {
          ctx.moveTo(w * n, 0)
          ctx.lineTo(w * n, h)
          ctx.moveTo(0, h * n)
          ctx.lineTo(w, h * n)
        }
        ctx.stroke()
        ctx.setLineDash([])
      }
      if (zone != null || previewZone != null) focusZone(ctx, w, h, previewZone ?? zone)
      if (probe && !replay && !recording()) {
        const x = probe[0] * w,
          y = probe[1] * h
        const r = (5 * w) / WIDTH
        ctx.lineWidth = 1
        ctx.strokeStyle = '#fff5'
        ctx.beginPath()
        ctx.moveTo(x, 0)
        ctx.lineTo(x, y - r)
        ctx.moveTo(x, y + r)
        ctx.lineTo(x, h)
        ctx.moveTo(0, y)
        ctx.lineTo(x - r, y)
        ctx.moveTo(x + r, y)
        ctx.lineTo(w, y)
        ctx.stroke()
        ctx.beginPath()
        ctx.arc(x, y, r, 0, Math.PI * 2)
        ctx.strokeStyle = '#fff'
        ctx.stroke()
        ctx.fillStyle = '#fff'
        dot(ctx, x, y, 1.8)
      }
      if (contact || replay || pulse) {
        const p = contact?.points ?? replay?.row.p ?? pulse.p
        const amount = replay?.progress ?? 1
        ctx.save()
        ctx.lineCap = ctx.lineJoin = 'round'
        ctx.globalAlpha = pulse && !contact && !replay ? 1 - pulse.age : 1
        ctx.strokeStyle = ctx.fillStyle = '#fff'
        ctx.lineWidth = Math.max(1.7, w * 0.004)
        const [x, y] = strokePath(ctx, p, w, h, amount)
        dot(ctx, x, y, 3)
        const r = Math.max(w * 0.019, 6)
        const spread = contact ? 0 : replay ? amount : pulse.age
        ctx.beginPath()
        ctx.arc(x, y, r * (1 + spread * 1.65), 0, Math.PI * 2)
        ctx.fillStyle = '#ffffff22'
        ctx.fill()
        ctx.lineWidth = 1.1
        ctx.strokeStyle = '#fffd'
        ctx.stroke()
        ctx.restore()
      }
      ctx.restore()
    }
    function markProbe(point) {
      if (probe) zoneButtons[zoneOf(probe)].classList.remove('tp-hover')
      probe = point
      if (probe) zoneButtons[zoneOf(probe)].classList.add('tp-hover')
    }
    function inspectPad(point) {
      markProbe(point)
      if (point && !recording() && !replay) {
        const [x, y] = point
        const k = cellAt(point)
        const n = heat.counts[k]
        const region = zoneOf(point)
        const kind = mode === 'map' ? 'gesture' : mode === 'clicks' ? 'click' : 'swipe'
        const value = `${countFmt(n)} ${kind}${n === 1 ? '' : 's'} within 5 mm`
        const detail = $('.tp-probe-parts', reading)
        $('b', reading).textContent = zones[region]
        $('.tp-probe-main span', reading).textContent = value
        detail.hidden = !n || mode === 'swipes'
        if (!detail.hidden) {
          const rhs = mode === 'map' ? heat.swipes[k] : heat.secondaries[k]
          detail.firstChild.textContent =
            mode === 'map'
              ? `${countFmt(n - rhs)} ${n - rhs === 1 ? 'click' : 'clicks'}`
              : `${countFmt(n - rhs)} primary`
          detail.lastChild.textContent =
            mode === 'map'
              ? `${countFmt(rhs)} ${rhs === 1 ? 'swipe' : 'swipes'}`
              : `${countFmt(rhs)} secondary`
        }
        reading.hidden = false
        const rect = pad.getBoundingClientRect(),
          frame = instrument.getBoundingClientRect()
        const b = rect.width * profile.inset
        const x0 = rect.left - frame.left + b + x * (rect.width - 2 * b)
        const y0 = rect.top - frame.top + b + y * (rect.height - 2 * b)
        const gap = Math.max(16, (rect.width * 5) / WIDTH + 6)
        reading.style.left = clamp(x0 - reading.offsetWidth / 2, 0, frame.width - reading.offsetWidth) + 'px'
        reading.style.top =
          (y0 < reading.offsetHeight + gap ? y0 + gap : y0 - reading.offsetHeight - gap) + 'px'
        if (document.activeElement === pad)
          announce(
            zones[region] +
              ', ' +
              value +
              (detail.hidden
                ? ''
                : ', ' + detail.firstChild.textContent + ', ' + detail.lastChild.textContent)
          )
      } else reading.hidden = true
      drawOverlay()
    }
    function selectZone(id) {
      if (session) return
      zone = zone === id ? null : id
      previewZone = null
      refresh(true, true)
      announce(
        (zone == null ? 'All zones' : zoneName(zone)) + ', ' + countFmt(facts.detail.total) + ' gestures'
      )
    }
    function padKey(e) {
      if (session || e.altKey || e.ctrlKey || e.metaKey) return
      const z = probe ? zoneOf(probe) : typeof zone === 'number' ? zone : 4
      let x = z % 3,
        y = Math.floor(z / 3)
      switch (e.key) {
        case 'ArrowLeft':
          x--
          break
        case 'ArrowRight':
          x++
          break
        case 'ArrowUp':
          y--
          break
        case 'ArrowDown':
          y++
          break
        case 'Home':
          x = y = 0
          break
        case 'End':
          x = y = 2
          break
        case 'Enter':
        case ' ':
          e.preventDefault()
          selectZone(z)
          return
        default:
          return
      }
      e.preventDefault()
      pad.matches(':focus-visible') && stopReplay()
      inspectPad([(clamp(x, 0, 2) + 0.5) / 3, (clamp(y, 0, 2) + 0.5) / 3])
    }
    function stopReplay() {
      if (!replay) return
      cancelAnimationFrame(replay.frame)
      replay = null
      find('.tp-playing').hidden = true
      namedButton('replay', 'play', 'Replay gestures')
      studio.press(action('replay'), false)
      drawOverlay()
    }
    function playGestures() {
      if (replay) return stopReplay()
      const events = facts.detail.events
      if (session || !events.length) return
      cancelTouch()
      inspectPad(null)
      const recent = events.slice(-12)
      let index = 0,
        start = performance.now()
      replay = { row: recent[0], progress: 0 }
      namedButton('replay', 'square', 'Stop replay')
      studio.press(action('replay'), true)
      const label = find('.tp-playing')
      label.hidden = false
      function draw(t) {
        if (!replay || !active) return
        const e = replay.row
        const elapsed = (t - start) / (pace || 1)
        const travel = clamp(e.d * 1.5, 245, 810)
        replay.progress = still ? 1 : smooth(clamp(elapsed / travel))
        label.textContent = `${index + 1} / ${recent.length} · ${swiped(e) ? 'Swipe ' + directions[bearing(e)].toLowerCase() : e.k === 'secondary' ? 'Secondary click' : 'Click'}`
        drawOverlay()
        if (elapsed > travel + 225) {
          if (++index >= recent.length) return stopReplay()
          replay.row = recent[index]
          start = t
        }
        replay.frame = requestAnimationFrame(draw)
      }
      draw(start)
    }
    function toggleExpanded() {
      expanded = !expanded
      page.classList.toggle('tp-full', expanded)
      namedButton(
        'expand',
        expanded ? 'shrink' : 'expand',
        expanded ? 'Collapse trackpad' : 'Expand trackpad'
      )
      studio.press(action('expand'), expanded)
      if (expanded) page.scrollTop = 0
      resize()
    }
