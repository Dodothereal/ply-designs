"""Compose the keyboard and trackpad renderers without duplicating their source."""
from pathlib import Path

HERE = Path(__file__).parent


def install(source):
    def replace(key, value):
        nonlocal source
        if source.count(key) != 1:
            raise ValueError(f"Unexpected MacBook landmark {key[:70]}")
        source = source.replace(key, value, 1)

    start = source.index('<script data-part="keyboard">')
    finish = source.index('</script>', start)
    original = source[start:finish]
    script = original
    def patch(key, value):
        nonlocal script
        if script.count(key) != 1:
            raise ValueError(f"Unexpected keyboard landmark {key[:70]}")
        script = script.replace(key, value, 1)

    patch('  init(host) {', '  init(host, paired = null) {')
    patch("    let layout = Object.hasOwn", """    if (paired) Object.assign(kbPref, {device:'standard', apple:true, extension:false, standardView:'map', numerals:false})
    let layout = Object.hasOwn""")
    patch("    function persistKeyboardOptions() {", "    function persistKeyboardOptions() {\n      if (paired) return")
    patch("let source = Object.keys(personal).length", "let source = !paired && Object.keys(personal).length")
    patch("    function updateSource() {", "    function updateSource() {\n      if (paired) return")
    patch("      updateHead(duration, why)", """      updateHead(duration, why)
      paired?.keys(facts.total, chosen && itemName(chosen))""")
    patch("      if (!isAula() && next &&", "      if (!paired && !isAula() && next &&")
    patch("      shape(0.221, 0.34, depth)", """      if (paired) {
        shape(0.128, 0.234)
        finish('#0c0c0d')
        ctx.lineWidth = Math.max(.65,u*.021)
        ctx.strokeStyle = '#ffffff52'
        ctx.stroke()
        ctx.beginPath()
        shape(0.104, 0.215)
        finish('#171718')
        ctx.restore()
        return
      }
      shape(0.221, 0.34, depth)""")
    patch("      if (!Object.keys(sessionData).length) {", "      if (!paired && !Object.keys(sessionData).length) {")
    patch("    return {\n      enter() {", """    return {
      paired: paired && {
        range: setRange, clear: () => select(null), numerals: changeNumerals,
        start: startSession, pause: pauseSession, end() { finish(false); refresh(0) },
        running: () => counting(), open: () => !!session,
        source(next) {
          if (next === 'session') { source = next; span = 'all'; clearFocus(); refresh(0) }
          else switchSource(next)
        },
        reload() {
          if (session) return
          try {
            const stored = loadData(storeKey,null)
            personal = stored ? deserialize(stored) : {}
          } catch { dataWarning = true }
        }
      },
      enter() {""")
    replace(original, script)
    replace("  'keyboard',\n  'trackpad',\n]\nlet pinIds", "  'keyboard',\n  'trackpad',\n  'macbook',\n]\nlet pinIds")
    source = source.replace("['keyboard', 'trackpad'].includes(", "['keyboard', 'trackpad', 'macbook'].includes(")
    replace("    case 'trackpad': {", """    case 'macbook':
      return box(3, 3.7, 18, 12.6, 1.8) + 'M3 16.3 1.5 19q-.2 1 1 1h19q1.2 0 1-1L21 16.3M10 18.1h4'
    case 'trackpad': {""")
    replace("    if (!unit) allowed.push(id)", """    if (!unit) allowed.push(id)
    if (!unit && id === 'macbook') allowed.push('keyboard','trackpad')""")
    replace("      if (id === 'flow') scripts.push", """      if (id === 'macbook') scripts.push(pickScript('keyboard'),pickScript('trackpad'))
      if (id === 'flow') scripts.push""")
    replace("  'trackpad',\n  'padclick',", "  'macbook',\n  'trackpad',\n  'padclick',")
    # In a standalone export the dependency scripts register before the parent.
    replace(" || root.dataset.home || (apps.some(a=>a.id==='keyboard')?'keyboard':''), false)\n  warmShell()",
            " || root.dataset.home || (solo && apps.some(a=>a.id==='macbook')?'macbook':apps.some(a=>a.id==='keyboard')?'keyboard':''), false)\n  warmShell()")
    replace("  const api = warm?.api || app.init(el)\n    mountBar(el)", """  const api = warm?.api || app.init(el)
    if (!solo && ['keyboard','trackpad'].includes(id)) {
      const shortcut = document.createElement('button')
      shortcut.className = 'btn line mb-join'
      shortcut.setAttribute('aria-label','MacBook overview')
      shortcut.innerHTML = icon('macbook',18) + '<span>MacBook</span>'
      shortcut.onclick = () => workspace('macbook')
      $('.kd-run,.tp-run', el).prepend(shortcut)
    }
    mountBar(el)""")
    for tag, ext in (('style', 'css'), ('script', 'js')):
        marker = f'<{tag} data-part="git">'
        code = (HERE / f'macbook.{ext}').read_text().strip()
        replace(marker, f'<{tag} data-part="macbook">\n{code}\n</{tag}>\n{marker}')
    return source
