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
    let standardView = 'map'
    function persistKeyboardOptions() {
      if (!isAula()) standardPref = {layout, apple, extension}
      saveData('keyboard.options', {...standardPref, numerals, device})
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
    # Keep original controls intact, including their native icon, tooltips and
    # dimensions. Only replace the optional keypad control on the F99.
    one("    function changeNumerals() {", """    DRAW['aula-light'] = 'M12 2.75v2.5m0 13.5v2.5M2.75 12h2.5m13.5 0h2.5M5.45 5.45l1.77 1.77m9.56 9.56 1.77 1.77m0-13.1-1.77 1.77m-9.56 9.56-1.77 1.77M12 7.7a4.3 4.3 0 1 1 0 8.6 4.3 4.3 0 0 1 0-8.6Z'
    function updateDeviceLabel() {
      const roomy = page.clientWidth > 1080
      const model = apple ? 'Mac' : 'PC'
      setDrop('layout', isAula() ? 'AULA F99 Pro' : (roomy ? model + ' · ' : '') + legends[layout])
      $a('layout').setAttribute('aria-label', isAula() ? 'Keyboard model and layout: AULA F99 Pro, ANSI US' : 'Keyboard model and layout: ' + model + ', ' + legends[layout])
    }
    function updateDeviceControls() {
      updateDeviceLabel()
      board.setAttribute('aria-label',(isAula()?'AULA F99 Pro keyboard':'Keyboard')+' heatmap. Use arrow keys to explore and Enter to select.')
      const b=$a('numpad')
      if (isAula() && b.dataset.hardwareGlyph !== 'aula') {
        b.innerHTML=icon('aula-light',18)
        b.dataset.hardwareGlyph='aula'
      } else if (!isAula() && b.dataset.hardwareGlyph === 'aula') {
        b.innerHTML=icon('numpad',18)
        delete b.dataset.hardwareGlyph
      }
      studio.press(b, isAula() ? !!aulaDial.light : extension)
      helpMotion(b, isAula() ? 'Toggle simulated backlight' : extension ? 'Hide number pad' : 'Show number pad')
    }
    function changeDevice(next, desiredApple=standardPref.apple) {
      // Device changes are a presentation operation, not a way of editing
      // any data or abandoning an in-progress typing session.
      if (session) return
      if (next === 'standard' && !isAula()) {
        if (apple !== desiredApple) changeLayout({apple:desiredApple})
        return
      }
      if (next === device) return
      if (isAula()) hideAulaControls()
      else {standardPref={layout, apple, extension};standardView=view}
      device = next
      if (isAula()) {
        layout='us';apple=false;extension=true;view='map'
      } else {
        layout=standardPref.layout;apple=desiredApple;extension=standardPref.extension;view=standardView
      }
      // Never interpolate two incompatible topologies. Settle the newly
      // selected model at its real geometry, retaining the native transitions
      // for changes of view, data, keyboard locale or optional number pad.
      exchange=null;boardTween=null;painted.clear();fieldGeometry.clear()
      hotParts.clear();pressEffects.clear();arcSeeds.clear();arcGoal.clear()
      readings.clear();displayMix=0;displayWant=null
      activePointer=null;boardFocus=null
      camera={r:+(view==='relief'),q:+isChords(),extent:+extension}
      caps=getLayout()
      persistKeyboardOptions()
      clearFocus();resetFilter()
      $k('.kd-instrument').scrollLeft=0
      refresh(0,'device')
      resize()
      announce(isAula()?'AULA F99 Pro · ANSI US · top-down heatmap':(apple?'Mac':'Windows / Linux')+' · '+legends[layout])
    }
    function changeNumerals() {""")
    # Both original save sites continue to write one backwards-compatible
    # record, without replacing the standard keyboard settings with fixed ANSI.
    if s.count("saveData('keyboard.options', { layout, apple, extension, numerals })")!=2:
        raise ValueError("Unexpected keyboard preferences write sites")
    s=s.replace("saveData('keyboard.options', { layout, apple, extension, numerals })","persistKeyboardOptions()")
    one("    function changeLayout(patch) {\n      beginExchange(patch)", """    function changeLayout(patch) {
      if (isAula()) return // The F99 Pro model has a fixed physical ANSI layout.
      beginExchange(patch)""")
    start=s.index('    function layoutMenu(el) {')
    end=s.index('    function filterMenu(el) {',start)
    s=s[:start]+"""    function layoutMenu(el) {
      menu(el, [
        'Keyboard model',
        rowItem('', 'Mac', () => changeDevice('standard',true), {active:!isAula()&&apple, disabled:!!session}),
        rowItem('', 'AULA F99 Pro', () => changeDevice('aula'), {active:isAula(),disabled:!!session}),
        rowItem('', 'Windows / Linux', () => changeDevice('standard',false), {active:!isAula()&&!apple,disabled:!!session}),
        null,
        ...(isAula() ? [
          'ANSI US · White Black Grey',
          rowItem('aula-light', 'Backlight', dialLight, {active:!!aulaDial.light}),
        ] : [
          'Key legends',
          ...Object.keys(legends).map(k=>rowItem('',legends[k],()=>changeLayout({layout:k}),{active:k===layout})),
          null,
          rowItem('numpad','Number pad',()=>changeLayout({extension:!extension}),{active:extension}),
        ])
      ], {width:224})
    }
"""+s[end:]
    one("numpad: () => changeLayout({ extension: !extension }),","numpad: () => isAula() ? dialLight() : changeLayout({ extension: !extension }),")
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
