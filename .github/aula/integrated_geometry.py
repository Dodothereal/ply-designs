"""Install F99-specific physical geometry without replacing the existing keyboard workspace."""
from pathlib import Path

HERE=Path(__file__).parent

def transform(s: str)->str:
    def one(a,b):
        nonlocal s
        if s.count(a)!=1:
            raise ValueError(f'Unexpected upstream frequency for {a[:90]!r}: {s.count(a)}')
        s=s.replace(a,b,1)
    def source(name):
        return (HERE/f'geometry-{name}.js').read_text(encoding='utf-8').rstrip()+'\n'

    # The canonical keyboard stats data model remains shared with all devices.
    one("          ...extraKeys,", "          ...extraKeys, 'LaunchApp2',")
    one("      NumLock: 'Num',", "      LaunchApp2: 'Calculator',\n      NumLock: 'Num',")
    one("if (/^(F\\d|Audio|Media|Eject)/.test(c))", "if (/^(F\\d|Audio|Media|Eject|LaunchApp2)/.test(c))")

    # Reuse the native row generator, metadata and list of optional layouts.
    # This one branch is the photographed F99 Pro's integral ANSI key set.
    one("""      // One unit is the centre-to-centre distance from Q to W. On a notebook
      // the right column sits half a unit closer to the letters than on a PC.
      if (apple) {""", """      // One unit is the centre-to-centre distance from Q to W.
      if (isAula()) {
"""+''.join(('  '+line if line.strip() else '')+'\n' for line in source('layout').rstrip().splitlines())+"""      } else if (apple) {""")
    one("""      if (iso) {
        const enter = a.find""", """      if (iso && !isAula()) {
        const enter = a.find""")
    one("return a.filter((k) => extension || !isPad(k))","return a.filter((k) => isAula() || extension || !isPad(k))")

    # AULA's affine camera is orthographic in the default Heatmap. Original
    # macProjection, macGeometry and PC projection functions are not edited.
    one("""    function resolution(canvas, read = true) {
      const d = clamp(window.devicePixelRatio || 1, 1, 2)""",
        """    function resolution(canvas, read = true) {
      // Resolve the F99's fine top print and narrow rim at two samples per
      // axis on ordinary displays. Bound additional pixels on large panels.
      const density = !read && isAula() && boardWidth * boardHeight <= 1600000 ? 2 : 1
      const d = clamp(window.devicePixelRatio || 1, density, 2)""")
    one("    function keyProjection(w, h, r, extent = +extension) {",
        source('projection')+"""    function keyProjection(w, h, r, extent = +extension) {
      if (isAula()) return aulaProjection(w,h,r)""")
    one("    function projectionShape(p, k, level, offset) {",
        """    function projectionShape(p, k, level, offset) {
      if (k.aula) return aulaProjectionShape(p,k,level,offset)""")
    one("    function caseSurface(ctx, p) {",
        source('case')+"""    function caseSurface(ctx, p) {
      if (p.aula) return aulaCaseSurface(ctx,p)""")
    one('<div class="kd-access" role="group" aria-label="Key positions"></div>', '''<div class="kd-access" role="group" aria-label="Key positions"></div>
            <button type="button" data-aula-dial hidden aria-label="Demo dial: volume 60%. Arrows adjust, press toggles mute, M changes mode."></button>''')
    one('          <span class="kd-selection flex" hidden></span>', '''          <output data-aula-status hidden></output>
          <span class="kd-selection flex" hidden></span>''')
    one("    const dataNow = () =>",source('dial')+"    const dataNow = () =>")
    one("    function navigateCaps(e) {", """    function revealFocusedCap() {
      if (!isAula() || !page.classList.contains('kd-full')) return
      const scroller = board.parentElement
      const g = fieldGeometry.get(boardFocus)
      if (!g || scroller.scrollWidth <= scroller.clientWidth) return
      // Scroll only the instrument. Leave room around the focused key so
      // the next step is easy to see without moving the whole page.
      const margin = g.p.ux * .8
      const left = g.cx - g.w/2 - margin
      const right = g.cx + g.w/2 + margin
      if (left < scroller.scrollLeft) scroller.scrollLeft = left
      else if (right > scroller.scrollLeft + scroller.clientWidth)
        scroller.scrollLeft = right - scroller.clientWidth
    }
    function navigateCaps(e) {""")
    one("""      setHover(keyTag(boardFocus), 'map')
      announce(targets.get(boardFocus)?.getAttribute('aria-label'))""",
        """      revealFocusedCap()
      setHover(keyTag(boardFocus), 'map')
      announce(targets.get(boardFocus)?.getAttribute('aria-label'))""")
    one("""        boardFocus = chosen?.type === 'key' && fieldGeometry.has(chosen.id) ? chosen.id : 'KeyF'
        setHover""", """        boardFocus = chosen?.type === 'key' && fieldGeometry.has(chosen.id) ? chosen.id : 'KeyF'
        revealFocusedCap()
        setHover""")
    one("""      'scroll',
      () => {
        if (hoverOrigin === 'map') setHover(null)""", """      'scroll',
      () => {
        if (hoverOrigin === 'map' && !(isAula() && boardFocus)) setHover(null)""")

    # The notebook/PC numpad remains detachable; the F99 never disconnects
    # its distinct physical num cluster or changes its position as a drawer.
    one("const folded = page.classList.contains('kd-full') && page.clientWidth <= 695",
        "const folded = !isAula() && page.classList.contains('kd-full') && page.clientWidth <= 695")
    one("const swap = phaseOfExchange(time)", "const swap = isAula() ? null : phaseOfExchange(time)")
    # Keep shortcut paths visible in the narrow gaps between sculpted keys.
    one("""        ctx.strokeStyle = '#fcfcfc'
        ctx.lineWidth = clamp(unit * 0.036, 1, 2.65)""",
        """        if (keys[0].k.aula) {
          ctx.strokeStyle = '#ffdb91'
          ctx.lineWidth = clamp(unit * .065, 1.15, 4)
          ctx.shadowColor = '#ffae53b3'
          ctx.shadowBlur = unit * .15
        } else {
          ctx.strokeStyle = '#fcfcfc'
          ctx.lineWidth = clamp(unit * 0.036, 1, 2.65)
        }""")
    one("!folded && camera.extent > 0 && !extension", "!isAula() && !folded && camera.extent > 0 && !extension")
    one("if (!folded && isPad(k) && camera.extent === 0) continue",
        "if (!k.aula && !folded && isPad(k) && camera.extent === 0) continue")
    one("const pose = folded ? bank[1] : isPad(k) ?", "const pose = k.aula ? k : folded ? bank[1] : isPad(k) ?")
    one("if (!folded && g.k.i >= 6 && !drawer && camera.extent < 1)",
        "if (!g.k.aula && !folded && g.k.i >= 6 && !drawer && camera.extent < 1)")
    one("if (next && next.type === 'key' && byCode.get(next.id)?.i === 7 && !extension)",
        "if (!isAula() && next && next.type === 'key' && byCode.get(next.id)?.i === 7 && !extension)")
    one("""        const sunk =
          press *""","""        const sunk = k.aula
          ? press * p.edge + hot.outline * camera.q * p.edge * .38
          : press *""")
    one("""    function paintBoard(time) {
      if (!active || !facts) return""","""    function paintBoard(time) {
      if (!active || !facts) return
      if (!isAula()) hideAulaControls()""")
    # Keep F99 NumLock status local. Do not alter the original CapsLock behavior.
    s=s.replace("if (e.getModifierState) lockLamp = e.getModifierState('CapsLock')",
        "if (e.getModifierState) { lockLamp = e.getModifierState('CapsLock'); if (isAula() && e.code === 'NumLock') aulaDial.num = e.getModifierState('NumLock') }")
    one("""        dragState?.stop?.()
        if (recording)""","""        hideAulaControls()
        dragState?.stop?.()
        if (recording)""")
    return s
