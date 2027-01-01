    // One world unit is one 19.05 mm switch pitch. The documented length,
    // width and overall rear height are 406.76 × 139.31 × 43.28 mm. Body
    // thickness and sculpted cap heights below are photo-derived estimates,
    // not unverified CAD measurements. A single affine camera projects paint,
    // hit-testing, control targets, and all exported imagery.
    function aulaProjection(w, h, r) {
      const columns = 20.35,
        levels = 6.26
      const insetX = (406.76 / 19.05 - columns) / 2,
        insetY = (139.31 / 19.05 - levels) / 2
      const yaw = 0.084 * r,
        elevation = Math.PI / 2 - 0.635 * r
      const tilt = Math.tan(yaw) * Math.sin(elevation),
        slope = -Math.tan(yaw)
      const pitchRatio = Math.sin(elevation)
      const zScale = Math.sin(0.635 * r) / Math.cos(yaw)
      const x0 = -insetX,
        x1 = columns + insetX,
        y0 = -insetY,
        y1 = levels + insetY
      const stockHeightAt = (y) => mix(1.63, 1.04, clamp((y - y0) / (y1 - y0)))
      const depthAt = (y) => 0.076 * (1 - r) + zScale * stockHeightAt(y)
      const crown = zScale * 0.96
      const points = []
      for (const x of [x0, x1])
        for (const y of [y0, y1]) {
          points.push([x + slope * (y - levels / 2), pitchRatio * y + tilt * (x - columns / 2) - crown])
          points.push([x + slope * (y - levels / 2), pitchRatio * y + tilt * (x - columns / 2) + depthAt(y)])
        }
      const left = Math.min(...points.map((a) => a[0])),
        right = Math.max(...points.map((a) => a[0]))
      const top = Math.min(...points.map((a) => a[1])),
        bottom = Math.max(...points.map((a) => a[1]))
      const guardX = clamp(w * 0.005, 2, 12),
        guardY = clamp(h * 0.023, 3, 18)
      const ux = Math.max(0.5, Math.min((w - 2 * guardX) / (right - left), (h - 2 * guardY) / (bottom - top)))
      const uy = ux * pitchRatio
      const a = w / 2 - ((right + left) * ux) / 2,
        b = h / 2 - ((top + bottom) * ux) / 2
      return {
        aula: true,
        ux,
        uy,
        r,
        columns,
        levels,
        tilt,
        shear: slope / pitchRatio,
        step: ux * 0.064,
        edge: ux * (0.052 + zScale * 0.145),
        extra: 0,
        margin: ux * insetX,
        insetX,
        insetY,
        depth: depthAt(y1),
        crown,
        zScale,
        depthAt,
        ledPower: (aulaDial.light / 100) * (1 - 0.96 * camera.q),
        xy: (x, y, z = 0) => [
          a + ux * (x + slope * (y - levels / 2)),
          b + uy * y + ux * tilt * (x - columns / 2) - z,
        ],
      }
    }
    function aulaProjectionShape(p, k, level, offset) {
      const { ux, uy, r } = p
      // Widen the channels during a shortcut trace. On the overhead board a
      // press moves the crown within its stationary skirt, never the socket.
      const gx = 0.042 + 0.081 * camera.q,
        gy = 0.046 + 0.086 * camera.q
      const row = k.y < 1 ? 0 : Math.round(k.y - 0.26)
      const profile = [0.642, 0.607, 0.55, 0.507, 0.488, 0.54][Math.min(5, row)]
      const stockZ = ux * p.zScale * profile
      const dataZ = ux * p.zScale * 0.39 * Math.pow(level, 0.83) * r
      const z = Math.max(0, stockZ + dataZ - offset * r)
      const [a, b] = p.xy(k.x + gx / 2, k.y + gy / 2, z)
      const w = ux * (k.w - gx),
        h = uy * (k.h - gy)
      const corners = [
        [a, b],
        [a + w, b + w * p.tilt],
        [a + w + h * p.shear, b + w * p.tilt + h],
        [a + h * p.shear, b + h],
      ]
      const cx = (corners[0][0] + corners[2][0]) / 2,
        cy = (corners[0][1] + corners[2][1]) / 2
      return {
        a,
        b,
        w,
        h,
        z,
        row,
        dataZ,
        travelY: offset * (1 - r),
        cx,
        cy,
        corners,
        p,
        k,
        level,
        notch: null,
        rad: Math.min(w, h) * 0.085,
      }
    }
