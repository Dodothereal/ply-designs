    // Keep heat independent of the F99's optional multicolour light.
    function aulaHeatColor(q) {
      return (
        'rgb(' +
        [143, 85, 40].map((v, i) => Math.round(mix(v, [255, 210, 133][i], Math.sqrt(q)))).join(',') +
        ')'
      )
    }
    function aulaLegendPaint() {
      const el = $k('.kd-legend canvas')
      if (el.dataset.profile === 'aula') return
      el.dataset.profile = 'aula'
      const w = 102,
        h = 8
      el.width = w * 2
      el.height = h * 2
      const ctx = el.getContext('2d')
      ctx.scale(2, 2)
      const steps = 13
      for (let n = 0; n < steps; n++) {
        const q = intensity(n, steps - 1),
          x = (n * w) / steps
        const ww = w / steps - 1.8
        roundPath(ctx, x, 0, ww, h, 1.65)
        ctx.fillStyle = '#35312d'
        ctx.fill()
        if (q) {
          ctx.fillStyle = aulaHeatColor(q)
          roundPath(ctx, x, h * (1 - q), ww, h * q, Math.min(1.65, h * q * 0.5))
          ctx.fill()
        }
      }
    }
