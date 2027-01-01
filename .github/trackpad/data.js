    // Coordinates are normalized to the glass, with the origin at top left.
    // A gesture belongs to the zone where it began. Its *whole path* can
    // warm the map, but the timeline and the ranking count it just once.
    const WIDTH = 160,
      HEIGHT = 114.9
    const zones = [
      'Top left',
      'Top center',
      'Top right',
      'Middle left',
      'Center',
      'Middle right',
      'Bottom left',
      'Bottom center',
      'Bottom right',
    ]
    const directions = ['Up', 'Up right', 'Right', 'Down right', 'Down', 'Down left', 'Left', 'Up left']
    const swiped = e => e.k === 'swipe' || e.k === 'scroll'
    const zoneOf = ([x, y]) => Math.min(2, Math.floor(y * 3)) * 3 + Math.min(2, Math.floor(x * 3))
    const distance = (a, b) => Math.hypot((a[0] - b[0]) * WIDTH, (a[1] - b[1]) * HEIGHT)
    function bearing(e) {
      const [x, y] = e.p[0],
        end = e.p.at(-1)
      return (Math.round((Math.atan2((end[0] - x) * WIDTH, (y - end[1]) * HEIGHT) * 4) / Math.PI) + 8) % 8
    }
    function randomStream(seed) {
      return () => {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
        return seed / 4294967296
      }
    }
    const sampleDays = new Map()
    function sampleDay(date) {
      if (sampleDays.has(date)) return sampleDays.get(date)
      const day = new Date(date)
      const random = randomStream(Date.UTC(day.getFullYear(), day.getMonth(), day.getDate()) / dayMs)
      const normal = () => (random() + random() + random() + random() - 2) * 1.72
      const crop = n => +clamp(n, 0.018, 0.982).toFixed(4)
      // Independent daily shifts in reach, handedness and work hours keep
      // changes of range visible without ever sampling the user's input.
      const shift = normal() * 0.028,
        hourOffset = normal() * 0.55
      const count = Math.round((510 + 465 * random()) * ([0, 6].includes(day.getDay()) ? 0.5 : 1))
      const sessions = [9.4, 10.7, 11.6, 14.2, 15.6, 16, 18.5, 21.3]
      const rows = []
      for (let i = 0; i < count; i++) {
        const hour = clamp(
          sessions[Math.floor(random() * sessions.length)] + hourOffset + normal() * 0.78,
          0,
          23.99
        )
        const t = +new Date(day.getFullYear(), day.getMonth(), day.getDate(), 0, 0, Math.floor(hour * 3600))
        const hand = random(),
          swipe = random() < (hour < 13 ? 0.38 : 0.47)
        if (!swipe) {
          const right = random() < 0.123
          const [cx, cy, rx, ry] = right
            ? [0.76, 0.764, 0.057, 0.059]
            : hand < 0.38
              ? [0.344, 0.69, 0.075, 0.068]
              : hand < 0.72
                ? [0.524, 0.55, 0.082, 0.084]
                : hand < 0.89
                  ? [0.244, 0.758, 0.051, 0.059]
                  : [0.48, 0.46, 0.205, 0.192]
          const v = normal()
          rows.push({
            t,
            k: right ? 'secondary' : 'click',
            d: Math.round(68 + random() * 117),
            p: [[crop(cx + shift + normal() * rx - v * 0.032), crop(cy + v * ry)]],
          })
          continue
        }
        const vertical = hand < 0.68,
          sign = random() < 0.56 ? -1 : 1
        const reach = 0.08 + random() * 0.331
        const dx = vertical ? normal() * 0.041 + 0.048 : reach
        const dy = vertical ? -reach * 1.24 : normal() * 0.045
        const ox = clamp(
          (vertical ? 0.64 : 0.395) + shift + normal() * (vertical ? 0.071 : 0.1),
          0.07 + Math.abs(dx) / 2,
          0.93 - Math.abs(dx) / 2
        )
        const oy = clamp(
          (vertical ? 0.403 : 0.34) + normal() * 0.092,
          0.07 + Math.abs(dy) / 2,
          0.93 - Math.abs(dy) / 2
        )
        const curve = (0.038 + random() * 0.102) * (random() < 0.72 ? -1 : 1)
        const p = []
        for (let j = 0; j <= 10; j++) {
          const u = (j / 10 - 0.5) * sign
          const bend = curve * (1 - 4 * u * u)
          p.push([crop(ox + dx * u + dy * bend), crop(oy + dy * u - dx * bend)])
        }
        rows.push({ t, k: 'swipe', d: Math.round(115 + reach * 385 + random() * 166), p })
      }
      rows.sort((a, b) => a.t - b.t)
      sampleDays.set(date, rows)
      return rows
    }
    const firstDay = t => dayAt(t, 0)
    const daysBetween = (a, b) => Math.round((b - a) / dayMs)
    const countFmt = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format
    const percent = (n, total) => (total ? +((100 * n) / total).toFixed(1) + '%' : '0%')
    const short = n => (n >= 1000 ? +(n / 1000).toFixed(1) + 'k' : String(n))
    const periodText = (a, b) =>
      a === b
        ? fmtDate(a, { month: 'short', day: 'numeric', year: 'numeric' })
        : fmtDate(a, {
            month: 'short',
            day: 'numeric',
            year: new Date(a).getFullYear() === new Date(b).getFullYear() ? undefined : 'numeric',
          }) +
          ' – ' +
          fmtDate(b, { month: 'short', day: 'numeric', year: 'numeric' })
    function bounds() {
      if (source === 'sample') return [dayAt(currentDay(), -59), currentDay()]
      const a = sources[source]
      if (!a?.length) return [currentDay(), currentDay()]
      return [firstDay(a[0].t), firstDay(a.at(-1).t)]
    }
    function entries(a, b) {
      if (source !== 'sample') {
        const end = dayAt(b, 1)
        return sources[source].filter(e => e.t >= a && e.t < end)
      }
      const rows = []
      for (let d = Math.max(bounds()[0], a); d <= b; d = dayAt(d, 1)) rows.push(...sampleDay(d))
      return rows
    }
    function inMode(event) {
      if (mode === 'map') return true
      return swiped(event) === (mode === 'swipes')
    }
    function summarize(events) {
      const n = Array(9).fill(0),
        angles = Array(8).fill(0)
      let swipes = 0,
        right = 0
      for (const e of events) {
        n[zoneOf(e.p[0])]++
        if (swiped(e)) {
          swipes++
          angles[bearing(e)]++
        } else if (e.k === 'secondary') right++
      }
      return { events, n, angles, total: events.length, swipes, clicks: events.length - swipes, right }
    }
    function timeSeries(a, b, events) {
      const days = daysBetween(a, b) + 1
      const hourly = chart === 'hour',
        matrix = chart === 'week'
      const scale = days <= 7 ? 24 : days <= 31 ? 4 : 1
      const bins = Array(hourly ? 24 : matrix ? 168 : days * scale).fill(0)
      const index = e => {
        const time = new Date(e.t),
          hour = time.getHours()
        if (hourly) return hour
        if (matrix) return ((time.getDay() + 6) % 7) * 24 + hour
        return daysBetween(a, firstDay(e.t)) * scale + Math.floor((hour * scale) / 24)
      }
      const label = i => {
        const h = Math.floor(((i % scale) * 24) / scale)
        if (matrix)
          return (
            ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][Math.floor(i / 24)] +
            ' · ' +
            pad2(i % 24) +
            ':00'
          )
        if (hourly) return pad2(i) + ':00'
        return fmtDate(dayAt(a, Math.floor(i / scale))) + (scale > 1 ? ' · ' + pad2(h) + ':00' : '')
      }
      for (const e of events) bins[index(e)]++
      const max = Math.max(...bins)
      return { bins, index, label, matrix, hourly, days, max, peak: bins.indexOf(max) }
    }
    function snapshot() {
      const [lo, hi] = bounds()
      end = clamp(end, lo, hi)
      if (span === 'all') end = hi
      const start = span === 'all' ? lo : span === 'custom' ? customStart : dayAt(end, 1 - +span)
      const inPeriod = entries(start, end).filter(inMode)
      const inZone = e => zone == null || zone === zoneOf(e.p[0])
      const series = timeSeries(start, end, inPeriod.filter(inZone))
      const activeRows = brush
        ? inPeriod.filter(e => {
            const i = series.index(e)
            return i >= brush[0] && i <= brush[1]
          })
        : inPeriod
      const map = summarize(activeRows)
      const detail = zone == null ? map : summarize(activeRows.filter(inZone))
      const prev = dayAt(start, -series.days)
      const previous =
        !brush && prev >= lo && !session
          ? entries(prev, dayAt(start, -1)).filter(e => inMode(e) && inZone(e)).length
          : 0
      return { lo, hi, start, end, map, detail, series, previous }
    }
