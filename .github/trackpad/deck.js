    // The palm rest and the glass share a single orthographic projection.
    // On a narrow screen crop the ends of the case, never the active glass.
    const deck = find('.tp-deck')
    const legends = '__DECK_LEGENDS__'
    const book = { width: 1000, height: 422, glass: 462, top: 102 }
    // Switch hardware without resetting the date range, brush or session.
    // Move the glass from its previous physical bounds and crossfade only
    // the housings, so there is never a second set of contacts.
    let retired, slide
    function endChange() {
      retired?.remove()
      retired = null
      slide?.cancel()
      slide = null
    }
    function selectModel(next) {
      if (next === model || contact || !Object.hasOwn(models, next)) return
      const first = pad.getBoundingClientRect()
      const before = deck.getBoundingClientRect()
      endChange()
      model = next
      profile = models[model]
      saveDisplay()
      const animate = active && !still && !session && first.width && pad.animate
      if (animate) {
        retired = layer(deck.width, deck.height)
        retired.className = 'tp-deck'
        retired.setAttribute('aria-hidden', 'true')
        retired.getContext('2d').drawImage(deck, 0, 0)
      }
      refresh()
      if (animate) {
        const after = deck.getBoundingClientRect()
        const last = pad.getBoundingClientRect()
        Object.assign(retired.style, {
          left: before.left - after.left + 'px',
          top: before.top - after.top + 'px',
          width: before.width + 'px',
          height: before.height + 'px',
        })
        deck.before(retired)
        const old = retired
        const departure = move(old, [{ opacity: 1 }, { opacity: 0 }], 205)
        departure.onfinish = () => {
          old.remove()
          if (retired === old) retired = null
        }
        move(deck, [{ opacity: 0 }, { opacity: 1 }], 295, ease, 40)
        const dx = first.left - last.left,
          dy = first.top - last.top
        const scale = `scale(${first.width / last.width},${first.height / last.height})`
        slide = move(pad, [{ transform: `translate(${dx}px, ${dy}px) ${scale}` }, { transform: 'none' }], 405)
      }
      announce(profile.name + ' selected')
    }
    let lastSize
    function fitDevice() {
      instrument.dataset.model = model
      const w = instrument.clientWidth,
        h = instrument.clientHeight
      if (!w || !h) return
      const key = [w, h, model, expanded].join('/')
      if (key === lastSize) return
      lastSize = key
      const laptop = model === 'macbook'
      const [ctx] = sizeCanvas(deck)
      let width, top
      if (paired) {
        const s = Math.min(w/1000, h/722)
        const x = (w-1000*s)/2, y = (h-722*s)/2
        width = s*book.glass
        top = y + s*(300+book.top)
        ctx.save()
        ctx.translate(x,y+300*s)
        ctx.scale(s,s)
        drawDeck(ctx,1000,true)
        ctx.restore()
        paired.place(x+83*s,y+32*s,834*s,354*s)
      } else if (laptop) {
        // A phone shows the span from the left Option key through the left
        // arrow. Both edges fall in key gutters, clear of engraved labels.
        const zoom = expanded
          ? clamp(1420 / w, 1, 2.03)
          : page.clientWidth <= 655
            ? book.width / (10.5 * 55.2)
            : 1
        const s = Math.min((w * zoom) / book.width, h / book.height)
        const y = (h - s * book.height) / 2
        width = s * book.glass
        top = y + s * book.top
        ctx.save()
        ctx.translate((w - s * book.width) / 2, y)
        ctx.scale(s, s)
        drawDeck(ctx, w / s)
        ctx.restore()
      } else {
        const aspectHeight = 1 / profile.ratio + profile.depth
        width = Math.min(w, h / aspectHeight)
        top = (h - width * aspectHeight) / 2
        ctx.save()
        ctx.translate((w - width) / 2, top)
        magicBase(ctx, width, width / profile.ratio)
        ctx.restore()
      }
      Object.assign(pad.style, {
        left: (w - width) / 2 + 'px',
        top: top + 'px',
        width: width + 'px',
        height: width / profile.ratio + 'px',
        borderRadius: width * profile.corner + 'px',
      })
    }

    // The standalone pad sits on a thin wedge. The brushed side wall is
    // visible along the front, below the black isolation strip.
    function magicBase(ctx, w, h) {
      const wall = (depth, fill, inset = 0.002) => {
        const b = w * inset
        rounded(ctx, b, w * depth + b, w - 2 * b, h - 2 * b, w * (profile.corner - inset))
        ctx.fillStyle = fill
        ctx.fill()
      }
      const horizontal = stops => gradient(ctx.createLinearGradient(0, 0, w, 0), stops)
      const d = profile.depth
      wall(d, '#151516', 0.004)
      wall(d - 0.002, '#5b5b5d')
      wall(
        d - 0.003,
        horizontal([
          [0, '#38383a'],
          [0.006, '#717173'],
          [0.021, '#bababa'],
          [0.035, '#ededee'],
          [0.058, '#c7c7c8'],
          [0.14, '#b3b3b5'],
          [0.39, '#c3c3c5'],
          [0.73, '#979799'],
          [0.93, '#b4b4b5'],
          [0.967, '#d7d7d9'],
          [0.985, '#939395'],
          [0.996, '#717173'],
          [1, '#353537'],
        ])
      )
      ctx.save()
      ctx.clip()
      texture(ctx, 0.63)
      ctx.restore()
      wall(0.011, '#f1f1f2', 0.0024)
      wall(0.0102, '#262628', 0.002)
      wall(0.0091, '#0c0c0d', 0.0016)
      wall(
        0.0062,
        horizontal([
          [0, '#454547'],
          [0.03, '#79797a'],
          [0.06, '#484849'],
          [0.67, '#39393b'],
          [0.94, '#39393a'],
          [0.98, '#606062'],
          [1, '#303032'],
        ]),
        0
      )
    }

    function exportImage(events, withCase) {
      const field = contactField(events)
      const width = 2400
      const macbook = withCase && model === 'macbook'
      const height = macbook
        ? (width * book.height) / book.width
        : width * (1 / profile.ratio + (withCase ? profile.depth : 0))
      const canvas = layer(width, Math.ceil(height))
      const ctx = canvas.getContext('2d')
      if (macbook) {
        ctx.scale(width / book.width, width / book.width)
        ctx.save()
        drawDeck(ctx, book.width)
        ctx.restore()
        ctx.translate((book.width - book.glass) / 2, book.top)
        paintPad(ctx, book.glass, book.glass / profile.ratio, field, events)
      } else {
        const h = width / profile.ratio
        if (withCase) magicBase(ctx, width, h)
        paintPad(ctx, width, h, field, events)
      }
      return canvas
    }
    // Isotropic speckle is locked to the backing pixels so resizing the pad
    // doesn't magnify the finish. Reuse this texture on the keyboard caps.
    function texture(ctx, opacity = 1) {
      if (!grain) {
        grain = layer(221, 193)
        const g = grain.getContext('2d'),
          pixels = g.createImageData(grain.width, grain.height)
        const random = randomStream(219)
        for (let k = 0; k < pixels.data.length; k += 4) {
          pixels.data[k] = pixels.data[k + 1] = pixels.data[k + 2] = random() < 0.46 ? 255 : 0
          pixels.data[k + 3] = random() * 12
        }
        g.putImageData(pixels, 0, 0)
      }
      ctx.save()
      ctx.resetTransform()
      ctx.globalAlpha *= opacity
      ctx.fillStyle = ctx.createPattern(grain, 'repeat')
      ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height)
      ctx.restore()
    }
    function drawDeck(ctx, span, full = false) {
      const fade = (x, y, u, v, stops) => gradient(ctx.createLinearGradient(x, y, u, v), stops)
      function shell(edge, y, fill) {
        const top = full ? -300+edge : -60
        rounded(ctx, edge, top, 1000 - 2 * edge, y - top, 44 - edge)
        ctx.fillStyle = fill
        ctx.fill()
      }
      // The bottom shell rolls under a much narrower edge of polished metal.
      shell(1, 421, '#070707')
      shell(
        0.4,
        419.4,
        fade(0, 410, 0, 420, [
          [0, '#505052'],
          [0.38, '#303031'],
          [0.76, '#1b1b1c'],
          [1, '#0e0e0f'],
        ])
      )
      shell(
        0,
        416,
        fade(0, 0, 1000, 0, [
          [0, '#767678'],
          [0.009, '#b2b2b4'],
          [0.035, '#949496'],
          [0.12, '#515153'],
          [0.38, '#515153'],
          [0.59, '#68686a'],
          [0.78, '#414143'],
          [0.95, '#4e4e50'],
          [0.99, '#868688'],
          [1, '#49494b'],
        ])
      )
      shell(0.86, 414.65, '#303032')
      shell(
        1.4,
        413.9,
        fade(110, -60, 840, 580, [
          [0, '#454547'],
          [0.27, '#525254'],
          [0.46, '#4a4a4c'],
          [0.79, '#3b3b3d'],
          [1, '#414143'],
        ])
      )
      ctx.save()
      ctx.clip()
      // Soft grazing light down the left wrist rest and across the right corner.
      ctx.fillStyle = fade(0, 270, 1000, 95, [
        [0, '#ffffff0d'],
        [0.12, '#ffffff07'],
        [0.48, '#ffffff00'],
        [0.84, '#00000006'],
        [1, '#ffffff0d'],
      ])
      // The full chassis extends above the palm-rest origin. Light the
      // entire clipped shell so neither speaker has a seam at y = 0.
      const top = full ? -300 : 0
      ctx.fillRect(0, top, book.width, 415 - top)
      ctx.fillStyle = fade(0, 330, 0, 414, [
        [0, '#00000000'],
        [0.88, '#00000005'],
        [0.97, '#ffffff04'],
        [1, '#ffffff11'],
      ])
      ctx.fillRect(0, 330, 1000, 84)
      texture(ctx, 0.9)
      speakerGrilles(ctx, full)
      if (full) {
        rounded(ctx, 93,-300,814,16,5)
        ctx.fillStyle = fade(0,-300,0,-284,[[0,'#080809'],[.7,'#141415'],[1,'#070707']])
        ctx.fill()
        ctx.fillStyle = '#ffffff22'
        ctx.fillRect(100,-284,800,.85)
      } else paintKeys(ctx)
      ctx.restore()
      // Shallow, dished cut in the leading edge for lifting the display.
      ctx.save()
      ctx.translate(500, 415)
      ctx.scale(0.77, 0.83)
      ctx.translate(-500, -415)
      const scoop = new Path2D('M387 415C393 415 393 403.2 405 403.2H595C607 403.2 607 415 613 415Z')
      ctx.strokeStyle = '#161618'
      ctx.lineWidth = 1.5
      ctx.stroke(scoop)
      ctx.fillStyle = fade(0, 403, 0, 415, [
        [0, '#222224'],
        [0.1, '#303032'],
        [0.74, '#69696b'],
        [0.93, '#5e5e60'],
        [1, '#303032'],
      ])
      ctx.fill(scoop)
      ctx.fillStyle = fade(387, 0, 613, 0, [
        [0, '#00000085'],
        [0.036, '#e7e7e744'],
        [0.088, '#ffffff12'],
        [0.33, '#ffffff08'],
        [0.8, '#0000000c'],
        [0.925, '#00000012'],
        [0.964, '#00000069'],
        [1, '#ffffff36'],
      ])
      ctx.fill(scoop)
      ctx.fillStyle = '#d7d7d775'
      ctx.fillRect(391, 414.25, 218, 0.8)
      ctx.restore()
      // A fine glint below the gasket is part of the recess, not the glass.
      const x = (1000 - book.glass) / 2,
        y = book.top,
        h = book.glass / profile.ratio
      for (const [b, fill] of [
        [
          2,
          fade(x, y - 2, x + 32, y + h + 2, [
            [0, '#1a1a1b'],
            [0.13, '#363638'],
            [0.84, '#5b5b5c'],
            [1, '#959596'],
          ]),
        ],
        [1.32, '#161617'],
        [0.74, '#080809'],
      ]) {
        rounded(ctx, x - b, y - b, book.glass + 2 * b, h + 2 * b, book.glass * profile.corner + b)
        ctx.fillStyle = fill
        ctx.fill()
      }
      if (full) return
      // Continue the keyboard beyond the frame. The falloff ends above the
      // palm rest, leaving every point of the heatmap at full contrast.
      ctx.globalCompositeOperation = 'destination-in'
      ctx.fillStyle = fade(0, 0, 0, 63, [
        [0, '#0000'],
        [0.18, '#0002'],
        [0.43, '#000a'],
        [0.71, '#000'],
        [1, '#000'],
      ])
      ctx.fillRect(0, -60, 1000, 500)
      if (span < 999 && span > 700) {
        const edge = Math.min(60, (span - book.glass) / 2 - 5)
        const left = 500 - span / 2,
          right = 500 + span / 2
        ctx.fillStyle = fade(left, 0, right, 0, [
          [0, '#0000'],
          [edge / span, '#000'],
          [1 - edge / span, '#000'],
          [1, '#0000'],
        ])
        ctx.fillRect(left - 1, -1, span + 2, 430)
      }
    }
    function speakerGrilles(ctx, full) {
      const holes = new Path2D()
      for (const offset of [26, 925]) {
        for (let j = 0; j < (full ? 188 : 39); j++)
          for (let i = 0; i < 24; i++) {
            const x = offset + i * 2.08 + (j % 2) * 1.04,
              y = 81 - j * 1.83
            holes.moveTo(x + 0.61, y)
            holes.arc(x, y, 0.61, 0, 2 * Math.PI)
          }
      }
      ctx.save()
      ctx.translate(0, 0.4)
      ctx.fillStyle = '#ffffff22'
      ctx.fill(holes)
      ctx.translate(0, -0.4)
      ctx.fillStyle = '#19191a'
      ctx.fill(holes)
      ctx.restore()
    }
    function paintKeys(ctx) {
      const pitch = 55.2,
        origin = (1000 - 14.5 * pitch) / 2
      const well = (edge, fill) => {
        rounded(ctx, origin - 7 - edge, -80, 14.5 * pitch + 14 + 2 * edge, 164 + edge, 12 + edge)
        ctx.fillStyle = fill
        ctx.fill()
      }
      well(1.7, '#ffffff42')
      well(1.1, '#0c0c0d')
      well(0, '#181819')
      well(
        -1.6,
        gradient(ctx.createLinearGradient(0, 0, 0, 85), [
          [0, '#161617'],
          [0.7, '#202021'],
          [1, '#232324'],
        ])
      )
      ctx.save()
      ctx.clip()
      const key = (col, row, units, id, word = '', right = false) => {
        const x = origin + col * pitch + 3.1,
          y = 27 + row * 53.8
        const arrow = typeof id === 'number'
        const w = units * pitch - 6.2,
          h = arrow ? 22.7 : 47.25
        const r = arrow ? 3.9 : 5.25
        ctx.save()
        ctx.translate(x, y)
        function cap(b, offset, fill) {
          rounded(ctx, b, b + offset, w - 2 * b, h - 2 * b, r - b)
          ctx.fillStyle = fill
          ctx.fill()
        }
        const grad = stops => gradient(ctx.createLinearGradient(0, 0, 0, h), stops)
        cap(-1.95, 1, '#0b0b0c')
        cap(-1.27, 0.68, '#030304')
        cap(
          -0.42,
          0.25,
          grad([
            [0, '#757576'],
            [0.09, '#484849'],
            [0.36, '#29292a'],
            [0.91, '#232324'],
            [1, '#0e0e0f'],
          ])
        )
        cap(
          0,
          0,
          grad([
            [0, '#454546'],
            [0.036, '#313132'],
            [0.32, '#272728'],
            [0.74, '#222223'],
            [0.95, '#29292a'],
            [1, '#1f1f20'],
          ])
        )
        ctx.save()
        ctx.clip()
        ctx.translate(w / 2, h * 0.67)
        ctx.scale(w * 0.65, h * 0.86)
        ctx.fillStyle = gradient(ctx.createRadialGradient(0, 0, 0.1, 0, 0, 1), [
          [0, '#00000019'],
          [0.66, '#0505050e'],
          [1, '#ffffff02'],
        ])
        ctx.fillRect(-1, -1, 2, 2)
        ctx.restore()
        if (id === null) {
          ctx.restore()
          return
        }
        ctx.lineCap = ctx.lineJoin = 'round'
        ctx.strokeStyle = ctx.fillStyle = '#eeeeef'
        if (arrow) {
          ctx.translate(w * 0.5, h * 0.5)
          ctx.rotate((Math.PI * id) / 2)
          ctx.fill(new Path2D('M-3.1 -2.7L3.2 0 -3.1 2.7Z'))
        } else {
          const small = ctx.getTransform().a / 2 < 0.687 ? 1 : 0
          const fn = id === 'Fn'
          const gx = mix(right ? w - 10.6 : 10.6, w * 0.5, small)
          const gy = mix(fn ? h - 10.75 : id === 'Ctrl' ? 8.55 : 10.4, h * 0.5, small)
          const size = (fn ? 13.2 : 12.8) + small * 5
          ctx.save()
          ctx.translate(gx - size / 2, gy - size / 2)
          ctx.scale(size / 24, size / 24)
          ctx.lineWidth = (fn ? 1.32 : 1.55) + small * 0.28
          ctx.stroke(new Path2D(legends[id]))
          ctx.restore()
          if (word && small < 1) {
            ctx.globalAlpha = 1 - small
            const s = 0.351,
              gap = 6.5
            const letters = Array.from(word, c => legends[c])
            const length = letters.reduce((sum, [advance]) => sum + advance + gap, -gap)
            ctx.translate((fn ? w - 11.3 : w / 2) - (length * s) / 2, h - 14.22)
            ctx.scale(s, s)
            ctx.lineWidth = 2.48
            for (const [advance, d] of letters) {
              ctx.stroke(new Path2D(d))
              ctx.translate(advance + gap, 0)
            }
          }
        }
        ctx.restore()
      }
      key(0, -1, 2.25, null)
      for (let i = 0; i < 10; i++) key(i + 2.25, -1, 1, null)
      key(12.25, -1, 2.25, null)
      key(0, 0, 1, 'Fn', 'fn')
      key(1, 0, 1, 'Ctrl', 'control')
      key(2, 0, 1, 'Opt', 'option')
      key(3, 0, 1.25, 'Cmd', 'command')
      key(4.25, 0, 5, null)
      key(9.25, 0, 1.25, 'Cmd', 'command', true)
      key(10.5, 0, 1, 'Opt', 'option', true)
      key(12.5, 0, 1, 3)
      key(11.5, 0.465, 1, 2)
      key(12.5, 0.465, 1, 1)
      key(13.5, 0.465, 1, 0)
      texture(ctx, 0.44)
      ctx.restore()
    }
