"""Add device-specific F99 finishes to Ply Mac, without replacing its renderer."""
from pathlib import Path

HERE = Path(__file__).resolve().parent


def inject(source: str, landmark: str, snippet: str, dispatch: str) -> str:
    if source.count(landmark) != 1:
        raise ValueError(f'Ply keyboard landmark changed: {landmark}')
    return source.replace(
        landmark,
        (HERE / snippet).read_text(encoding="utf-8").rstrip()
        + "\n\n" + landmark + "\n      " + dispatch,
        1,
    )


def transform(source: str) -> str:
    source = inject(
        source, "    function keyPaint(ctx, g, raw, emphasis, press, fade) {",
        "integrated-caps.js",
        "if (g.k.aula) return aulaPaintCap(ctx, g, raw, emphasis, press, fade)",
    )
    source = inject(
        source, "    function switchDrawing(code) {",
        "integrated-witness.js",
        "if (byCode.get(code)?.aula) return aulaSwitchDrawing(code)",
    )
    return inject(
        source, "    function legendPaint() {",
        "integrated-legend.js",
        "if (caps.some(k => k.aula)) return aulaLegendPaint()",
    )
