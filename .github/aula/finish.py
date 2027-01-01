"""Install the F99 Pro's material and double-shot marking renderer in Ply."""
from pathlib import Path


def transform(s: str) -> str:
    target = "    function keyPaint(ctx, g, raw, emphasis, press, fade) {"
    assert s.count(target) == 1, "Ply key painting hook changed"
    art = Path(__file__).with_name("finish-caps.js").read_text(encoding="utf-8").rstrip()
    s = s.replace(
        target,
        art + "\n\n" + target + "\n      if (g.k.aula) return aulaPaintCap(ctx, g, raw, emphasis, press, fade)",
    )

    start = s.index("    function switchDrawing(code) {")
    end = s.index("    function holdWitness(c, v) {", start)
    witness = Path(__file__).with_name("finish-witness.js").read_text(encoding="utf-8")
    return s[:start] + witness.rstrip() + "\n" + s[end:]
