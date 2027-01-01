"""Device model selection for the existing Ply Mac keyboard workspace."""


from pathlib import Path


def transform(s):
    def one(a, b):
        nonlocal s
        if s.count(a) != 1:
            raise ValueError(f'Ply device integration landmark changed: {a[:90]!r} ({s.count(a)})')
        s=s.replace(a,b,1)

    one("    let extension = !!kbPref.extension", """    let extension = !!kbPref.extension
    // Keep the original configurable keyboard's preferences independent of
    // the fixed ANSI F99 Pro. Existing keyboard.options records still load.
    let device = 'standard'
    const isAula = () => device === 'aula'
    let standardPref = {layout, apple, extension}
    let standardView = ['relief','chords'].includes(kbPref.standardView) ? kbPref.standardView : 'map'
    function persistKeyboardOptions() {
      if (!isAula()) standardPref = {layout, apple, extension}
      saveData('keyboard.options', {...standardPref, numerals, device, standardView})
    }
""".rstrip())
    one("    let caps = getLayout()", """    let caps = getLayout()
    // Both boards view the same sample and the same recorded/imported stats.
    // The sample's original standard geometry cannot be silently regenerated
    // merely by changing the physical keyboard model or reloading on F99.
    const sampleCaps = caps.slice(), sampleApple = apple
    if (kbPref.device === 'aula') {
      device = 'aula'
      layout = 'us'; apple = false; extension = true
      caps = getLayout()
    }""")
    start=s.index('    function samples() {')
    end=s.index('\n    const names = {',start)
    sample=s[start:end].replace('apple ?', 'sampleApple ?').replace('const used = caps.filter(', 'const used = sampleCaps.filter(')
    s=s[:start]+sample+s[end:]
    one("""          ${miniDrop('layout', 'US QWERTY', 'kd-layout')}""", """          <div class="kd-device segment" role="group" aria-label="Keyboard model">
            <button type="button" data-act="device" data-value="standard" aria-pressed="false" aria-keyshortcuts="ArrowLeft Home">
              <svg width="23" height="14" viewBox="0 0 23 14" fill="none" stroke="currentColor" aria-hidden="true">
                <rect x="1" y="1.5" width="21" height="11" rx="2.3" stroke-width="1.25"/>
                <path d="M4 4.5h15M4 7h15" stroke-width="1.35" stroke-dasharray="1.55 1.14"/>
                <path d="M4 9.5h1.7m2 0h7.6m2 0H19" stroke-width="1.25"/>
              </svg><span>Mac</span>
            </button>
            <button type="button" data-act="device" data-value="aula" aria-pressed="false" aria-keyshortcuts="ArrowRight End" aria-label="AULA F99 Pro">
              <svg width="28" height="14" viewBox="0 0 28 14" fill="none" stroke="currentColor" aria-hidden="true">
                <rect x="1" y="1.5" width="26" height="11" rx="2.3" stroke-width="1.25"/>
                <path d="M4 4.5h2m1.6 0h4m1.5 0h4m1.5 0h2.5" stroke-width="1.25"/>
                <path d="M4 7h15M20.9 7h3.8m-3.8 2.5h3.8" stroke-width="1.35" stroke-dasharray="1.55 1.14"/>
                <path d="M4 9.5h2m1.5 0h7m1.5 0h2.8" stroke-width="1.25"/>
                <circle cx="23.9" cy="4.4" r="1.05" stroke="none" fill="currentColor"/>
              </svg><span>AULA<span class="kd-product"> F99 Pro</span></span>
            </button>
          </div>""")
    one("""          <div class="kd-options flex">""", """          <div class="kd-options flex">
           ${miniDrop('layout', 'US QWERTY', 'kd-layout')}""")
    one("      page.dataset.view = view", """      page.dataset.view = view
      page.dataset.device = device""")
    one("""      setDrop('layout', legends[layout])
      studio.press($a('numpad'), extension)
      studio.press($a('numerals'), numerals)""", """      updateDeviceControls()
      studio.press($a('numerals'), numerals)""")
    one("""      helpMotion($a('numpad'), extension ? 'Hide number pad' : 'Show number pad')
""","")
    one("""        'Darker to lighter · ' +
""","""        (isAula() ? 'Amber usage meters · ' : 'Darker to lighter · ') +
""")
    # Replace the original menu before adding the unified controller. The
    # direct switch and the native layout menu share one changeDevice path.
    start = s.index('    function layoutMenu(el) {')
    end = s.index('    function filterMenu(el) {', start)
    s = s[:start] + s[end:]
    controls = (Path(__file__).parent / 'integrated-controls.js').read_text(encoding="utf-8")
    one("    function changeNumerals() {", controls.rstrip() + "\n    function changeNumerals() {")
    # Both original save sites continue to write one backwards-compatible
    # record, without replacing the standard keyboard settings with fixed ANSI.
    if s.count("saveData('keyboard.options', { layout, apple, extension, numerals })")!=2:
        raise ValueError("Unexpected keyboard preferences write sites")
    s=s.replace("saveData('keyboard.options', { layout, apple, extension, numerals })","persistKeyboardOptions()")
    one("    function changeLayout(patch) {\n      beginExchange(patch)", """    function changeLayout(patch) {
      if (isAula()) return // The F99 Pro model has a fixed physical ANSI layout.
      beginExchange(patch)""")
    one("numpad: () => changeLayout({ extension: !extension }),","""device: (_, value) => changeDevice(value),
      numpad: () => isAula() ? dialLight() : changeLayout({ extension: !extension }),""")
    one("""      rowItem('numpad', extension ? 'Hide number pad' : 'Show number pad', () =>
        changeLayout({ extension: !extension })
      ),""","""      ...(session ? [] : [
        rowItem('keyboard','Keyboard: Mac',()=>changeDevice('standard',true)),
        rowItem('keyboard','Keyboard: AULA F99 Pro',()=>changeDevice('aula')),
        rowItem('keyboard','Keyboard: Windows / Linux',()=>changeDevice('standard',false)),
      ]),
      isAula()
        ? rowItem('aula-light','Toggle simulated backlight',dialLight)
        : rowItem('numpad',extension?'Hide number pad':'Show number pad',()=>changeLayout({extension:!extension})),""")
    one("""      if (!active || !facts) return
      periodLabel()
      const w = board.clientWidth,""","""      if (!active || !facts) return
      periodLabel()
      updateDeviceLabel()
      const w = board.clientWidth,""")
    return s
