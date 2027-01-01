"""Rebuild the F99 Pro physical instrument inside the upstream Ply keyboard studio.

Input/output: body of the single data-part="keyboard" script. All JS is embedded
at build time so the distributed edition retains the upstream offline contract.
"""
from pathlib import Path

HERE = Path(__file__).parent


def transform(s: str) -> str:
    def one(a, b):
        nonlocal s
        if s.count(a) != 1:
            raise ValueError(f"Unexpected upstream frequency for {a[:70]!r}: {s.count(a)}")
        s = s.replace(a, b, 1)

    def span(a, b, replacement):
        nonlocal s
        i = s.index(a)
        j = s.index(b, i + len(a))
        s = s[:i] + replacement + s[j:]

    def source(name):
        return (HERE / ('geometry-' + name + '.js')).read_text(encoding="utf-8").rstrip() + '\n'

    span("    let layout = Object.hasOwn", "    const mainWidth", """    const layout = 'us'
    const apple = false // This edition models one photographed ANSI production board.
""")
    one("let extension = !!kbPref.extension", "let extension = true // Built-in, not an optional numeric extension.")
    one("const padX = () => mainWidth() + 0.36", "const padX = () => 16.35")
    one("          ...extraKeys,", "          ...extraKeys, 'LaunchApp2',")
    one("      NumLock: 'Num',", "      LaunchApp2: 'Calculator',\n      NumLock: 'Num',")
    one("if (/^(F\\d|Audio|Media|Eject)/.test(c))", "if (/^(F\\d|Audio|Media|Eject|LaunchApp2)/.test(c))")
    span("      // One unit is the centre-to-centre", "      const meta = [...a]", source('layout'))
    one("return a.filter((k) => extension || !isPad(k))", "return a")
    one("caps.filter((k) => !isPad(k) && k.code !== 'Fn' && k.code !== readingKey)", "caps.filter((k) => k.code !== 'Fn')")
    span("    function keyProjection(", "    function keyAt(", source('projection'))
    span("    function caseSurface(", "    function foldedPlan(", source('case'))
    one("const folded = page.classList.contains('kd-full') && page.clientWidth <= 695", "const folded = false // The integrated keypad and encoder never detach on this hardware.")
    one('<div class="kd-access" role="group" aria-label="Key positions"></div>', '''<div class="kd-access" role="group" aria-label="Key positions"></div>
            <button type="button" data-aula-dial aria-label="Demo dial: volume 60%. Arrows adjust, press toggles mute, M changes mode." style="position:absolute;display:none"></button>
            <output data-aula-status hidden style="position:absolute;pointer-events:none;z-index:3;top:3px;right:5px;padding:4px 8px;border-radius:6px;font:11px system-ui;color:#eee;background:#242628"></output>''')
    one("    const dataNow = () =>", source('dial')+"    const dataNow = () =>")
    one("setDrop('layout', legends[layout])","setDrop('layout', 'F99 Pro · ANSI US')")
    one("studio.press($a('numpad'), extension)","studio.press($a('numpad'), !!aulaDial.light)")
    one("helpMotion($a('numpad'), extension ? 'Hide number pad' : 'Show number pad')", "helpMotion($a('numpad'), 'Toggle simulated backlight')")
    one("ib('numpad', 'Show number pad', 'numpad'", "ib('numpad', 'Toggle simulated backlight', 'numpad'")
    # Swapping the number pad would describe a different product. Do not retain
    # a fake geometry selector; provide a keyboard-operable control surface.
    span("    function changeLayout(patch) {", "    function changePlot(", "")
    span("    function layoutMenu(el) {", "    function filterMenu(", """    function layoutMenu(el) {
      menu(el, [
        'AULA F99 Pro · ANSI US',
        rowItem('numpad', 'Integrated numeric keypad', () => select(keyTag('NumLock'))),
        null, 'Rotary encoder · simulation',
        rowItem('', 'Volume mode', () => { aulaDial.mode='volume'; revealDial() }, {active:aulaDial.mode==='volume'}),
        rowItem('', 'Lighting mode', () => { aulaDial.mode='light'; revealDial() }, {active:aulaDial.mode==='light'}),
        rowItem('', 'Turn down', () => dialAdjust(-1)),
        rowItem('', 'Turn up', () => dialAdjust(1)),
      ], {width:240})
    }
""")
    one("numpad: () => changeLayout({ extension: !extension }),", "numpad: dialLight,")
    one("""rowItem('numpad', extension ? 'Hide number pad' : 'Show number pad', () =>
        changeLayout({ extension: !extension })
      )""","""rowItem('numpad', 'Toggle simulated backlight', dialLight)""")
    one("        dragState?.stop?.()", """        clearTimeout(dialTimer)
        clearTimeout(statusTimer)
        dragDial = null
        aulaDialStatus.hidden = true
        dragState?.stop?.()""")
    return s
