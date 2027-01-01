    // A sensor cell represents about 1.43 mm in both directions. Count a
    // stroke once per cell, even if it doubles back or reports 120 samples/s.
    const cols = 112,
      rows = 80,
      radius = 3.5
    const luma = q => 31 + 53 * Math.pow(Math.pow(clamp(q), 0.53), 1.31)
    function contactField(events) {
      const counts = new Uint32Array(cols * rows),
        seen = new Uint32Array(counts.length)
      let peak = 0,
        id = 0
      function stamp(x, y) {
        const yMax = Math.min(rows - 1, Math.floor(y + radius))
        for (let j = Math.max(0, Math.ceil(y - radius)); j <= yMax; j++) {
          const half = Math.sqrt(Math.max(0, radius * radius - (j - y) ** 2))
          const xMax = Math.min(cols - 1, Math.floor(x + half))
          for (let i = Math.max(0, Math.ceil(x - half)); i <= xMax; i++) {
            const k = j * cols + i
            if (seen[k] === id) continue
            seen[k] = id
            peak = Math.max(peak, ++counts[k])
          }
        }
      }
      for (const e of events) {
        id++
        let x = e.p[0][0] * (cols - 1),
          y = e.p[0][1] * (rows - 1)
        stamp(x, y)
        for (let i = 1; i < e.p.length; i++) {
          const u = e.p[i][0] * (cols - 1),
            v = e.p[i][1] * (rows - 1)
          const steps = Math.ceil(Math.hypot(u - x, v - y) / 1.3)
          for (let n = 1; n <= steps; n++) stamp(mix(x, u, n / steps), mix(y, v, n / steps))
          x = u
          y = v
        }
      }
      const field = Float32Array.from(counts, n => (peak ? n / peak : 0))
      const temp = new Float32Array(counts.length)
      // Separable binomial blur on the display channel only. Probes and the
      // legend use unsmoothed counts, including along the four edges.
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
      return { counts, peak, field }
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
    const inset = 0.008,
      corner = 0.058
    function glass(ctx, w, h) {
      const b = w * inset
      rounded(ctx, b, b, w - b * 2, h - b * 2, w * (corner - inset))
    }
    // Light catches the polished rim, then breaks at the rubber gasket.
    // The glass and the position overlay share the same inset and curvature.
    function housing(ctx, w, h) {
      const bevel = (b, fill, lip = 0) => {
        rounded(ctx, b * w, b * w, w * (1 - 2 * b), h - w * (2 * b + lip), w * (corner - b))
        ctx.fillStyle = fill
        ctx.fill()
      }
      const vertical = stops => gradient(ctx.createLinearGradient(0, 0, 0, h), stops)
      const across = stops => gradient(ctx.createLinearGradient(0, 0, w, h * 0.38), stops)
      bevel(
        0,
        vertical([
          [0, '#e1e1e1'],
          [0.04, '#747575'],
          [0.6, '#535354'],
          [0.95, '#797979'],
          [1, '#292929'],
        ])
      )
      bevel(
        0.0011,
        across([
          [0, '#999a9a'],
          [0.06, '#eaeaea'],
          [0.17, '#898a8a'],
          [0.46, '#c7c7c7'],
          [0.75, '#707070'],
          [0.94, '#c4c5c6'],
          [1, '#626363'],
        ]),
        0.0016
      )
      bevel(
        0.0029,
        vertical([
          [0, '#393939'],
          [0.035, '#696969'],
          [0.63, '#484848'],
          [0.98, '#3c3c3c'],
          [1, '#929292'],
        ]),
        0.0011
      )
      bevel(0.0046, '#0b0b0c')
      bevel(
        0.0062,
        across([
          [0, '#b4b4b4'],
          [0.045, '#6b6b6b'],
          [0.23, '#4d4d4d'],
          [0.46, '#343434'],
          [0.68, '#454545'],
          [0.88, '#303030'],
          [1, '#6a6a6a'],
        ])
      )
      glass(ctx, w, h)
      ctx.clip()
    }
    // Marching squares. Resolve saddle cells at the mean so opposing
    // fingers form separate islands until their concentrations actually meet.
    function contours(ctx, field, w, h) {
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
      if (!grain) {
        grain = layer(192, 192)
        const g = grain.getContext('2d'),
          pixels = g.createImageData(192, 192)
        const random = randomStream(219)
        for (let k = 0; k < pixels.data.length; k += 4) {
          pixels.data[k] = pixels.data[k + 1] = pixels.data[k + 2] = random() < 0.5 ? 0 : 255
          pixels.data[k + 3] = random() * 6
        }
        g.putImageData(pixels, 0, 0)
      }
      ctx.save()
      ctx.resetTransform()
      ctx.fillStyle = ctx.createPattern(grain, 'repeat')
      ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height)
      ctx.restore()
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
    // A small set of spatially separated, unmodified strokes is easier to
    // read than thousands of overlapping arrows. Sampling affects ink only.
    function sampleTrails(paths, limit) {
      if (paths.length <= limit) return paths
      const result = []
      const gap = limit < 12 ? 22 : 12
      const step = Math.max(1, Math.floor(paths.length / 240))
      for (let i = paths.length - 1; i >= 0 && result.length < limit; i -= step) {
        const e = paths[i],
          first = e.p[0],
          last = e.p.at(-1)
        if (distance(first, last) < 14) continue
        if (
          result.every(
            other =>
              distance(first, other.p[0]) > gap &&
              distance(last, other.p.at(-1)) > gap &&
              distance(first, other.p.at(-1)) > gap * 0.55 &&
              distance(last, other.p[0]) > gap * 0.55
          )
        )
          result.push(e)
      }
      return result
    }
    function drawSensors(ctx, field, w, h) {
      const dx = w / (cols - 1),
        dy = h / (rows - 1)
      for (let j = 1; j < rows; j++)
        for (let i = 1; i < cols; i++) {
          const value = field[j * cols + i]
          if (value < 0.025) continue
          const glow = clamp(value * 1.12)
          ctx.fillStyle = `rgba(255,255,255,${0.03 + glow * 0.84})`
          dot(ctx, i * dx, j * dy, dx * (0.105 + 0.218 * glow))
        }
    }
    function traceInk(ctx, events, w, h) {
      const clicks = events.filter(e => !swiped(e)),
        paths = events.filter(swiped)
      const detailed = mode === 'swipes',
        individual = paths.length < 8
      const lines = sampleTrails(paths, detailed ? 34 : 7)
      ctx.lineCap = ctx.lineJoin = 'round'
      for (const [i, e] of lines.entries()) {
        const start = e.p[0],
          end = e.p.at(-1)
        const strong = individual || i < (detailed ? 9 : 4)
        const alpha = individual ? 0.93 : strong ? (detailed ? 0.87 : 0.65) : detailed ? 0.36 : 0.29
        const g = ctx.createLinearGradient(start[0] * w, start[1] * h, end[0] * w, end[1] * h)
        const thickness = Math.max(0.65, w * (individual ? 0.0036 : strong ? 0.0026 : 0.0019))
        if (individual) {
          ctx.lineWidth = thickness * 2.7
          ctx.strokeStyle = '#121212a8'
          strokePath(ctx, e.p, w, h)
        }
        ctx.lineWidth = thickness
        ctx.strokeStyle = gradient(g, [
          [0, '#ffffff3b'],
          [0.7, '#ffffffd6'],
          [1, '#ffffff'],
        ])
        ctx.globalAlpha = alpha
        const [x, y] = strokePath(ctx, e.p, w, h)
        ctx.fillStyle = ctx.strokeStyle = '#fff'
        let j = e.p.length - 2
        while (j > 0 && distance(e.p[j], end) < 3) j--
        const angle = Math.atan2(y - e.p[j][1] * h, x - e.p[j][0] * w)
        const len = Math.max(3, w * (individual ? 0.017 : strong ? 0.011 : 0.008))
        ctx.beginPath()
        for (const s of [-1, 1]) {
          ctx.moveTo(x, y)
          ctx.lineTo(x - len * Math.cos(angle + s * 0.6), y - len * Math.sin(angle + s * 0.6))
        }
        if (individual) {
          ctx.strokeStyle = '#121212d0'
          ctx.lineWidth = thickness * 2.5
          ctx.stroke()
          ctx.lineWidth = thickness
          ctx.strokeStyle = '#fff'
        }
        ctx.stroke()
        if (strong) {
          const r = Math.max(1.5, w * (individual ? 0.0058 : 0.0038))
          if (individual) {
            ctx.fillStyle = '#151515cc'
            dot(ctx, start[0] * w, start[1] * h, r * 1.6)
            ctx.fillStyle = '#fff'
          }
          dot(ctx, start[0] * w, start[1] * h, r)
        }
      }
      ctx.globalAlpha = 1
      const count = Math.min(clicks.length, mode === 'map' ? 146 : 1250)
      for (let i = 0; i < count; i++) {
        const e = clicks[Math.floor((clicks.length * (i + 1)) / count) - 1]
        const [x, y] = e.p[0]
        const r = w * (count < 35 ? 0.0056 : count < 185 ? 0.00265 : 0.00193)
        if (count < 35) {
          ctx.fillStyle = '#121212c0'
          dot(ctx, x * w, y * h, e.k === 'secondary' ? r * 2.4 : r * 1.65)
        }
        ctx.fillStyle = `rgba(255,255,255,${count < 35 ? 0.95 : 0.31 + (i % 7) * 0.069})`
        if (e.k === 'secondary') {
          ctx.strokeStyle = ctx.fillStyle
          ctx.lineWidth = Math.max(0.7, r * 0.65)
          ctx.beginPath()
          ctx.arc(x * w, y * h, r * 1.47, 0, Math.PI * 2)
          ctx.stroke()
        } else dot(ctx, x * w, y * h, r)
      }
    }
    function paintPad(ctx, w, h, heat, events) {
      ctx.save()
      housing(ctx, w, h)
      const ramp = layer(cols, rows),
        r = ramp.getContext('2d')
      const pixels = r.createImageData(cols, rows)
      for (let i = 0; i < heat.field.length; i++) {
        pixels.data[4 * i] = pixels.data[4 * i + 1] = pixels.data[4 * i + 2] = luma(heat.field[i])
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
      drawSensors(ctx, heat.field, x, y)
      if (showContours) contours(ctx, heat.field, x, y)
      if (showMarks) traceInk(ctx, events, x, y)
      ctx.restore()
      finishGlass(ctx, w, h)
      ctx.restore()
    }
