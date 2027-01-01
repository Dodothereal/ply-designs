    // Dimensioned injection-moulded enclosure, projected as a closed,
    // continuously rounded cross section. Only outward-facing wall surfaces
    // are painted, preserving the silhouette at changing camera elevations.
    function paintAulaChassis(ctx, p) {
      const { ux: u, uy, tilt, shear, columns: C, levels: H, insetX: bx, insetY: by } = p
      const x0 = -bx,
        y0 = -by,
        W = C + 2 * bx,
        L = H + 2 * by,
        rad = 0.36
      const contour = (inset, fraction) => {
        const x = x0 + inset,
          y = y0 + inset,
          w = W - 2 * inset,
          h = L - 2 * inset,
          r = Math.max(0.083, rad - inset * 0.7)
        const pts = []
        const corners = [
          [x + w - r, y + r, -Math.PI / 2],
          [x + w - r, y + h - r, 0],
          [x + r, y + h - r, Math.PI / 2],
          [x + r, y + r, Math.PI],
        ]
        for (const [cx, cy, a] of corners)
          for (let j = 0; j <= 10; j++) {
            const t = a + (j * Math.PI) / 20
            const X = cx + r * Math.cos(t),
              Y = cy + r * Math.sin(t)
            const pos = p.xy(X, Y, -u * p.depthAt(Y) * fraction)
            pts.push({ pos, X, Y, normal: [Math.cos(t), Math.sin(t)] })
          }
        return pts
      }
      const polygon = (ps) => {
        ctx.beginPath()
        for (let i = 0; i < ps.length; i++) i ? ctx.lineTo(...ps[i]) : ctx.moveTo(...ps[i])
        ctx.closePath()
      }
      const gradient = (x, y, x1, y1, stops) => {
        const g = ctx.createLinearGradient(x, y, x1, y1)
        for (const [t, col] of stops) g.addColorStop(t, col)
        return g
      }
      const paint = (path, color) => {
        polygon(path.map((q) => q.pos))
        ctx.fillStyle = color
        ctx.fill()
      }
      const levels = [
        [0.092 * p.r, 0, [239, 237, 230]],
        [0.024 * p.r, 0.038, [245, 243, 237]],
        [0, 0.101, [223, 220, 212]],
        [0.014, 0.43, [217, 214, 206]],
        [0.02, 0.455, [148, 145, 139]],
        [0.026, 0.477, [177, 175, 168]],
        [0.017, 0.505, [220, 217, 208]],
        [0.05, 0.81, [207, 204, 196]],
        [0.052, 0.84, [168, 169, 167]],
        [0.068, 0.873, [211, 213, 210]],
        [0.093, 0.927, [176, 174, 166]],
        [0.142, 1, [155, 152, 145]],
      ]
      const rings = levels.map(([i, f]) => contour(i, f))
      ctx.save()
      // A low contact occlusion and a broad shadow anchored to the bottom
      // surface. The penumbra shrinks naturally when viewed face-on.
      ctx.save()
      ctx.shadowColor = 'rgba(0,0,0,.62)'
      ctx.shadowBlur = u * 0.39
      ctx.shadowOffsetY = Math.min(u * 0.14, 8)
      paint(rings.at(-1), '#161615')
      ctx.restore()
      for (let j = rings.length - 2; j >= 0; j--) {
        const top = rings[j],
          bot = rings[j + 1],
          base = levels[j][2],
          next = levels[j + 1][2]
        for (let i = 0; i < top.length; i++) {
          const k = (i + 1) % top.length,
            a = top[i],
            b = top[k],
            c = bot[k],
            d = bot[i]
          if (b.pos[0] >= a.pos[0] - 0.0001) continue
          const dx = b.X - a.X,
            dy = b.Y - a.Y,
            len = Math.hypot(dx, dy)
          if (len < 0.00001) continue
          // Broad studio light from camera-left, angular ambient occlusion
          // darkens the lower right shell without cartoon panel outlines.
          const nx = dy / len,
            ny = -dx / len
          const light = 0.9 - 0.115 * Math.max(0, nx) + 0.027 * Math.max(0, ny)
          const tint = (rgb) => 'rgb(' + rgb.map((v) => Math.round(v * light)).join(',') + ')'
          const pa = [(a.pos[0] + b.pos[0]) / 2, (a.pos[1] + b.pos[1]) / 2]
          const pb = [(c.pos[0] + d.pos[0]) / 2, (c.pos[1] + d.pos[1]) / 2]
          if (Math.hypot(pb[0] - pa[0], pb[1] - pa[1]) < 0.0001) continue
          const gr = gradient(...pa, ...pb, [
            [0, tint(base)],
            [1, tint(next)],
          ])
          polygon([a.pos, b.pos, c.pos, d.pos])
          ctx.fillStyle = gr
          ctx.fill()
          // Fractional stroke overlap eliminates cracks between independently
          // rasterized mesh patches on noninteger device pixel ratios.
          ctx.strokeStyle = gr
          ctx.lineWidth = 0.25
          ctx.stroke()
        }
      }
      const a = rings[0],
        nw = p.xy(x0, y0),
        se = p.xy(x0 + W, y0 + L)
      paint(
        a,
        gradient(...nw, ...se, [
          [0, '#fcfbf7'],
          [0.47, '#e9e7e1'],
          [0.82, '#e6e3db'],
          [1, '#dcd8ce'],
        ])
      )
      ctx.restore()
      // The mould line and radiused outer lip follow the case perimeter.
      // Keep the side profile visible even on the straight overhead view.
      const [x, y] = p.xy(0, 0)
      ctx.save()
      ctx.transform(u, u * tilt, uy * shear, uy, x, y)
      const band = (d, stops) => {
        const high = [x0 + W * 0.36, y0],
          low = [x0 + W * 0.44, y0 + L]
        const fill = gradient(...high, ...low, stops)
        ctx.beginPath()
        ctx.roundRect(x0 + d, y0 + d, W - 2 * d, L - 2 * d, rad - 0.8 * d)
        ctx.fillStyle = fill
        ctx.fill()
      }
      band(0.007, [
        [0, '#fffffd'],
        [0.46, '#eae8e6'],
        [1, '#858385'],
      ])
      band(0.026, [
        [0, '#c7c6c6'],
        [0.53, '#f1f0ec'],
        [1, '#dcdad8'],
      ])
      band(0.047, [
        [0, '#e5e4e0'],
        [0.28, '#f4f3ef'],
        [0.89, '#dfdedb'],
        [1, '#bdbbb9'],
      ])
      band(0.089, [
        [0, '#cac9c7'],
        [0.42, '#d9d8d6'],
        [1, '#fffefa'],
      ])
      band(0.107, [
        [0, '#b9b8b7'],
        [0.55, '#cececc'],
        [1, '#eeeeea'],
      ])
      band(0.126, [
        [0, '#fdfcf9'],
        [0.62, '#f5f4f1'],
        [1, '#d5d4d0'],
      ])
      band(0.166, [
        [0, '#faf9f7'],
        [0.42, '#f6f4f3'],
        [1, '#efeeed'],
      ])
      // Reflected light on the left rail and the subtle falloff at the
      // opposite corner are part of the shell, never the light program.
      ctx.fillStyle = gradient(x0, y0, x0 + W, y0 + L, [
        [0, '#ffffff6b'],
        [0.23, '#ffffff08'],
        [0.74, '#ffffff00'],
        [1, '#948d8424'],
      ])
      ctx.fill()
      ctx.save()
      ctx.scale(0.008, 0.008)
      ctx.globalAlpha = 0.46
      ctx.fillStyle = metalFinish(ctx)
      ctx.fill()
      ctx.restore()
      // The projection cache includes ambient occlusion, but leaves all
      // of the live lights, the lock indicators and the encoder interactive.
      const holes = aulaOpenings()
      const unit = Math.abs(ctx.getTransform().a)
      ctx.save()
      ctx.shadowBlur = unit * 0.146
      ctx.shadowOffsetY = unit * 0.043
      ctx.shadowOffsetX = unit * 0.014
      ctx.shadowColor = 'rgba(36,30,27,.27)'
      ctx.fillStyle = '#202025'
      ctx.fill(holes)
      ctx.restore()
      ctx.lineWidth = 0.065
      ctx.strokeStyle = gradient(0, 0, 0, H, [
        [0, '#a4a19e'],
        [0.48, '#d2d1ce'],
        [1, '#ffffff'],
      ])
      ctx.stroke(holes)
      ctx.lineWidth = 0.036
      ctx.strokeStyle = '#777674'
      ctx.stroke(holes)
      ctx.fillStyle = '#0d0e10'
      ctx.fill(holes)
      ctx.restore()
    }

    // One continuous cut-out under the staggered typing block and arrows.
    // The thin lands around the navigation column remain part of the deck.
    let aulaAperture
    function aulaOpenings() {
      if (aulaAperture) return aulaAperture
      const path = new Path2D()
      function well(x, y, w, h) {
        path.roundRect(x - 0.009, y - 0.011, w + 0.018, h + 0.022, 0.045)
      }
      well(0, 0, 1, 1)
      well(2, 0, 4, 1)
      well(6.5, 0, 4, 1)
      well(11, 0, 4, 1)
      well(15.18, 0, 1, 1)
      well(16.35, 0, 2, 1)
      well(15.18, 1.26, 1, 3)
      well(16.35, 1.26, 4, 5)
      const contour = [
        [-0.02, 1.239],
        [15.02, 1.239],
        [15.02, 5.239],
        [16.02, 5.239],
        [16.02, 6.281],
        [12.98, 6.281],
        [12.98, 5.28],
        [12.52, 5.28],
        [12.52, 6.281],
        [-0.02, 6.281],
      ]
      path.moveTo(-0.02, 3)
      contour.forEach(([x, y], i) => path.arcTo(x, y, ...contour[(i + 1) % contour.length], 0.055))
      path.closePath()
      aulaAperture = path
      return path
    }
    // Cache one exact device-pixel chassis image only after the same
    // projection is painted twice. While a camera is transitioning we render
    // the real mesh directly and do not allocate another backing canvas.
    // Key travel, needle/dial, indicators and RGB all remain live.
    let aulaChassis = null,
      aulaChassisKey = '',
      aulaLastPose = ''
    function chassisLayer(ctx, p) {
      const t = ctx.getTransform(),
        w = ctx.canvas.width,
        h = ctx.canvas.height
      // Bound the sole texture to 48 MB at RGBA8. On larger displays the
      // exact original vector path is used; there is no resolution fallback.
      // In the unlit state retain direct vectors. Repeated Canvas readbacks
      // can switch Chromium's backing to software, where the composite
      // texture antialiases differently. This preserves the dark silhouette.
      if (p.ledPower === 0) {
        paintAulaChassis(ctx, p)
        return
      }
      if (w * h > 12000000) {
        aulaChassis = null
        aulaChassisKey = ''
        aulaLastPose = ''
        paintAulaChassis(ctx, p)
        return
      }
      const pose = [w, h, t.a, t.b, t.c, t.d, t.e, t.f, p.ux, p.uy, p.tilt, p.shear, p.r, ...p.xy(0, 0)].join(
        ':'
      )
      if (aulaChassisKey !== pose) {
        if (aulaLastPose !== pose) {
          aulaLastPose = pose
          paintAulaChassis(ctx, p)
          return
        }
        if (!aulaChassis) aulaChassis = document.createElement('canvas')
        if (aulaChassis.width !== w) aulaChassis.width = w
        if (aulaChassis.height !== h) aulaChassis.height = h
        const c = aulaChassis.getContext('2d')
        c.setTransform(1, 0, 0, 1, 0, 0)
        c.clearRect(0, 0, w, h)
        c.setTransform(t.a, t.b, t.c, t.d, t.e, t.f)
        paintAulaChassis(c, p)
        aulaChassisKey = pose
      }
      aulaLastPose = pose
      ctx.save()
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      ctx.drawImage(aulaChassis, 0, 0)
      ctx.restore()
    }
    function aulaCaseSurface(ctx, p) {
      chassisLayer(ctx, p)
      const { ux: u, uy, tilt, shear, columns: C, levels: H, insetY: by } = p
      const [x, y] = p.xy(0, 0)
      ctx.save()
      ctx.transform(u, u * tilt, uy * shear, uy, x, y)
      if (p.ledPower > 0) {
        ctx.save()
        ctx.clip(aulaOpenings())
        ctx.globalAlpha = Math.pow(p.ledPower, 0.63)
        ctx.drawImage(aulaRGBPlate(), -0.15, -0.1, 20.8, 6.65)
        ctx.restore()
      }
      const lens = (cx, cy, w, h, light) => {
        const box = (width, height, dy, fill) => {
          ctx.fillStyle = fill
          ctx.beginPath()
          ctx.roundRect(cx - width / 2, cy - height / 2 + dy, width, height, Math.min(width, height) * 0.46)
          ctx.fill()
        }
        box(w + 0.025, h + 0.025, 0.01, '#ffffffdb')
        box(w + 0.018, h + 0.018, -0.003, '#8f8e8d')
        box(w, h, 0, '#26262a')
        if (light) {
          ctx.save()
          ctx.shadowColor = light
          ctx.shadowBlur = u * 0.115
          box(w * 0.86, h * 0.94, 0.001, light)
          ctx.restore()
        }
        box(w * 0.48, h * 0.84, 0, light ? '#ffffffaf' : '#ffffff21')
      }
      lens(1.48, 0.5, 0.097, 0.832, p.ledPower ? '#7dffdf' : null)
      lens(16.84, 1.127, 0.137, 0.06, aulaDial.num ? '#f2423c' : null)
      lens(-0.173, 3.54, 0.052, 0.13, lockLamp ? '#60e092' : null)
      drawAulaEncoder(ctx, p, 19.86, 0.445)
      ctx.restore()
      if (p.ledPower > 0 && p.r > 0.025) {
        // The narrow translucent seam is only visible from the side.
        const Y = H + by - 0.07,
          z = -p.depthAt(Y) * u * 0.856
        const a = p.xy(0.02, Y, z),
          b = p.xy(C + 0.02, Y, z)
        const seam = ctx.createLinearGradient(...a, ...b)
        for (let j = 0; j <= 32; j++) seam.addColorStop(j / 32, 'rgb(' + aulaLedAt((C * j) / 32, 5.92) + ')')
        ctx.save()
        ctx.strokeStyle = seam
        ctx.globalAlpha = p.ledPower * p.r
        ctx.lineWidth = clamp(0.018 * u, 0.5, 1.8)
        ctx.beginPath()
        ctx.moveTo(...a)
        ctx.lineTo(...b)
        ctx.stroke()
        ctx.restore()
      }
    }

    // The PCB uses south-facing emitters. This procedural light-transport
    // tile models a dark switch plate, overlapping point sources, falloff,
    // adjoining diffuse wells and small white caustic cores. It is not a
    // screenshot or remote asset. Effect palettes are deliberately identified
    // as specimen previews, not claims about exact embedded firmware effects.
    const aulaPalette = [
      [0, [66, 229, 125]],
      [1.2, [163, 228, 100]],
      [2.5, [255, 199, 62]],
      [3.7, [255, 111, 102]],
      [4.9, [253, 101, 206]],
      [6.4, [174, 126, 255]],
      [8, [106, 132, 255]],
      [9.8, [119, 150, 255]],
      [11.3, [165, 128, 255]],
      [13, [237, 115, 254]],
      [14.5, [255, 92, 176]],
      [15.6, [254, 97, 96]],
      [16.8, [255, 167, 84]],
      [18.2, [217, 236, 118]],
      [19.9, [90, 227, 144]],
      [22, [87, 235, 174]],
    ]
    const aulaEffectNames = [
      'Spectrum',
      'Ice',
      'Sunset',
      'Ocean',
      'Amethyst',
      'Mint',
      'Warm white',
      'Cool white',
      'Gold',
      'Rose',
      'Aurora',
      'Cyan–violet',
      'Blue–rose',
      'Ember',
      'Forest',
      'Monochrome',
    ]
    const aulaEffectColors = [
      null,
      [
        [79, 153, 255],
        [210, 246, 255],
      ],
      [
        [255, 81, 114],
        [255, 207, 100],
      ],
      [
        [38, 96, 238],
        [86, 233, 211],
      ],
      [
        [104, 68, 237],
        [237, 126, 255],
      ],
      [
        [53, 182, 117],
        [201, 255, 213],
      ],
      [
        [255, 226, 176],
        [255, 251, 238],
      ],
      [
        [196, 218, 249],
        [242, 249, 255],
      ],
      [
        [240, 166, 43],
        [255, 228, 120],
      ],
      [
        [255, 64, 123],
        [251, 179, 224],
      ],
      [
        [73, 232, 174],
        [155, 102, 255],
      ],
      [
        [52, 222, 239],
        [166, 85, 255],
      ],
      [
        [76, 126, 253],
        [255, 96, 171],
      ],
      [
        [199, 48, 30],
        [252, 144, 61],
      ],
      [
        [48, 123, 74],
        [134, 232, 109],
      ],
      [
        [148, 152, 166],
        [219, 222, 228],
      ],
    ]
    function aulaLedAt(x, y) {
      // Actual hardware flashes Caps Lock and Win green in Game mode and
      // blue in Office mode. A single reduced-duration pulse signals change.
      if (
        aulaDial.flash &&
        ((x >= 0 && x < 1.78 && y >= 3.24 && y <= 4.27) || (x >= 1.25 && x <= 2.5 && y >= 5.24 && y <= 6.28))
      )
        return aulaDial.flash === 1 ? [45, 255, 124] : [65, 160, 255]
      const effect = aulaDial.effect
      if (effect) {
        const [a, b] = aulaEffectColors[effect],
          m = 0.5 + 0.5 * Math.sin(x * 0.29 + y * 0.53)
        return a.map((v, j) => Math.round(v + (b[j] - v) * m))
      }
      const n = clamp(x - 0.42 * y + 0.62, 0, 22),
        i = aulaPalette.findIndex(([v]) => v >= n)
      if (i <= 0) return aulaPalette[i === 0 ? 0 : aulaPalette.length - 1][1]
      const [at, a] = aulaPalette[i - 1],
        [next, b] = aulaPalette[i],
        t = (n - at) / (next - at)
      return a.map((v, j) => Math.round(v + (b[j] - v) * t))
    }
    let aulaPlateMaterial = null,
      aulaPlateEffect = -1
    function aulaRGBPlate() {
      const pose = aulaDial.effect + aulaEffectNames.length * aulaDial.flash
      if (aulaPlateMaterial && aulaPlateEffect === pose) return aulaPlateMaterial
      const img = document.createElement('canvas'),
        res = 74
      img.width = Math.ceil(20.8 * res)
      img.height = Math.ceil(6.65 * res)
      const g = img.getContext('2d')
      g.setTransform(
        img.width / 20.8,
        0,
        0,
        img.height / 6.65,
        (0.15 * img.width) / 20.8,
        (0.1 * img.height) / 6.65
      )
      const rgb = (c, a = 1) => 'rgba(' + c.join(',') + ',' + a + ')'
      g.fillStyle = '#0a0a11'
      g.fillRect(-0.15, -0.1, 20.8, 6.65)
      g.globalCompositeOperation = 'screen'
      // A low diffuse skirt around each switch and a much tighter, off-axis
      // pool in front of it. No flat strip of colour underneath a whole row.
      for (const k of caps) {
        const count = k.w >= 4 ? 3 : k.w > 2 ? 2 : 1
        for (let i = 0; i < count; i++) {
          const x = k.x + (k.w * (i + 0.5)) / count,
            y = k.y + k.h
          const c = aulaLedAt(x, y - 0.15)
          const light = c.map((v) => Math.max(0, Math.round(v * 1.17 - 38)))
          g.save()
          g.translate(x, y - 0.018)
          g.scale(Math.min(1.5, k.w / count), Math.min(1.26, k.h))
          const scatter = g.createRadialGradient(0, -0.17, 0.003, 0, -0.17, 0.91)
          scatter.addColorStop(0, rgb(light, 0.93))
          scatter.addColorStop(0.51, rgb(light, 0.47))
          scatter.addColorStop(0.71, rgb(light, 0.23))
          scatter.addColorStop(1, rgb(light, 0))
          g.fillStyle = scatter
          g.fillRect(-0.92, -1.1, 1.84, 1.86)
          g.scale(1, 0.36)
          const hot = g.createRadialGradient(0, 0.026, 0.004, 0, 0.026, 0.51)
          hot.addColorStop(0, '#ffffff')
          hot.addColorStop(0.125, '#ffffffc0')
          hot.addColorStop(0.34, rgb(c, 0.91))
          hot.addColorStop(0.63, rgb(light, 0.48))
          hot.addColorStop(1, rgb(light, 0))
          g.fillStyle = hot
          g.fillRect(-0.52, -0.51, 1.04, 1.07)
          g.restore()
        }
      }
      aulaPlateEffect = pose
      return (aulaPlateMaterial = img)
    }

    // The F99 knob has a recessed pale centre and two differently angled
    // metal surfaces. Reflections follow the stationary light, machining
    // marks rotate with the barrel, the arc appears only during adjustments.
    function drawAulaEncoder(ctx, p, cx, cy) {
      const rad = 0.598,
        down = aulaDial.down
      const z = p.zScale * (0.56 - 0.075 * down) + (0.044 - 0.035 * down) * (1 - p.r)
      const lift = (z * p.ux) / (p.uy * (1 - p.tilt * p.shear)),
        dx = (lift * p.uy * p.shear) / p.ux
      const top = cy - lift,
        X = cx + dx
      const disk = (x, y, r, fill) => {
        ctx.beginPath()
        ctx.arc(x, y, r, 0, Math.PI * 2)
        ctx.fillStyle = fill
        ctx.fill()
      }
      const sweep = (angle, stops) => {
        const grad = ctx.createConicGradient(angle, X, top)
        for (const [t, s] of stops) grad.addColorStop(t, s)
        return grad
      }
      const cuts = [
        [0, '#737679'],
        [0.065, '#fdfdfb'],
        [0.154, '#a1a5a9'],
        [0.2, '#56585b'],
        [0.235, '#8e9296'],
        [0.352, '#fcfcf7'],
        [0.418, '#dadcd9'],
        [0.48, '#6a6e71'],
        [0.522, '#afb4b7'],
        [0.645, '#fcfcfa'],
        [0.743, '#d7dcdf'],
        [0.834, '#878c8f'],
        [0.882, '#f3f5f5'],
        [0.96, '#a8aeb0'],
        [1, '#737679'],
      ]
      ctx.save()
      const shadow = ctx.createRadialGradient(cx + 0.07, cy + 0.061, 0.42, cx + 0.064, cy + 0.083, 0.87)
      shadow.addColorStop(0, '#2c2522ac')
      shadow.addColorStop(0.38, '#352e2969')
      shadow.addColorStop(0.7, '#3e373329')
      shadow.addColorStop(1, '#40353100')
      disk(cx + 0.065, cy + 0.075, 0.88, shadow)
      disk(cx, cy + 0.018, 0.622, '#ffffff8c')
      disk(cx, cy, 0.616, '#3b3b40')
      const wall = aulaGradient(ctx, cx - rad, cy, cx + rad, cy, [
        [0, '#6d7172'],
        [0.11, '#ebedec'],
        [0.27, '#c7caca'],
        [0.58, '#83868a'],
        [0.7, '#45484b'],
        [0.88, '#9b9d9f'],
        [0.972, '#707174'],
        [1, '#48484b'],
      ])
      const A = (p.shear * p.uy) / p.ux,
        theta = Math.atan2(1, A)
      ctx.beginPath()
      ctx.arc(cx, cy, rad, theta - Math.PI / 2, theta + Math.PI / 2)
      ctx.arc(X, top, rad, theta + Math.PI / 2, theta + (3 * Math.PI) / 2)
      ctx.closePath()
      ctx.fillStyle = wall
      ctx.fill()
      const spin = aulaDial.turn * 0.115
      for (let j = 0; j < 116 && p.r > 0.04; j++) {
        const t = (j * Math.PI) / 58 + spin
        const Y = Math.sin(t),
          xx = Math.cos(t)
        if (Y - A * xx < 0.08) continue
        const sy = rad * Y,
          sx = rad * xx
        ctx.beginPath()
        ctx.moveTo(X + sx, top + sy)
        ctx.lineTo(cx + sx, cy + sy)
        ctx.lineWidth = 0.0065
        ctx.strokeStyle = j % 2 ? '#ffffff64' : '#11151a63'
        ctx.stroke()
      }
      disk(X, top, rad, sweep(-0.44, cuts))
      disk(X, top, 0.579, sweep(1.43, cuts))
      ctx.save()
      ctx.translate(X, top)
      ctx.rotate(spin)
      ctx.scale(0.006, 0.006)
      ctx.globalAlpha = 0.92
      ctx.fillStyle = metalFinish(ctx)
      ctx.fill()
      ctx.restore()
      disk(X, top, 0.526, sweep(0.73, cuts))
      disk(
        X,
        top,
        0.511,
        sweep(1.14, [
          [0, '#f9faf9'],
          [0.21, '#ffffff'],
          [0.34, '#cfd3d4'],
          [0.43, '#eaeeee'],
          [0.53, '#64676a'],
          [0.6, '#323235'],
          [0.68, '#878b8d'],
          [0.82, '#e0e5e6'],
          [1, '#f9faf9'],
        ])
      )
      disk(X, top, 0.403, '#626366')
      disk(X, top, 0.393, '#ffffff')
      disk(
        X,
        top + 0.003,
        0.381,
        aulaGradient(ctx, X - 0.36, top - 0.36, X + 0.29, top + 0.38, [
          [0, '#e4e3df'],
          [0.3, '#f5f4f1'],
          [0.72, '#e9e9e6'],
          [1, '#dbdcd9'],
        ])
      )
      // Subtle circular tool marks on the rim, clear of the ceramic insert.
      ctx.lineWidth = 0.003
      for (let j = 0; j < 8; j++) {
        ctx.strokeStyle = j % 2 ? '#ffffff8a' : '#45444855'
        ctx.beginPath()
        ctx.arc(X, top, 0.531 + j * 0.006, spin + 0.36, spin + 6.01)
        ctx.stroke()
      }
      if (!aulaDialStatus.hidden) {
        const level = aulaDial.mode === 'light' ? aulaDial.light : aulaDial.muted ? 0 : aulaDial.volume
        const start = Math.PI * 0.7,
          span = Math.PI * 1.6
        ctx.lineCap = 'round'
        ctx.lineWidth = 0.031
        ctx.strokeStyle = '#00000039'
        ctx.beginPath()
        ctx.arc(X, top, 0.687, start, start + span)
        ctx.stroke()
        ctx.strokeStyle = '#292a2b'
        ctx.beginPath()
        ctx.arc(X, top, 0.687, start, start + (span * level) / 100)
        ctx.stroke()
      }
      ctx.restore()
      // The physical button sinks when pressed. Leave its hit area and pivot
      // at rest so a click near the edge cannot accidentally register a turn.
      const pos = p.xy(cx, cy, (p.zScale * 0.56 + 0.044 * (1 - p.r)) * p.ux)
      const size = (rad + 0.065) * 2
      const box = [...pos, Math.max(23, size * p.ux), Math.max(23, size * p.uy)]
      if (!aulaDial.box || box.some((v, i) => v !== aulaDial.box[i])) {
        const [left, top, width, height] = box.map((v) => v + 'px')
        Object.assign(aulaDialBtn.style, { left, top, width, height })
        aulaDial.box = box
      }
      if (aulaDialBtn.hidden) aulaDialBtn.hidden = false
    }
