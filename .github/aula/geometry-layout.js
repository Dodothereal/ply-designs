      // White / Black / Grey retail F99 Pro, photographed face-on; measured
      // in standard 19.05 mm switch pitches. The source photograph and the
      // manual are linked in the edition README. Extents are switch wells,
      // not the narrower visible top faces. The encoder is not a switch key.
      const fGroup = (start) => Array.from({ length: 4 }, (_, n) => 'F' + (start + n))
      row(['Escape'], 0, 0)
      row(fGroup(1), 0, 0, 2)
      row(fGroup(5), 0, 0, 6.5)
      row(fGroup(9), 0, 0, 11)
      row(['Delete'], 0, 0, 15.18)
      row(['ScrollLock', 'LaunchApp2'], 0, 0, 16.35)

      const y0 = 1.26 // unusually deep F-row gutter, unlike an F99 / TKL
      row(top, y0, 1)
      row(rowA, y0 + 1, 2)
      row(rowB, y0 + 2, 3)
      row([...rowC.slice(0, -1), ['ShiftRight', 1.75]], y0 + 3, 4)
      row([['ControlLeft', 1.25], ['MetaLeft', 1.25], ['AltLeft', 1.25],
           ['Space', 6.25], ['AltRight', 1.25], ['Fn', 1.25]], y0 + 4, 5)
      ;['Home', 'PageUp', 'PageDown'].forEach((code, i) => row([code], y0 + i, 6, 15.18))
      row(['ArrowUp'], y0 + 3, 4, 14)
      row(['ArrowLeft', 'ArrowDown', 'ArrowRight'], y0 + 4, 5, 13)
      numpad.forEach((keys, i) => row(keys, y0 + i, 7, 16.35))
      for (const k of a) {
        k.aula=true
        // Conventional touch-typing fingers. Number pad finger ranges use
        // its true four column geometry; zero belongs to the right thumb.
        if(k.code==='Numpad0')k.f=5
        else if(k.i===7)k.f=6+Math.min(3,Math.max(0,Math.round(k.x-padX())))
        else if(k.code==='Fn'||k.i===6||k.code==='Delete'||k.code==='ScrollLock'||k.code==='LaunchApp2')k.f=9
      }
      // Back-to-front paint order also governs hit tests for extruded caps.
      a.sort((a, b) => a.y - b.y || a.x - b.x)
