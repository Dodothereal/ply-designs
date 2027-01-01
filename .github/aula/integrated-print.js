    const aulaPairs = {
      Backquote: ['~', '`'],
      Digit1: ['!', '1'],
      Digit2: ['@', '2'],
      Digit3: ['#', '3'],
      Digit4: ['$', '4'],
      Digit5: ['%', '5'],
      Digit6: ['^', '6'],
      Digit7: ['&', '7'],
      Digit8: ['*', '8'],
      Digit9: ['(', '9'],
      Digit0: [')', '0'],
      Minus: ['_', '−'],
      Equal: ['+', '='],
      BracketLeft: ['{', '['],
      BracketRight: ['}', ']'],
      Backslash: ['|', '\\'],
      Semicolon: [':', ';'],
      Quote: ['"', "'"],
      Comma: ['<', ','],
      Period: ['>', '.'],
      Slash: ['?', '/'],
    }
    const aulaShort = {
      Escape: 'Esc',
      ControlLeft: 'Ctrl',
      ControlRight: 'Ctrl',
      AltLeft: 'Alt',
      AltRight: 'Alt',
      MetaLeft: 'Win',
      MetaRight: 'Win',
      Fn: 'Fn',
      CapsLock: 'Caps Lock',
      Home: 'Home',
      PageUp: 'PgUp',
      PageDown: 'PgDn',
      Delete: 'Delete',
      ScrollLock: 'Scroll',
      NumLock: 'Lock',
      NumpadDivide: '÷',
      NumpadMultiply: '×',
      NumpadSubtract: '−',
      NumpadAdd: '+',
    }
    const aulaNav = ['Ins', 'End', '↓', 'PgDn', '←', '', '→', 'Home', '↑', 'PgUp']
    const aulaArrow = { ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓' }

    // A round-ended alphabet drawn on a ten-unit cap line. Fixed geometry
    // keeps the top print and the small keypad numerals sharp at fractional
    // scales, independent of symbol fonts or the host's fallback typeface.
    const aulaLetters = {
      A: 'M0 10 4.1.4Q4.5-.55 4.9.4L9 10M1.9 6.3H7',
      B: 'M.3 10V0H5Q8 0 8 2.45T5 4.9H.3M5 4.9Q8.45 4.9 8.45 7.45T5 10H.3',
      C: 'M8.7 2C7.2-.5 3.9-.5 2 1S-.15 6 1.4 8.25C3.2 10.77 7.4 10.6 8.85 7.75',
      D: 'M.35 0H3.9C10.8 0 10.8 10 3.9 10H.35Z',
      E: 'M7.8 0H.3V10H8M.3 4.78H6.65',
      F: 'M.4 10V0H7.8M.4 5H6.55',
      G: 'M8.9 2.15C6.4-1.65.1-.45.1 5 .1 11.4 9.1 11.65 9.1 5.55H5.4',
      H: 'M.25 0V10M8.6 0V10M.25 4.95H8.6',
      I: 'M.4 0V10',
      J: 'M7 0V6.35C7 11 1.2 11.25.25 7.62',
      K: 'M.35 0V10M8.35 0 .35 6.95M3.55 4.2 8.6 10',
      L: 'M.35 0V10H7.6',
      M: 'M.15 10V.35Q.15-.3.65.5L5.15 8.55 9.7.5Q10.15-.3 10.15.35V10',
      N: 'M.2 10V.25Q.2-.3.7.35L8.25 9.7Q8.75 10.3 8.75 9.65V0',
      O: 'M4.85 0C11.3 0 11.3 10 4.85 10S-1.6 0 4.85 0Z',
      P: 'M.3 10V0H4.9C9.4 0 9.4 5.95 4.9 5.95H.3',
      Q: 'M4.85 0C11.3 0 11.3 10 4.85 10S-1.6 0 4.85 0ZM6.1 6.95 9.6 10.65',
      R: 'M.3 10V0H5C9.3 0 9.3 5.55 5 5.55H.3M5 5.55 8.55 10',
      S: 'M7.85 2C6.8-.9.4-.7.4 2.46.4 5.96 8.05 3.8 8.05 7.35 8.05 10.69 1.5 10.96.05 7.9',
      T: 'M0 0H9.2M4.6 0V10',
      U: 'M.15 0V5.95C.15 11.4 8.6 11.4 8.6 5.95V0',
      V: 'M0 0 4.15 9.7Q4.38 10.3 4.69 9.7L8.9 0',
      W: 'M0 0 2.55 9.6Q2.7 10.3 3 9.6L6.1 1.65 9.15 9.6Q9.4 10.3 9.62 9.6L12.1 0',
      X: 'M0 0 8.6 10M8.6 0 0 10',
      Y: 'M0 0 4.52 5.35 9.04 0M4.52 5.35V10',
      Z: 'M.25 0H8.25L.05 10H8.45',
      0: 'M3.85 0C8.95 0 8.95 10 3.85 10S-1.25 0 3.85 0Z',
      1: 'M.3 2.05Q2.5 1.85 3.25 0V10',
      2: 'M.3 2.55C1.05-.97 7.45-.85 7.45 2.4 7.45 5.9.45 5.7.15 10H7.75',
      3: 'M.35 2C1.65-1 7.2-.5 7.2 2.3Q7.2 4.85 3.9 4.85H3.2M3.9 4.85Q7.75 4.85 7.75 7.32C7.75 10.6 1.55 10.95 0 7.9',
      4: 'M5.2 0 .1 6.7H8.4M6.3 3.75V10',
      5: 'M7.15 0H1.2L.55 5C2.55 3.1 7.65 3 7.65 6.75S1.6 11 0 8.05',
      6: 'M7.35 1.9C6.2-1.1.15-.85.15 5.5.15 11.55 7.7 11.05 7.7 6.9S.4 2.65.4 6.9',
      7: 'M0 0H7.75Q3.1 5.45 2.9 10',
      8: 'M3.95 4.65C-.55 4.65-.55 0 3.95 0S8.45 4.65 3.95 4.65C-1.1 4.65-1.1 10 3.95 10S9 4.65 3.95 4.65Z',
      9: 'M.65 8.1C1.75 11.1 7.6 10.85 7.6 4.5 7.6-1.55.05-1.05.05 3.1S7.45 7.35 7.45 3.1',
    }
    // The short legends use the same terminals, a 7.15 unit x-height
    // and optical spacing. Compose one reusable path per printed word.
    const aulaLower = {
      a: 'M.7 4.1C1.6 2.2 6.35 2.32 6.35 5.1V10M6.35 5.95C3.45 6.4 0 5.55 0 8.15S5.65 10.74 6.35 7.2',
      b: 'M0 0V10M0 6.45C0 1.65 6.55 1.65 6.55 6.45S0 11.25 0 6.45',
      c: 'M6.25 4.35C4.45 1.45 0 2.83 0 6.4S4.45 11.4 6.25 8.55',
      d: 'M6.55 0V10M6.55 6.45C6.55 1.65 0 1.65 0 6.45S6.55 11.25 6.55 6.45',
      e: 'M.2 6.36H6.65C6.65 1.7 0 1.45 0 6.4 0 10.55 4.7 10.94 6.26 8.74',
      f: 'M1.9 10V2.35Q1.9 0 4.55 0M0 3.2H4.4',
      g: 'M6.55 2.85V9.7Q6.55 13.95 1 12.31M6.55 6.25C6.55 1.7 0 1.7 0 6.25S6.55 10.85 6.55 6.25',
      h: 'M0 0V10M0 6C.3 1.85 6 1.77 6 5.85V10',
      i: 'M.1 3V10M.1 0V.12',
      k: 'M0 0V10M5.88 2.95 0 8M2.45 5.93 6.1 10',
      l: 'M.1 0V10',
      m: 'M0 2.95V10M0 6C.15 1.75 5.2 1.9 5.2 5.9V10M5.2 6C5.45 1.9 10.37 1.75 10.37 5.9V10',
      n: 'M0 2.95V10M0 6C.3 1.85 6 1.77 6 5.85V10',
      o: 'M3.42 2.85C7.98 2.85 7.98 10 3.42 10S-1.14 2.85 3.42 2.85Z',
      p: 'M0 2.9V12.8M0 6.45C0 1.65 6.55 1.65 6.55 6.45S0 11.25 0 6.45',
      r: 'M0 2.95V10M0 6.3Q.45 2.85 3.95 2.85',
      s: 'M5.6 4.1C4.94 2.18.25 2.48.25 4.62S5.86 5.73 5.86 8 1 10.77 0 8.68',
      t: 'M1.9 .95V8.1Q1.9 10.12 4.32 9.91M0 3.1H4.2',
    }
    const aulaStamps = new Map(
      Object.entries({ ...aulaLetters, ...aulaLower }).map(([k, d]) => [k, new Path2D(d)])
    )
    const aulaWidths = {
      A: 9,
      B: 8.45,
      C: 8.85,
      D: 9,
      E: 8,
      F: 7.8,
      H: 8.6,
      I: 0.5,
      L: 7.6,
      P: 8.3,
      S: 8.05,
      T: 9.2,
      U: 8.6,
      W: 12.1,
      1: 3.25,
      4: 8.4,
      a: 6.35,
      b: 6.55,
      c: 6.25,
      d: 6.55,
      e: 6.65,
      f: 4.55,
      g: 6.55,
      h: 6,
      i: 0.25,
      k: 6.1,
      l: 0.25,
      m: 10.37,
      n: 6,
      o: 6.84,
      p: 6.55,
      r: 3.95,
      s: 5.86,
      t: 4.32,
    }
    const aulaLabels = new Map()
    function aulaWord(text) {
      if (aulaLabels.has(text)) return aulaLabels.get(text)
      const path = new Path2D(),
        marks = []
      let x = 0
      for (const char of text) {
        if (char === ' ') {
          x += 3.8
          continue
        }
        const glyph = aulaStamps.get(char)
        if (!glyph) return null
        marks.push([char, x])
        path.addPath(glyph, new DOMMatrix().translate(x, 0))
        x += (aulaWidths[char] ?? 7.75) + 3.5
      }
      const line = { path, width: x - 3.5, marks }
      aulaLabels.set(text, line)
      return line
    }
    // Paired marks have individual optical centres. Punctuation would sit
    // at wildly different heights if all symbols shared one font baseline.
    const aulaSymbols = {
      '~': 'M0 5.9Q1.5 2.85 5.5 5.05T11 4.2',
      '`': 'M1 2.7 4.2 5.55',
      '!': 'M1.3 0 1.48 6.25M1.48 9.78V10',
      '@': 'M10.55 8.85C5.65 12.65-1.25 9.68.4 3.98 2.38-2.85 13.06-1.31 12 4.9 11.48 8.01 7.46 8.58 8.05 5.92L8.61 2.67M8.25 4.6C8.7 1.37 4.15 2.14 3.56 5.16 2.83 8.95 7.72 8.35 8.25 4.6',
      '#': 'M3.3 0 1.45 10M7.9 0 6.05 10M.85 3.25H9.55M.1 6.75H8.8',
      $: 'M7.8 2.2C6.74-.53.4-.15.4 2.72.4 5.68 7.96 4.05 7.96 7.12 7.96 10.16 1.4 10.52 0 7.7M4.06-1.25V11.1',
      '%': 'M1.2 10 9.6 0M2.1 0C4.9 0 4.9 4.65 2.1 4.65S-.7 0 2.1 0M8.88 5.35C11.68 5.35 11.68 10 8.88 10S6.08 5.35 8.88 5.35',
      '^': 'M0 6.5 3.9.4 7.8 6.5',
      '&': 'M9.6 10 2.65 3.34C.86 1.65 2.45-.05 4.19-.05 6.43-.05 7.58 2.02 5.6 3.24 3.29 4.71.25 5.06.25 7.4.25 11.39 8.08 10.8 9.3 5.02',
      '÷': 'M0 5H9.7M4.85 .48V.83M4.85 9.17V9.52',
      '×': 'M.5 1.12 8.26 8.88M8.26 1.12 .5 8.88',
      '*': 'M4 0V8M.3 2 7.7 6M.3 6 7.7 2',
      '(': 'M4.6-.3Q.1 4.7 4.6 10.4',
      ')': 'M1.2-.3Q5.75 4.7 1.2 10.4',
      '+': 'M0 5H8.9M4.45.55V9.45',
      '=': 'M0 3H8.5M0 7.35H8.5',
      _: 'M0 6.5H10.6',
      '−': 'M0 5H7.4',
      '[': 'M4.5 0H1V10H4.5',
      ']': 'M.5 0H4V10H.5',
      '{': 'M4.75-.25Q2.65-.25 2.65 2V3Q2.65 5 .55 5 2.65 5 2.65 7V8Q2.65 10.25 4.75 10.25',
      '}': 'M.6-.25Q2.7-.25 2.7 2V3Q2.7 5 4.8 5 2.7 5 2.7 7V8Q2.7 10.25.6 10.25',
      '|': 'M1 0V10',
      '\\': 'M0 0 5 10',
      '/': 'M5 0 0 10',
      '<': 'M7.9 1.45 0 5 7.9 8.55',
      '>': 'M0 1.45 7.9 5 0 8.55',
      ':': 'M1 1.6V2M1 8V8.4',
      ';': 'M1 1.55V2M1.5 7.2Q2.1 8.9.3 10.3',
      ',': 'M1.65 6.3Q2 8.3.15 9.8',
      '.': 'M1.2 7.3V7.75',
      "'": 'M1.2 1.15V5.1',
      '"': 'M1.2 1.15V5.1M5.05 1.15V5.1',
      '?': 'M.3 2.3C.9-1 7.1-.9 7.1 2.3 7.1 4.55 3.4 4.6 3.4 6.55M3.4 9.8V10',
    }
    const aulaPunctuation = new Map(Object.entries(aulaSymbols).map(([k, d]) => [k, new Path2D(d)]))
    const aulaSignPaths = {
      shift: 'M6 .62 11.55 6.6H8.48V11.4H3.52V6.6H.45Z',
      calc: 'M2.4 6V2.8Q2.4 1 4.2 1H5M7 1H8Q9.6 1 9.6 2.8V9Q9.6 11 7.8 11H7M5 11H4.3Q2.4 11 2.4 9.2V5.45H9.6',
      arrow:
        'M.94 5.24H7.1L5.96 3.07Q5.5 2.15 6.58 2.63L11.32 5.42Q12.18 6 11.32 6.58L6.58 9.37Q5.5 9.85 5.96 8.93L7.1 6.76H.94A.76.76 0 0 1 .94 5.24Z',
    }
    const aulaSigns = Object.fromEntries(Object.entries(aulaSignPaths).map(([k, d]) => [k, new Path2D(d)]))
    function aulaMark(ctx, type, x, y, d) {
      ctx.save()
      ctx.translate(x + d * 0.5, y + d * 0.5)
      ctx.rotate(type === '↑' ? -Math.PI / 2 : type === '↓' ? Math.PI / 2 : type === '←' ? Math.PI : 0)
      ctx.scale(((type.startsWith('tab') ? 1.52 : 1) * d) / 12, d / 12)
      ctx.translate(-6, -6)
      ctx.lineWidth = 1.13
      ctx.lineJoin = 'round'
      if (type === 'shift' || type === 'calc') ctx.stroke(aulaSigns[type])
      else {
        if (type === 'return' || type === 'tab-L') {
          ctx.translate(12, 0)
          ctx.scale(-1, 1)
        }
        ctx.fill(aulaSigns.arrow)
        if (type === 'return' || type.startsWith('tab')) {
          const tab = type !== 'return',
            at = tab ? 11.8 : 0.94
          ctx.beginPath()
          ctx.moveTo(at, 1.9)
          ctx.lineTo(at, tab ? 10.1 : 6)
          ctx.lineWidth = 1.42
          ctx.stroke()
        }
      }
      ctx.restore()
    }
    function aulaPrint(ctx, g, m, ink, raw) {
      const { x, y, w, h, space, crown } = m,
        c = g.k.code
      const u = g.p.ux,
        compact = u < 30,
        digits = g.digits || 0
      const start = x + 7.9,
        top = y + 10.2,
        mid = y + h * 0.496
      ctx.save()
      ctx.fillStyle = ctx.strokeStyle = ink
      ctx.textBaseline = 'middle'
      ctx.textAlign = 'left'
      ctx.lineCap = ctx.lineJoin = 'round'
      if (digits > 0 && digits < 1) {
        ctx.clip(crown)
        ctx.translate(0, (digits < 0.5 ? -digits : 1 - digits) * h)
      }
      // The factory print is all vector. Dynamic readings use Ply's own
      // number face so the counts match the surrounding dashboard.
      function type(text, xx, yy, size, width = w - 12, weight = 575) {
        const line = digits < 0.5 && aulaWord(text)
        if (line) {
          const d = size * 0.607
          ctx.save()
          ctx.translate(xx + 1, yy - d / 2)
          ctx.scale(Math.min(d / 10, (width - 1) / line.width), d / 10)
          ctx.lineWidth = 1.86
          ctx.stroke(line.path)
          ctx.restore()
          return
        }
        ctx.font = weight + ' ' + size + 'px Geist,Arial,sans-serif'
        if ('letterSpacing' in ctx) ctx.letterSpacing = (digits >= 0.5 ? 0 : size * 0.035) + 'px'
        ctx.fillText(text, xx, yy, Math.max(1, width))
      }
      function stamp(key, xx, yy, size, paths = aulaStamps) {
        ctx.save()
        ctx.translate(xx, yy)
        ctx.scale(size / 10, size / 10)
        ctx.lineWidth = paths === aulaPunctuation ? ('%@'.includes(key) ? 1.32 : 1.73) : compact ? 1.86 : 2.05
        ctx.stroke(paths.get(key))
        ctx.restore()
      }
      if (digits >= 0.5) {
        ctx.globalAlpha *= smooth(clamp((digits - 0.5) * 2))
        const v = amountText(raw, u < 52 || (raw > 99999 && g.k.w < 1.5))
        ctx.textAlign = 'center'
        type(v, x + w / 2, mid + 1, v.length > 3 ? 23 : 28, w - 5, 590)
      } else if (!space) {
        ctx.globalAlpha *= 1 - smooth(clamp(digits * 2))
        if (/^Key[A-Z]$/.test(c)) {
          stamp(c.at(-1), start + 2, top + 2, compact ? 29 : 20.55)
        } else if (aulaPairs[c]) {
          const [upper, lower] = aulaPairs[c]
          if (!compact) {
            stamp(upper, start + 1.45, top, 16.9, aulaPunctuation)
          }
          stamp(
            lower,
            start + 1.45,
            y + (compact ? 14 : 38),
            compact ? 25 : 17.3,
            /^Digit/.test(c) ? aulaStamps : aulaPunctuation
          )
        } else if (/^Numpad\d$/.test(c) || c === 'NumpadDecimal') {
          const number = c === 'NumpadDecimal' ? '.' : c.at(-1),
            alt = number === '.' ? 'Del' : aulaNav[+number]
          if (number === '.') stamp('.', start + 1.6, top + 2, 22, aulaPunctuation)
          else stamp(number, start + 2, top + 1, compact ? 28 : 21.4)
          if (alt && !compact) {
            if (alt.length === 1) {
              const vertical = alt === '↑' || alt === '↓'
              aulaMark(ctx, alt, vertical ? x + w - 31 : x + 18, vertical ? y + 24 : y + 35, 30)
            } else type(alt, start, y + 53, 18.3, w - 12)
          }
        } else if (aulaArrow[c]) {
          const d = compact ? 42 : 32
          aulaMark(ctx, aulaArrow[c], start - 1, mid - d / 2, d)
        } else if (c === 'LaunchApp2') {
          aulaMark(ctx, 'calc', start - 1, mid - 13.5, 27)
        } else if (c === 'Tab') {
          if (!compact) aulaMark(ctx, 'tab-L', start + 6, y + 0.5, 23)
          type('Tab', start, mid, compact ? 24 : 17.9)
          if (!compact) aulaMark(ctx, 'tab-R', start + 6, y + h - 23, 23)
        } else if (c.startsWith('Shift')) {
          aulaMark(ctx, 'shift', start, mid - 15, 30)
          if (!compact) type('Shift', start + 36, mid + 1, 18.4, w - 48)
        } else if (c === 'Enter' || c === 'Backspace') {
          const enter = c === 'Enter'
          aulaMark(ctx, enter ? 'return' : '←', start, mid - 12, 25)
          type(
            enter ? 'Enter' : compact ? 'Back' : 'Backspace',
            start + 30,
            mid + 0.7,
            compact ? 24 : 18.4,
            w - 43
          )
        } else if (c === 'NumpadEnter') {
          type('Enter', start, mid - 11, 19.5, w - 13)
          aulaMark(ctx, 'return', start, mid - 2, 30)
        } else {
          const txt = aulaShort[c] || (/^F\d+$/.test(c) ? c : shortKey(c))
          const fs = txt.length === 1 ? 32 : compact ? 24 : txt.length > 5 ? 17.9 : 19.2
          if (aulaPunctuation.has(txt)) stamp(txt, start + 2, mid - 10, 20, aulaPunctuation)
          else type(txt, start, mid + 1, fs, w - 12)
        }
      }
      ctx.restore()
    }
