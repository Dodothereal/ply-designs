"""Ply-native presentation for the independently lit F99 Pro specimen camera.

Keep the data model and its interactions in the inherited studio; only the
instrument modes and the captions/legend that interpret them differ here.
"""
from pathlib import Path


def transform(s):
    def one(a, b):
        nonlocal s
        if s.count(a) != 1:
            raise ValueError(f'Specimen integration landmark changed: {a[:80]}')
        s = s.replace(a, b, 1)

    one("      ['chords', 'Shortcuts', 'chord'],",
        "      ['chords', 'Shortcuts', 'chord'],\n      ['specimen', 'Studio', 'cube'],")
    one('aria-pressed="${i === 0}" class="${i === 0 ?', 'aria-label="${label} view" aria-pressed="${i === 0}" class="${i === 0 ?')
    one("camera = { r: 0, q: 0, extent: +extension }", "camera = { r: 0, s: 0, q: 0, extent: +extension }")
    one("const to = { r: +(view === 'relief'), q: +isChords(), extent: +extension }",
        "const to = { r: +(view === 'relief' || view === 'specimen'), s: +(view === 'specimen'), q: +isChords(), extent: +extension }")
    one("camera.r = mix(from.r, to.r, u)", "camera.r = mix(from.r, to.r, u)\n        camera.s = mix(from.s, to.s, u)")
    one("keyProjection(w, h, camera.r, camera.extent)", "keyProjection(w, h, camera.r, camera.s)")
    one("keyProjection(r.width, r.height, camera.r, camera.extent)", "keyProjection(r.width, r.height, camera.r, camera.s)")
    one("amount: n, digits: +numerals })", "amount: n, digits: +(numerals && view !== 'specimen') })")
    # Keep stored count preference when moving to the physical view; restore it
    # when moving back. Studio never replaces stock printing with statistics.
    one("amount: 0, digits: +numerals })", "amount: 0, digits: +(numerals && view !== 'specimen') })")
    one("page.dataset.view = view", """page.dataset.view = view
      const physical = view === 'specimen'
      board.setAttribute('aria-label', views.find(([id]) => id === view)[1] + ' keyboard view. Use arrow keys to explore and Enter to select.')
      $a('numerals').disabled = physical
      $k('.aula-mode-definition').hidden = !physical
      $k('.aula-mode-note').textContent = physical ? 'Factory-profile study' : 'Mechanical keyboard'""")
    one("$k('.kd-legend').hidden = !max || isChords()", "$k('.kd-legend').hidden = !max || isChords() || physical")
    one("studio.press($a('numpad'), !!aulaDial.light)\n      studio.press($a('numerals'), numerals)", "studio.press($a('numpad'), !!aulaDial.light)\n      studio.press($a('numerals'), numerals && !physical)")
    one("""'Darker to lighter · ' +""","""'Amber inset bars · relative activity · ' +""")
    one('function changeNumerals() {\n      numerals = !numerals',
        """function changeNumerals() {
      if (view === 'specimen') {
        announce('Studio keeps the original key legends. Activity counts are available in Heatmap and Relief.')
        return
      }
      numerals = !numerals""")
    one("'Keyboard view', '1 – 3'", "'Keyboard view', '1 – 4'")
    one("else if (/^[123]$/.test(k)) changeView", "else if (/^[1234]$/.test(k)) changeView")
    # Pointer tooltips remain available, but are positioned outside the actual
    # spacebar in Studio so the physical product is never marked by UI text.
    one("const embedded = space && space.w >= 149 && space.h >= 16",
        "const embedded = view !== 'specimen' && space && space.w >= 149 && space.h >= 16")
    one('<div class="kd-legend flex" aria-hidden="true"><span>0</span><canvas></canvas><span></span></div>',
        '''<div class="kd-legend flex" aria-hidden="true"><span class="aula-usage-label">Usage</span><span>0</span><canvas></canvas><span></span></div>
           <span class="aula-mode-definition" hidden>99 switches <span aria-hidden="true">·</span> 1 encoder <span class="aula-size" aria-label="406.76 by 139.31 by 43.28 millimeters">· 407 × 139 × 43 mm</span></span>''')
    one("helpMotion($a('numerals'), numerals ? 'Show key labels' : 'Show counts on keys')\n      helpMotion($a('numpad')", "helpMotion($a('numerals'), physical ? 'Counts are disabled in Studio' : numerals ? 'Show key labels' : 'Show counts on keys')\n      helpMotion($a('numpad')")
    # Replace the obsolete Numpad icon: the hardware has a fixed keypad.
    one("ib('numpad', 'Toggle simulated backlight', 'numpad'", "ib('aula-light', 'Toggle simulated backlight', 'numpad'")
    # Align the inset legend with the physical materials: a common activity
    # channel rather than pretending cream, gray and black are usage values.
    start = s.index('    function legendPaint() {')
    end = s.index('    // The view, heat and routing', start)
    s=s[:start]+(Path(__file__).with_name('studio-legend.js').read_text(encoding='utf-8').rstrip()+'\n\n')+s[end:]
    # Move custom glyph registration ahead of template construction.
    lines = s.splitlines()
    glyph = next(line for line in lines if line.strip().startswith("DRAW['aula-light']"))
    return s.replace(glyph+'\n', '').replace('  init(host) {', '  init(host) {\n'+glyph, 1)
