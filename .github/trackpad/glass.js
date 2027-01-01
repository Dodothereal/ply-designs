    // A sensor cell represents about 1.43 mm in both directions. Count a
    // stroke once per cell, even if it doubles back or reports 120 samples/s.
    const cols = 112,
      radius = 3.5
    const luma = q => 33 + 145 * Math.pow(clamp(q), 0.66)
    function contactField(events) {
      const { rows } = profile
      const counts = new Uint32Array(cols * rows),
        seen = new Uint32Array(counts.length),
        secondaries = new Uint32Array(counts.length),
        axisX = new Float32Array(counts.length),
        axisY = new Float32Array(counts.length),
        paths = new Float32Array(counts.length)
      let peak = 0,
        id = 0,
        secondary = false,
        stroke = false
      function stamp(x, y, a = 0, b = 0) {
        const yMax = Math.min(rows - 1, Math.floor(y + radius))
        for (let j = Math.max(0, Math.ceil(y - radius)); j <= yMax; j++) {
          const half = Math.sqrt(Math.max(0, radius * radius - (j - y) ** 2))
          const xMax = Math.min(cols - 1, Math.floor(x + half))
          for (let i = Math.max(0, Math.ceil(x - half)); i <= xMax; i++) {
            const k = j * cols + i
            if (seen[k] === id) continue
            seen[k] = id
            peak = Math.max(peak, ++counts[k])
            if (secondary) secondaries[k]++
            if (stroke) {
              axisX[k] += a
              axisY[k] += b
              paths[k]++
            }
          }
        }
      }
      for (const e of events) {
        id++
        secondary = e.k === 'secondary'
        stroke = swiped(e)
        let x = e.p[0][0] * (cols - 1),
          y = e.p[0][1] * (rows - 1)
        let started = false
        for (let i = 1; i < e.p.length; i++) {
          const u = e.p[i][0] * (cols - 1),
            v = e.p[i][1] * (rows - 1)
          const dx = u - x,
            dy = v - y,
            length2 = dx * dx + dy * dy
          if (!length2) continue
          // Average the local angle modulo a half turn. A return stroke
          // reinforces its outbound axis, while perpendicular paths cancel.
          const a = (dx * dx - dy * dy) / length2,
            b = (2 * dx * dy) / length2
          const steps = Math.ceil(Math.sqrt(length2) / 1.3)
          for (let n = started ? 1 : 0; n <= steps; n++)
            stamp(mix(x, u, n / steps), mix(y, v, n / steps), a, b)
          started = true
          x = u
          y = v
        }
        if (!started) stamp(x, y)
      }
      const field = Float32Array.from(counts)
      const swipes = Uint32Array.from(paths)
      const temp = new Float32Array(counts.length)
      // Separable binomial blur on the display channel only. Probes and the
      // legend use unsmoothed counts, including along the four edges.
      function blur(field) {
        for (let pass = 0; pass < 3; pass++) {
          for (let j = 0; j < rows; j++)
            for (let i = 0; i < cols; i++) {
              const k = j * cols + i
              temp[k] =
                (6 * field[k] +
                  4 * (field[k - (i ? 1 : 0)] + field[k + (i < cols - 1 ? 1 : 0)]) +
                  field[k - Math.min(i, 2)] +
                  field[k + Math.min(cols - i - 1, 2)]) /
                16
            }
          for (let j = 0; j < rows; j++)
            for (let i = 0; i < cols; i++) {
              const k = j * cols + i
              field[k] =
                (6 * temp[k] +
                  4 * (temp[k - (j ? cols : 0)] + temp[k + (j < rows - 1 ? cols : 0)]) +
                  temp[k - Math.min(j, 2) * cols] +
                  temp[k + Math.min(rows - j - 1, 2) * cols]) /
                16
            }
        }
      }
      if (peak) {
        blur(field)
        if (mode === 'map' && events.length > 24) {
          blur(paths)
          blur(axisX)
          blur(axisY)
        }
        for (let i = 0; i < field.length; i++) {
          if (!field[i]) continue
          paths[i] /= field[i]
          axisX[i] /= field[i]
          axisY[i] /= field[i]
          field[i] /= peak
        }
      }
      return { counts, peak, field, axisX, axisY, paths, swipes, secondaries }
    }
    function rounded(ctx, x, y, w, h, r) {
      ctx.beginPath()
      ctx.roundRect(x, y, w, h, Math.max(0, r))
    }
    function dot(ctx, x, y, r) {
      ctx.beginPath()
      ctx.arc(x, y, r, 0, Math.PI * 2)
      ctx.fill()
    }
    function legendPaint() {
      const ctx = find('.tp-scale canvas').getContext('2d')
      for (let i = 0; i < 13; i++) {
        const v = Math.round(luma(i / 12))
        ctx.fillStyle = `rgb(${v},${v},${v})`
        rounded(ctx, i * 16, 0, 12.5, 16, 3.3)
        ctx.fill()
      }
    }
    function layer(w, h) {
      const canvas = document.createElement('canvas')
      canvas.width = w
      canvas.height = h
      return canvas
    }
    function gradient(g, stops) {
      for (const [pos, color] of stops) g.addColorStop(pos, color)
      return g
    }
    function glass(ctx, w, h) {
      const { inset, corner } = profile
      const b = w * inset
      rounded(ctx, b, b, w - b * 2, h - b * 2, w * (corner - inset))
    }
    // Light catches the polished rim, then breaks at the rubber gasket.
    // The glass and the position overlay share the same inset and curvature.
    function housing(ctx, w, h) {
      const { corner } = profile
      if (model === 'macbook') {
        rounded(ctx, 0, 0, w, h, w * corner)
        ctx.fillStyle = gradient(ctx.createLinearGradient(0, 0, w * 0.09, h), [
          [0, '#1b1b1c'],
          [0.12, '#666668'],
          [0.54, '#4c4c4d'],
          [1, '#646466'],
        ])
        ctx.fill()
        glass(ctx, w, h)
        ctx.clip()
        return
      }
      rounded(ctx, 0, 0, w, h, w * corner)
      ctx.fillStyle = gradient(ctx.createLinearGradient(0, 0, 0.24 * w, h), [
        [0, '#ababac'],
        [0.16, '#7c7c7e'],
        [0.45, '#4e4e50'],
        [0.8, '#3f3f41'],
        [1, '#242426'],
      ])
      ctx.fill()
      const b = 0.0017 * w
      rounded(ctx, b, b, w - 2 * b, h - 2 * b, w * corner - b)
      ctx.fillStyle = '#353537'
      ctx.fill()
      glass(ctx, w, h)
      ctx.clip()
    }
    // Marching squares. Resolve saddle cells at the mean so opposing
    // fingers form separate islands until their concentrations actually meet.
    function contours(ctx, field, w, h) {
      const { rows } = profile
      const dx = w / (cols - 1),
        dy = h / (rows - 1),
        path = new Path2D()
      for (const level of [0.046, 0.105, 0.194, 0.31, 0.45, 0.61, 0.78, 0.92]) {
        for (let j = 0; j < rows - 1; j++)
          for (let i = 0; i < cols - 1; i++) {
            const k = j * cols + i,
              a = field[k],
              b = field[k + 1],
              c = field[k + cols + 1],
              d = field[k + cols]
            if (level <= Math.min(a, b, c, d) || level > Math.max(a, b, c, d)) continue
            const points = []
            if (a < level !== b < level) points.push([i + (level - a) / (b - a), j])
            if (b < level !== c < level) points.push([i + 1, j + (level - b) / (c - b)])
            if (c < level !== d < level) points.push([i + (level - d) / (c - d), j + 1])
            if (a < level !== d < level) points.push([i, j + (level - a) / (d - a)])
            if (points.length === 4 && (a + b + c + d) / 4 >= level !== a >= level)
              points.push(points.shift())
            for (let n = 0; n < points.length; n += 2) {
              path.moveTo(points[n][0] * dx, points[n][1] * dy)
              path.lineTo(points[n + 1][0] * dx, points[n + 1][1] * dy)
            }
          }
      }
      ctx.lineWidth = Math.max(0.56, w * 0.00135)
      ctx.strokeStyle = 'rgba(255,255,255,.22)'
      ctx.lineCap = 'round'
      ctx.stroke(path)
    }
    function finishGlass(ctx, w, h) {
      ctx.fillStyle = gradient(ctx.createLinearGradient(0, 0, w * 0.48, h), [
        [0, '#ffffff0e'],
        [0.28, '#ffffff05'],
        [0.59, '#ffffff00'],
        [1, '#00000012'],
      ])
      ctx.fillRect(0, 0, w, h)
      if (model === 'magic') {
        ctx.fillStyle = gradient(ctx.createLinearGradient(0.18 * w, 0, w, 0.45 * h), [
          [0, '#ffffff0d'],
          [0.49, '#ffffff03'],
          [0.88, '#00000009'],
          [1, '#00000015'],
        ])
        ctx.fillRect(0, 0, w, h)
      }
      texture(ctx, 0.38)
      glass(ctx, w, h)
      ctx.strokeStyle = '#10101050'
      ctx.lineWidth = w * 0.003
      ctx.stroke()
      glass(ctx, w, h)
      ctx.strokeStyle = '#ffffff10'
      ctx.lineWidth = w * 0.0015
      ctx.stroke()
    }
    function strokePath(ctx, points, w, h, progress = 1) {
      const last = (points.length - 1) * progress,
        whole = Math.floor(last)
      let [x, y] = points[0]
      ctx.beginPath()
      ctx.moveTo(x * w, y * h)
      for (let i = 1; i <= whole; i++) {
        ;[x, y] = points[i]
        ctx.lineTo(x * w, y * h)
      }
      if (last > whole && whole + 1 < points.length) {
        x = mix(x, points[whole + 1][0], last - whole)
        y = mix(y, points[whole + 1][1], last - whole)
        ctx.lineTo(x * w, y * h)
      }
      ctx.stroke()
      return [x * w, y * h]
    }
    const cellAt = ([u, v]) => Math.round(u * (cols - 1)) + Math.round(v * (profile.rows - 1)) * cols
    // Pick real paths through the densest areas. Cap the comparison work,
    // and keep the endpoints and midpoints of adjacent arrows separated.
    function sampleTrails(paths, field) {
      if (paths.length <= 9) return paths
      const candidates = []
      const stride = Math.ceil(paths.length / 480)
      for (let i = paths.length - 1; i >= 0; i -= stride) {
        const { p } = paths[i]
        const length = distance(p[0], p.at(-1))
        if (length < 11) continue
        const points = [p[0], p[Math.floor(p.length / 2)], p.at(-1)]
        const score = points.reduce((sum, point) => sum + field[cellAt(point)], 0) * Math.min(1, length / 33)
        candidates.push({ event: paths[i], points, score })
      }
      candidates.sort((a, b) => b.score - a.score)
      const chosen = []
      for (const path of candidates) {
        if (chosen.length >= 7) break
        if (path.score < candidates[0].score * 0.17) break
        if (
          chosen.every(({ points }) =>
            points.every((a, i) =>
              path.points.every((b, j) => distance(a, b) > (i === 1 || j === 1 ? 8 : 14))
            )
          )
        )
          chosen.push(path)
      }
      return chosen.length ? chosen.map(c => c.event) : paths.slice(-5)
    }
    function drawSensors(ctx, heat, w, h) {
      const { rows } = profile
      const { field, axisX, axisY, paths } = heat
      // Evenly spaced contacts on the glass. Dots elongate along the
      // measured stroke axis. Opposing directions are separated in Swipes.
      const nx = Math.round(clamp(w / 6.65, 46, 74))
      const ny = Math.round((nx * h) / w)
      const dx = w / nx,
        dy = h / ny
      ctx.save()
      ctx.lineCap = 'round'
      ctx.strokeStyle = ctx.fillStyle = '#fff'
      for (let j = 0; j < ny; j++)
        for (let i = 0; i < nx; i++) {
          const x = (i + 0.5) * dx,
            y = (j + 0.5) * dy
          const k = Math.round((x / w) * (cols - 1)) + Math.round((y / h) * (rows - 1)) * cols
          const v = field[k]
          if (v < 0.002) continue
          const p = Math.sqrt(v)
          const stretch = clamp(Math.hypot(axisX[k], axisY[k]) * 1.28 - 0.06)
          // A crossing without a dominant angle should read as a dot.
          const flow = smooth(clamp((paths[k] - 0.12) / 0.65)) * smooth(clamp(stretch / 0.21))
          const r = dx * 0.387 * (0.43 + 0.56 * Math.pow(v, 0.35))
          ctx.globalAlpha = Math.min(0.99, p * 0.98 + 0.02)
          if (flow < 0.04) dot(ctx, x, y, r)
          else {
            const angle = Math.atan2(axisY[k], axisX[k]) * 0.5
            const length = (0.17 + 0.096 * stretch) * dx * flow
            const u = length * Math.cos(angle),
              t = length * Math.sin(angle)
            ctx.lineWidth = r * mix(2, 0.88 - 0.2 * stretch, flow)
            ctx.beginPath()
            ctx.moveTo(x - u, y - t)
            ctx.lineTo(x + u, y + t)
            ctx.stroke()
          }
        }
      ctx.restore()
    }
    // In a dense click view, one spot per display cell keeps even a small
    // secondary-click cluster legible. A filled ring means both occurred.
    function clickMarks(ctx, clicks, w, h, field) {
      const dense = clicks.length > 48
      const across = Math.round(clamp(w / 5.9, 48, 84))
      const down = Math.round((across * h) / w)
      const cells = new Map()
      for (const { k, p } of clicks) {
        const [u, v] = p[0]
        const i = Math.round(u * across),
          j = Math.round(v * down)
        const key = dense ? i + j * (across + 1) : cells.size
        const spot = cells.get(key) ?? {
          x: dense ? i / across : u,
          y: dense ? j / down : v,
          primary: 0,
          secondary: 0,
        }
        if (k === 'secondary') spot.secondary++
        else spot.primary++
        cells.set(key, spot)
      }
      ctx.save()
      for (const spot of cells.values()) {
        const { x, y, primary, secondary } = spot
        const u = x * w,
          v = y * h
        const heat = field[cellAt([x, y])] ** 0.4
        const unit = w / across
        const r = dense ? unit * (0.14 + 0.24 * heat) : Math.max(1.95, w * 0.0057)
        if (!dense) {
          ctx.fillStyle = '#131314cd'
          dot(ctx, u, v, r * (secondary ? 2.45 : 1.75))
        }
        ctx.globalAlpha = dense ? 0.22 + 0.78 * heat : 0.97
        ctx.fillStyle = ctx.strokeStyle = '#fff'
        if (secondary) {
          const radius = dense ? Math.min(unit * 0.38, r * 1.14) : r * 1.5
          ctx.lineWidth = dense ? Math.max(0.67, r * 0.5) : r * 0.6
          ctx.beginPath()
          ctx.arc(u, v, radius, 0, Math.PI * 2)
          ctx.stroke()
        }
        if (primary) dot(ctx, u, v, secondary ? r * 0.43 : r)
      }
      ctx.restore()
    }
    function swipeMarks(ctx, paths, w, h, field) {
      const individual = paths.length <= 9
      const s = Math.max(0.7, w / 450)
      ctx.save()
      ctx.lineCap = ctx.lineJoin = 'round'
      const along = (p, stops) => {
        const start = p[0],
          end = p.at(-1)
        return gradient(ctx.createLinearGradient(start[0] * w, start[1] * h, end[0] * w, end[1] * h), stops)
      }
      if (!individual) {
        // Hairlines underneath the leading paths retain the distribution of
        // travel, with less ink at the first contact than at lift-off.
        const n = Math.min(380, paths.length)
        ctx.globalAlpha = 0.12
        ctx.lineWidth = 0.92 * s
        for (let i = 0; i < n; i++) {
          const { p } = paths[Math.floor(((i + 0.5) * paths.length) / n)]
          ctx.strokeStyle = along(p, [
            [0, '#ffffff00'],
            [0.46, '#ffffff8a'],
            [0.9, '#ffffff'],
            [1, '#ffffff13'],
          ])
          strokePath(ctx, p, w, h)
        }
        ctx.globalAlpha = 1
      }
      for (const { p } of sampleTrails(paths, field)) {
        const start = p[0],
          end = p.at(-1)
        let j = p.length - 2
        while (j > 0 && distance(p[j], end) < 3) j--
        const angle = Math.atan2((end[1] - p[j][1]) * h, (end[0] - p[j][0]) * w)
        ctx.lineWidth = 3.45 * s
        ctx.strokeStyle = individual ? '#11111199' : '#12121248'
        strokePath(ctx, p, w, h)
        ctx.lineWidth = s * (individual ? 1.85 : 1.5)
        ctx.strokeStyle = along(p, [
          [0, individual ? '#ffffff98' : '#ffffff65'],
          [0.72, '#ffffffed'],
          [1, '#fff'],
        ])
        const [x, y] = strokePath(ctx, p, w, h)
        ctx.save()
        ctx.translate(x, y)
        ctx.rotate(angle)
        const size = Math.min(
          s * (individual ? 1.15 : 1),
          Math.hypot(x - start[0] * w, y - start[1] * h) / 12
        )
        ctx.scale(size, size)
        ctx.fillStyle = '#fff'
        ctx.fill(
          new Path2D('M-7 -3.1Q-7.5 -4.1 -6.45 -3.7L1 -.48Q1.9 0 1 .48L-6.45 3.7Q-7.5 4.1 -7 3.1L-5.45 0Z')
        )
        ctx.restore()
        const r = s * (individual ? 2.55 : 1.9)
        ctx.fillStyle = '#171718ad'
        dot(ctx, start[0] * w, start[1] * h, r * 1.54)
        ctx.fillStyle = '#fff'
        dot(ctx, start[0] * w, start[1] * h, r)
      }
      ctx.restore()
    }
    function traceInk(ctx, events, w, h, field) {
      const clicks = events.filter(e => !swiped(e))
      const paths = events.filter(swiped)
      if (paths.length) swipeMarks(ctx, paths, w, h, field)
      if (clicks.length) clickMarks(ctx, clicks, w, h, field)
    }
    function paintPad(ctx, w, h, heat, events) {
      const { rows, inset } = profile
      const textured = showMarks && mode === 'map' && events.length > 24
      ctx.save()
      housing(ctx, w, h)
      const ramp = layer(cols, rows),
        r = ramp.getContext('2d')
      const pixels = r.createImageData(cols, rows)
      for (let i = 0; i < heat.field.length; i++) {
        pixels.data[4 * i] =
          pixels.data[4 * i + 1] =
          pixels.data[4 * i + 2] =
            showMarks
              ? 33 + (textured ? 63 : events.length > 24 ? 43 : 67) * Math.pow(heat.field[i], 0.74)
              : luma(heat.field[i])
        pixels.data[4 * i + 3] = 255
      }
      r.putImageData(pixels, 0, 0)
      const b = inset * w,
        x = w - 2 * b,
        y = h - 2 * b
      ctx.save()
      ctx.translate(b, b)
      const dx = x / (cols - 1),
        dy = y / (rows - 1)
      ctx.drawImage(ramp, -dx / 2, -dy / 2, x + dx, y + dy)
      if (textured) drawSensors(ctx, heat, x, y)
      if (showContours) contours(ctx, heat.field, x, y)
      if (showMarks && !textured) traceInk(ctx, events, x, y, heat.field)
      ctx.restore()
      finishGlass(ctx, w, h)
      ctx.restore()
    }
