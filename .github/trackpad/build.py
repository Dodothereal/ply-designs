"""Install the Trackpad Stats workspace into the offline Ply Mac document."""

import json
import re
from pathlib import Path

HERE = Path(__file__).resolve().parent


def read(name):
    return (HERE / name).read_text(encoding="utf-8").rstrip()


def deck_legends(source):
    """Reuse just the required Mac key engravings, including in an Inspect export."""
    script = source.split('<script data-part="keyboard">', 1)[1].split("</script>", 1)[0]
    art = script.split("const macArt = {", 1)[1].split("    }", 1)[0]
    symbols = dict(re.findall(r"^      (Fn|Ctrl|Cmd|Opt): '([^']+)'", art, re.M))
    alphabet = script.split("const engravings = {", 1)[1].split("const fnArt = {", 1)[0]
    letters = {
        key: [float(width), path]
        for key, width, path in re.findall(
            r"^      ([a-z]): \[\s*([\d.]+),\s*'([^']+)'", alphabet, re.M
        )
    }
    used = set("fncontroloptioncommand")
    if len(symbols) != 4 or not used.issubset(letters):
        raise ValueError("Missing Mac palm rest legends")
    return json.dumps({**symbols, **{c: letters[c] for c in sorted(used)}})


def trackpad_edition(source):
    """Keep both full, offline documents identical apart from their entry point."""
    if source.count('data-ply="full"') != 1 or source.count("<title>Ply</title>") != 1:
        raise ValueError("Unexpected Ply document header")
    return source.replace('data-ply="full"', 'data-ply="full" data-home="trackpad"').replace(
        "<title>Ply</title>", "<title>Ply Trackpad</title>"
    )


def install(source):
    def replace(key, value):
        nonlocal source
        if source.count(key) != 1:
            raise ValueError(f"Unexpected Ply workspace landmark: {key[:80]}")
        source = source.replace(key, value, 1)

    # Keep built-in pin shortcuts intact. Reserve adjacent slots for both
    # input devices on a phone, including for previously saved pin lists.
    replace("  'keyboard',\n]\nlet pinIds", "  'keyboard',\n  'trackpad',\n]\nlet pinIds")
    default = "location.hash.slice(1) || (apps.some(a=>a.id==='keyboard')?'keyboard':'')"
    if source.count(default) != 2:
        raise ValueError("Expected initial navigation and browser history handler")
    source = source.replace(default, default.replace(" || ", " || root.dataset.home || "))
    replace(
        "  if (!favourites.includes(active)) favourites.splice(slots - 1, 1, active)",
        """  if (['keyboard', 'trackpad'].includes(current.id)) {
    const pair = buttons.filter(b => ['keyboard', 'trackpad'].includes(b.dataset.app) &&
      (b === active || b.dataset.pinned === 'true'))
    favourites.splice(0, slots, ...favourites.filter(b => !pair.includes(b)).slice(0, slots - pair.length), ...pair)
  } else if (!favourites.includes(active)) favourites.splice(slots - 1, 1, active)""",
    )
    replace("    case 'keystats': {", read("icons.js") + "\n    case 'keystats': {")
    replace("  'keystats',\n  'keymap',", "  'trackpad',\n  'padclick',\n  'padswipe',\n  'keystats',\n  'keymap',")

    # The current workspace is also exportable on its own from Inspect.
    # Include the exact keyboard toolbar, number and mode rules under a
    # separate prefix so that a standalone export doesn't need either board.
    keyboard = source.split('<style data-part="keyboard">', 1)[1]
    chrome = keyboard[keyboard.index(".keyboard {"):keyboard.index(".kd-instrument {")]
    chrome = chrome.replace(".keyboard", ".trackpad").replace("kd-", "tp-")
    css = chrome + read("trackpad.css")
    script = read("workspace.js")
    for section in ("data", "deck", "glass", "surface", "charts", "session"):
        token = f"    // include {section}"
        if script.count(token) != 1:
            raise ValueError(f"Missing workspace section: {section}")
        script = script.replace(token, read(section + ".js"))
    if script.count("'__DECK_LEGENDS__'") != 1:
        raise ValueError("Missing Mac deck legend placeholder")
    script = script.replace("'__DECK_LEGENDS__'", deck_legends(source))
    recorder = (HERE.parent.parent / "ply-mac" / "TrackpadRecorder.swift").read_text(encoding="utf-8")
    if script.count("'__MAC_RECORDER__'") != 1:
        raise ValueError("Missing Mac recorder download")
    script = script.replace("'__MAC_RECORDER__'", json.dumps(recorder).replace("<", "\\u003c"))
    for tag, text in (("style", css), ("script", script)):
        marker = f'<{tag} data-part="git">'
        replace(marker, f'<{tag} data-part="trackpad">\n{text}\n</{tag}>\n{marker}')
    from trackpad.macbook import install as install_macbook
    return install_macbook(source)
