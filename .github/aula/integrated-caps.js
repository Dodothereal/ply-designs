    // The F99 is drawn in hundredths of a switch pitch, including the plate
    // opening, die taper and the inset printing surface. No bitmap key labels.
    const aulaPBT = [
      [248, 248, 247], // pearl
      [214, 212, 209], // stone
      [49, 50, 53], // graphite
    ]
    const aulaGroup = (c) =>
      /^(Escape|Enter|Space|Arrow(Left|Right|Up|Down)|NumpadEnter)$/.test(c)
        ? 2
        : /^(F[5-8]|Control(Left|Right)|Meta(Left|Right)|Alt(Left|Right)|Fn|Shift(Left|Right)|CapsLock|Tab|Backspace|Home|PageUp|PageDown|Delete|ScrollLock|LaunchApp2|NumLock|Numpad(Divide|Multiply|Subtract|Add))$/.test(
              c
            )
          ? 1
          : 0

    function aulaGradient(ctx, x, y, X, Y, stops) {
      const grad = ctx.createLinearGradient(x, y, X, Y)
      for (const [t, color] of stops) grad.addColorStop(t, color)
      return grad
    }
    function aulaFace(x, y, w, h, curve, r) {
      // The front lip follows the cylindrical dish. A space bar has the
      // opposite curvature and a much longer, nearly straight edge.
      const path = new Path2D(),
        end = x + w,
        toe = y + h
      path.moveTo(x + r, y)
      path.quadraticCurveTo(x + w / 2, y + curve * 0.61, end - r, y)
      path.quadraticCurveTo(end, y, end, y + r)
      path.lineTo(end, toe - r)
      path.quadraticCurveTo(end, toe - 1, end - r, toe)
      path.quadraticCurveTo(x + w / 2, toe + curve * 2, x + r, toe)
      path.quadraticCurveTo(x, toe - 1, x, toe - r)
      path.lineTo(x, y + r)
      path.quadraticCurveTo(x, y, x + r, y)
      path.closePath()
      return path
    }

    function aulaMould(g) {
      const { p, k, row } = g,
        mat = aulaGroup(k.code),
        space = k.code === 'Space'
      const W = (g.w * 100) / p.ux,
        H = (g.h * 100) / p.uy
      const scale = 100 / (p.uy * (1 - p.shear * p.tilt))
      const rise = Math.max(0, g.z - g.dataZ) * scale * 0.79
      const dx = (-p.shear * rise * p.uy) / p.ux,
        dy = rise
      // A small optical offset at the sides exposes the inner shoulder,
      // as on the overhead stock photo. Switch centres stay on the grid.
      const offset = (k.x + k.w * 0.5 - p.columns * 0.5) * 0.68 * (1 - p.r)
      const shoulder = (space ? 10.3 : 14.75) + p.r * 0.4
      const x = shoulder + offset,
        w = W - 2 * shoulder
      const y = [2.7, 2.3, 1.9, 1.7, 1.65, 1.4][row] + (g.travelY * 100) / p.uy
      const h =
        H -
        [23.5, 23.1, 21.6, 20.6, 19.85, 19.95][row] +
        (space ? 1 : 0) -
        [3.2, 3.8, 1.3, 0, -1.7, -2][row] * p.r
      const curve = space ? -1.35 : 2.84,
        r = space ? 5.8 : 8.25
      const crown = aulaFace(x, y, w, h, curve, r)
      return { x, y, w, h, r, curve, crown, space, mat, W, H, dx, dy }
    }

    // Project the shadow with the key. A soft mask is shared by every cap
    // of a given pitch and made once at rest, never blurred per animation
    // frame. The F99 has only a handful of physical widths and two heights.
    const aulaShadows = new Map()
    function shadeAulaCap(ctx, g, m) {
      const { k, p } = g
      const { W, H, dx, dy } = m
      const id = k.w + 'x' + k.h
      let image = aulaShadows.get(id)
      if (!image) {
        const w = k.w * 100,
          h = k.h * 100
        image = document.createElement('canvas')
        image.width = w + 80
        image.height = h + 114
        const s = image.getContext('2d')
        s.translate(40, 40)
        s.fillStyle = s.shadowColor = '#100f14'
        s.shadowBlur = 20
        s.shadowOffsetX = 8
        s.shadowOffsetY = 4
        s.moveTo(15, 4)
        s.lineTo(w - 15, 4)
        s.lineTo(w - 2, 36)
        s.lineTo(w - 2, h + 31)
        s.lineTo(3, h + 31)
        s.lineTo(3, 36)
        s.closePath()
        s.fill()
        aulaShadows.set(id, image)
      }
      const sx = W / (k.w * 100)
      const sy = (H + dy) / (k.h * 100 + 34)
      const lift = (g.dataZ * 100) / p.uy
      ctx.save()
      ctx.globalAlpha = 0.64 * p.r
      ctx.drawImage(
        image,
        dx * 0.6 - 40 * sx + lift * 0.13,
        -40 * sy + lift * 0.115,
        image.width * sx,
        image.height * sy + lift * 0.36
      )
      ctx.restore()
    }

    function aulaSkirt(ctx, g, m) {
      const { W, H, x, y, w, h, dx, dy, mat, curve } = m
      const right = dx + W,
        bottom = dy + H,
        toe = y + h,
        end = x + w
      const dark = mat === 2
      const base = aulaPBT[mat]
      const color = (shade, lift = 0) => 'rgb(' + base.map((v) => Math.round(v * shade + lift)).join(',') + ')'
      const y0 = Math.min(y, dy),
        b = 4.5
      const rim = new Path2D()
      if (dy > y) {
        rim.moveTo(x + 4, y)
        rim.lineTo(end - 4, y)
        rim.quadraticCurveTo(end, y, end + 2, y + 2)
        rim.lineTo(right - 0.9, dy - 1)
        rim.quadraticCurveTo(right, dy, right, dy + b)
      } else {
        rim.moveTo(dx + b, dy)
        rim.lineTo(right - b, dy)
        rim.quadraticCurveTo(right, dy, right, dy + b)
      }
      rim.lineTo(right, bottom - b)
      rim.quadraticCurveTo(right, bottom, right - b, bottom)
      rim.lineTo(dx + b, bottom)
      rim.quadraticCurveTo(dx, bottom, dx, bottom - b)
      rim.lineTo(dx, dy + b)
      if (dy > y) {
        rim.quadraticCurveTo(dx, dy, dx + 0.9, dy - 1)
        rim.lineTo(x - 2, y + 2)
        rim.quadraticCurveTo(x, y, x + 4, y)
      } else rim.quadraticCurveTo(dx, dy, dx + b, dy)
      rim.closePath()

      // Raised activity in Relief sits beneath the physical key. Its
      // graphite pedestal meets the switch plate along the same projection.
      if (g.z > 0) {
        const depth = (g.z * 100) / (g.p.uy * (1 - g.p.tilt * g.p.shear)) - dy
        const baseX = dx - (depth * g.p.shear * g.p.uy) / g.p.ux
        const well = new Path2D()
        well.moveTo(dx + 5, dy + 5)
        well.lineTo(right - 5, dy + 5)
        well.lineTo(baseX + W - 5, dy + depth + 5)
        well.lineTo(baseX + W - 5, bottom + depth - 2)
        well.lineTo(baseX + 5, bottom + depth - 2)
        well.lineTo(dx + 5, bottom - 5)
        well.closePath()
        ctx.fillStyle = aulaGradient(ctx, 0, bottom - 1, 0, bottom + depth, [
          [0, '#1a1b20'],
          [0.27, '#494b50'],
          [0.8, '#2c2d31'],
          [1, '#15161b'],
        ])
        ctx.fill(well)
      }

      if (g.p.r > 0) shadeAulaCap(ctx, g, m)
      ctx.save()
      ctx.lineWidth = 1.1
      ctx.strokeStyle = 'rgba(8,9,13,.44)'
      ctx.stroke(rim)
      // Side planes fall away under the face; the steep opposing edge is
      // interrupted by the neighbouring key's shadow. A short hard return at
      // each lower corner keeps a 1u cap legible even at 40px per switch.
      const a = clamp((x - dx) / W, 0.012, 0.36),
        z = clamp((right - end) / W, 0.015, 0.36)
      ctx.fillStyle = aulaGradient(ctx, dx, 0, right, 0, [
        [0, color(0.42)],
        [a * 0.18, color(0.67, 1)],
        [a * 0.74, color(0.94, dark ? 9 : 1)],
        [a, color(0.978, dark ? 16 : 2)],
        [0.5, color(0.88)],
        [1 - z, color(0.905, dark ? 2 : 0)],
        [1 - z * 0.66, color(0.8)],
        [1 - z * 0.22, color(0.565)],
        [1, color(0.39)],
      ])
      ctx.fill(rim)
      ctx.clip(rim)
      ctx.fillStyle = aulaGradient(ctx, 0, y0, 0, bottom, [
        [0, '#ffffff2e'],
        [0.1, '#ffffff05'],
        [0.42, '#ffffff00'],
        [0.8, '#15161a0f'],
        [1, '#11141a69'],
      ])
      ctx.fillRect(dx, y0, W, bottom - y0)

      // Moulded front apron, rolled lower edge and light catching at the
      // diagonal corner seams. Its height grows smoothly with camera tilt.
      const front = new Path2D()
      front.moveTo(dx, bottom - 1)
      front.lineTo(x + 2, toe - 5)
      front.quadraticCurveTo(x + w / 2, toe - 5 + curve * 2, end - 2, toe - 5)
      front.lineTo(right, bottom - 1)
      front.lineTo(right + 1, bottom + 1)
      front.lineTo(dx - 1, bottom + 1)
      front.closePath()
      ctx.fillStyle = aulaGradient(ctx, 0, toe - 2, 0, bottom, [
        [0, color(0.873, dark ? 5 : 1)],
        [0.18, color(0.92, dark ? 2 : 0)],
        [0.56, color(0.829)],
        [0.84, color(0.71)],
        [0.965, color(0.65)],
        [1, color(0.485)],
      ])
      ctx.fill(front)
      ctx.fillStyle = aulaGradient(ctx, dx, 0, right, 0, [
        [0, '#11141a33'],
        [a * 0.66, '#ffffff26'],
        [a * 1.35, '#ffffff00'],
        [1 - z * 1.38, '#15161c00'],
        [1 - z * 0.45, '#13151b1d'],
        [1, '#14151b4d'],
      ])
      ctx.fill(front)
      if (g.p.r > 0) {
        ctx.globalAlpha = g.p.r
        ctx.fillStyle = aulaGradient(ctx, 0, toe, 0, bottom, [
          [0, '#1b141813'],
          [0.23, '#1311160f'],
          [0.75, '#1e1a2724'],
          [1, '#0c0e1c74'],
        ])
        ctx.fill(front)
        ctx.globalAlpha = 1
      }

      // Only the south wall receives the reflected LED. Leave the other
      // three edges in shadow so the RGB wells never flatten the key grid.
      if (g.p.ledPower > 0) {
        const led = aulaLedAt(g.k.x + g.k.w * 0.5, g.k.y + g.k.h * 0.88)
        const power = g.p.ledPower * (dark ? 0.55 : 0.78)
        ctx.fillStyle = aulaGradient(ctx, 0, bottom - 14, 0, bottom, [
          [0, 'rgba(' + led + ',0)'],
          [0.7, 'rgba(' + led + ',' + power * 0.33 + ')'],
          [1, 'rgba(' + led + ',' + power + ')'],
        ])
        ctx.fillRect(dx, bottom - 14, W, 14)
      }
      ctx.restore()
      return rim
    }

    function aulaCrown(ctx, m) {
      const { x, y, w, h, mat, space, crown } = m
      const base = aulaPBT[mat],
        dark = mat === 2
      const c = (v) => 'rgb(' + base.map((n) => n + v).join(',') + ')'
      // The contact dish is cylindrical on ordinary caps and convex across
      // the depth of the space bar, with a bright rolled lip on the front.
      ctx.fillStyle = space
        ? aulaGradient(ctx, x, y, x, h + y, [
            [0, c(-9)],
            [0.12, c(4)],
            [0.35, c(8)],
            [0.67, c(1)],
            [1, c(-10)],
          ])
        : aulaGradient(ctx, x, y, x + w, y, [
            [0, c(-5)],
            [0.08, c(-1)],
            [0.34, c(-3)],
            [0.65, c(0)],
            [0.9, c(7)],
            [1, c(9)],
          ])
      ctx.fill(crown)
      ctx.fillStyle = aulaGradient(ctx, 0, y, 0, y + h, [
        [0, '#ffffff21'],
        [0.09, '#ffffff09'],
        [0.52, '#ffffff00'],
        [0.93, '#17192208'],
        [1, '#15161d11'],
      ])
      ctx.fill(crown)
      ctx.lineWidth = 1.18
      ctx.strokeStyle = aulaGradient(ctx, x, y, x + w * 0.16, y + h, [
        [0, dark ? '#ffffff49' : '#fffffffd'],
        [0.37, dark ? '#ffffff10' : '#ffffff42'],
        [0.84, dark ? '#0000006e' : '#ffffff23'],
        [1, dark ? '#000000a6' : '#ffffff77'],
      ])
      ctx.stroke(crown)
    }

    function aulaPaintCap(ctx, g, raw, emphasis, press, fade) {
      const { p, k } = g
      if (g.w < 1 || g.h < 1) return
      const m = aulaMould(g),
        { x, y, w, h, crown, mat, space } = m
      const u = p.ux,
        dark = mat === 2,
        level = clamp(g.level || 0)
      ctx.save()
      ctx.transform(u / 100, (p.tilt * u) / 100, (p.shear * p.uy) / 100, p.uy / 100, g.a, g.b)
      const shell = aulaSkirt(ctx, g, m)
      aulaCrown(ctx, m)
      ctx.fillStyle = metalFinish(ctx)
      ctx.globalAlpha = 0.68
      ctx.fill(shell)
      ctx.globalAlpha = 1

      // The heat signal lives on the lower face, separated from the RGB
      // by the shaded foot. The inlay grows from its centre on all three
      // plastics. Keys with no activity retain their factory finish.
      if (level && camera.q < 1) {
        const q = level * (1 - camera.q),
          warmth = dark ? 0.19 : 0.54
        ctx.fillStyle = aulaGradient(ctx, 0, y, 0, y + h + 7, [
          [0, 'rgba(255,206,141,0)'],
          [0.32, 'rgba(255,193,113,' + 0.09 * q + ')'],
          [0.85, 'rgba(255,166,68,' + warmth * q + ')'],
          [1, 'rgba(255,163,58,0)'],
        ])
        ctx.fill(shell)
        const length = Math.min(w * 0.75, 126) * q
        const yy = y + h + 6.25,
          xx = x + (w - length) / 2
        const inlay = new Path2D()
        inlay.roundRect(xx, yy - 1.6, length, 3.2, 1.6)
        ctx.lineWidth = 1.5
        ctx.strokeStyle = 'rgba(57,30,7,' + Math.min(0.62, q * 2) + ')'
        ctx.stroke(inlay)
        ctx.fillStyle = aulaHeatColor(q)
        ctx.fill(inlay)
      }
      if (fade > 0 || press > 0) {
        ctx.fillStyle = 'rgba(12,15,20,' + (fade * 0.51 + press * 0.085) + ')'
        ctx.fill(shell)
      }
      if (emphasis > 0.001 || press > 0.001) {
        const f = Math.max(emphasis, press)
        ctx.lineWidth = 3.65
        ctx.strokeStyle = dark ? 'rgba(255,255,255,' + f + ')' : 'rgba(24,25,30,' + f * 0.83 + ')'
        ctx.stroke(crown)
      }
      if (/^(KeyF|KeyJ|Numpad5)$/.test(k.code) && u > 19) {
        const ridge = y + h - 7
        ctx.fillStyle = aulaGradient(ctx, 0, ridge - 2, 0, ridge + 2, [
          [0, '#ffffff'],
          [0.46, '#ffffffbc'],
          [0.8, '#777979ae'],
          [1, '#515359bd'],
        ])
        ctx.beginPath()
        ctx.roundRect(x + w / 2 - 8.5, ridge - 2, 17, 4, 2)
        ctx.fill()
      }
      let inlaid = 0
      if (space && displayMix) {
        ctx.save()
        ctx.translate(0, y + h * 0.5 - m.H / 2)
        ctx.scale(100 / u, 100 / p.uy)
        inlaid = inlay(ctx, g, 245)
        ctx.restore()
      }
      if (inlaid < 1) {
        ctx.globalAlpha = (1 - 0.2 * fade) * (1 - inlaid)
        aulaPrint(ctx, g, m, dark ? '#fafaf9' : '#17191c', raw)
      }
      ctx.restore()
    }
