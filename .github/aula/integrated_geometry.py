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
            <button type="button" data-aula-dial aria-label="Demo dial: volume 60%. Arrows adjust, press toggles mute, M changes mode." style="position:absolute;display:none"></button>
            <output data-aula-status hidden style="position:absolute;pointer-events:none;z-index:3;top:3px;right:5px;padding:4px 8px;border-radius:6px;font:11px system-ui;color:#eee;background:#242628"></output>''')
    one("    const dataNow = () =>",source('dial')+"    const dataNow = () =>")

    # The notebook/PC numpad remains detachable; the F99 never disconnects
    # its distinct physical num cluster or changes its position as a drawer.
    one("const folded = page.classList.contains('kd-full') && page.clientWidth <= 695",
        "const folded = !isAula() && page.classList.contains('kd-full') && page.clientWidth <= 695")
    one("const swap = phaseOfExchange(time)", "const swap = isAula() ? null : phaseOfExchange(time)")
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
