    // Reuse the board's printing paths in the side view. Short words are
    // centred on the narrower front wall. Arrows retain their orientation.
    function aulaSectionMark(code, ink, room) {
      if (code === 'Space') return ''
      if (aulaArrow[code]) {
        const rotation = { ArrowLeft: 180, ArrowRight: 0, ArrowUp: -90, ArrowDown: 90 }[code]
        return `<path d="${aulaSignPaths.arrow}" fill="${ink}" transform="translate(51 18) rotate(${rotation}) scale(1.33) translate(-6 -6)"/>`
      }
      if (code === 'LaunchApp2' || code.startsWith('Shift')) {
        const path = code === 'LaunchApp2' ? aulaSignPaths.calc : aulaSignPaths.shift
        return `<path d="${path}" transform="translate(43.8 11) scale(1.2)" stroke="${ink}" stroke-width="1.15"/>`
      }
      const label =
        aulaShort[code] ||
        { Tab: 'Tab', Enter: 'Enter', NumpadEnter: 'Enter', NumpadDecimal: '.', Backspace: 'Backspace' }[
          code
        ] ||
        aulaPairs[code]?.[1] ||
        (/^Key[A-Z]$|^Numpad\d$/.test(code) ? code.at(-1) : code)
      if (aulaSymbols[label]) {
        const align = { '.': 1.2, ',': 1.2, ';': 1.2, "'": 1.2, '[': 2.75, ']': 2.25, '/': 2.5, '\\': 2.5 }
        return `<path d="${aulaSymbols[label]}" transform="translate(51 12.7) scale(1.05) translate(-${align[label] || 4.3} 0)" stroke="${ink}" stroke-width="1.8"/>`
      }
      const word = aulaWord(label)
      if (!word) return ''
      const size = Math.min(label.length === 1 ? 1.12 : 0.84, room / (word.width + 2))
      const paths = word.marks
        .map(([ch, x]) => `<path transform="translate(${x} 0)" d="${aulaLetters[ch] || aulaLower[ch]}"/>`)
        .join('')
      return `<g transform="translate(51 18.3) scale(${size}) translate(${-word.width / 2} -5)" stroke="${ink}" stroke-width="1.94">${paths}</g>`
    }

    // Generic MX-compatible switch section with a moving contact leaf.
    // The full mould, socket and stem travel together; the spring is fixed to
    // the same 71.4px datum as the native Ply hold replay.
    function aulaSwitchDrawing(code) {
      const blend = aulaGroup(code),
        stock = aulaPBT[blend],
        wide = code === 'Space'
      const name = 'f99-cut-' + code.replace(/[^A-Za-z0-9]/g, '')
      const tone = (s, b = 0) =>
        'rgb(' + stock.map((v) => Math.max(0, Math.min(255, Math.round(v * s + b)))).join(',') + ')'
      const pitch = byCode.get(code)?.w || 1
      const L = wide ? 5 : Math.max(12, 21 - (pitch - 1) * 6.8),
        R = 102 - L
      const dst = wide ? -1.35 : 2.05,
        stabilized = pitch >= 2
      const col = blend === 2 ? '#f4f3ed' : '#181b1e'
      const glyph = aulaSectionMark(code, col, R - L - 7)
      // Stabilized keys widen the section diagram. The stem, sockets and
      // stabilizer plungers remain attached to the cap during all replays.
      const guideBody = stabilized
        ? [15, 87]
            .map(
              (x) =>
                '<path d="M' + (x - 3.5) + ' 52h7v19h-7z" fill="#404749" stroke="#828d8f" stroke-width=".8"/>'
            )
            .join('')
        : ''
      const guideStem = stabilized
        ? [15, 87]
            .map(
              (x) =>
                '<path d="M' +
                (x - 1.6) +
                ' 29h3.2v31h-3.2z" fill="#949fa1" stroke="#c4cece" stroke-width=".65"/>'
            )
            .join('')
        : ''
      let coil = ''
      for (let i = 0; i < 5; i++) {
        const y = 45 + i * 5.28
        coil +=
          '<path d="M59.8 ' +
          y +
          'Q57.4 ' +
          (y + 1.35) +
          ' 43 ' +
          (y + 2.55) +
          '" stroke="#718286" stroke-width="1.25"/>'
        coil +=
          '<path d="M43 ' +
          (y + 2.55) +
          'Q46 ' +
          (y + 4.08) +
          ' 59.8 ' +
          (y + 5.28) +
          '" stroke="url(#' +
          name +
          '-wire)" stroke-width="1.95"/>'
      }
      return `<svg viewBox="0 0 102 83" aria-hidden="true" fill="none" stroke-linecap="round" stroke-linejoin="round">
            <defs>
              <linearGradient id="${name}-cap" x2=".28" y2="1" gradientUnits="objectBoundingBox">
                <stop stop-color="${tone(1.0, 1)}"/><stop offset=".48" stop-color="${tone(0.97)}"/>
                <stop offset=".82" stop-color="${tone(0.84)}"/><stop offset="1" stop-color="${tone(0.7)}"/>
              </linearGradient>
              <linearGradient id="${name}-wire"><stop stop-color="#81949b"/><stop offset=".28" stop-color="#f0f3f2"/><stop offset=".68" stop-color="#c1ccca"/><stop offset="1" stop-color="#8d9394"/></linearGradient>
              <linearGradient id="${name}-stem"><stop stop-color="#787f80"/><stop offset=".28" stop-color="#c2c8c6"/><stop offset=".53" stop-color="#9aa5a5"/><stop offset="1" stop-color="#687273"/></linearGradient>
            </defs>
            <path d="M9.5 77.1h83v3H9.5z" fill="#323c3d" stroke="#758283" stroke-width=".75"/>
            <path d="M17 81.8h68" stroke="#4a5355" stroke-width=".75"/>
            <path d="M35 78.4h10m12 0h10" stroke="#b89960" stroke-width=".75"/>
            <path d="M19.7 73.7h62.6v3.7H19.7z" fill="#373d3e" stroke="#8e9999" stroke-width=".8"/>
            <path d="M25 51h9.5V67q0 4.5 4.4 4.5h24.2q4.4 0 4.4-4.5V51H77v18.5h3v3.8H22v-3.8h3z" fill="#394245" stroke="#9aa7a7" stroke-width="1"/>
            <path d="M24.7 53h10.2m32.2 0h10.2M28.7 55v11m44.6-11v11m-32.4 6.1h20.2" stroke="#778586" stroke-width=".8"/>
            <path d="M31.2 51.2v-3.9h7v4m25.6 0v-4h7v3.9" stroke="#9ba5a4" stroke-width="1.15"/>
            ${guideBody}
            <path d="M68.6 71V56.5h-2.4" stroke="#b28b53" stroke-width="1.5"/>
            <path d="M68.6 61V56.5H66" stroke="#e6c286" stroke-width=".7"/>
            <circle cx="65.8" cy="56.5" r="1.08" fill="#e1c592"/>
            <g class="kd-aula-leaf">
              <path d="M64.5 70.7Q62.4 69 62 61.6v-8.4q0-2.5-2.1-3.2" stroke="#c19758" stroke-width="1.4"/>
              <path d="M62.2 61v-7.7q0-2.5-2.1-3.2" stroke="#f8d69c" stroke-width=".6"/>
              <circle cx="62.3" cy="56.5" r="1.04" fill="#eac98d"/>
            </g>
            <path d="M42 70.7h18" stroke="#c0c6c6" stroke-width=".7"/>
            <path d="M46 74h10v2.5H46z" fill="#a2c6c3" opacity=".8" stroke="#697f82" stroke-width=".60"/>
            <g class="kd-spring">${coil}</g>
            <g class="kd-stem"><g>
              ${guideStem}
              <path d="M42 29.8h18v7.5h3.1v7.8H38.9v-7.8H42z" fill="url(#${name}-stem)" stroke="#cdd1cd" stroke-width=".8"/>
              <path d="M46 34v6.8m10-6.8v6.8m-14.4 1.8h19" stroke="#626e70" stroke-width="1"/>
              <path class="kd-aula-shell" d="M${L} 9q.9-5.8 6.5-5.3Q51 ${3.7 + dst * 2.7} ${R - 6.5} 3.7q5.6-.5 6.5 5.3l4.7 18.5q1 4.1-3.2 4.1H${L - 1.5}q-4.2 0-3.2-4.1Z" fill="url(#${name}-cap)" stroke="${blend === 2 ? '#878985' : tone(0.87)}" stroke-width=".8"/>
              <path d="M${L} 9l-4.2 18.85 3.7 1.6 5-24.65Z" fill="#ffffff1e"/>
              <path d="M${R} 9l4.2 18.85-4.4 1.6-5.2-24.65Z" fill="#0b101827"/>
              <path d="M${L + 2} 8.6q.4-2.7 3.6-2.7Q51 ${5.9 + dst * 2.6} ${R - 5.6} 5.9" stroke="${tone(1.025, 3)}" stroke-width=".7"/>
              <path d="M${L - 2} 29h${R - L + 4}" stroke="${tone(0.59)}" stroke-width=".7"/>
              ${glyph}
            </g></g>
          </svg>`
    }
