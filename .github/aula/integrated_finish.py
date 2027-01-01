"""Add device-specific F99 finishes to Ply Mac, without replacing its renderer."""
from pathlib import Path

HERE = Path(__file__).resolve().parent


def inject(source: str, landmark: str, snippets: tuple[str, ...], dispatch: str) -> str:
    if source.count(landmark) != 1:
        raise ValueError(f'Ply keyboard landmark changed: {landmark}')
    return source.replace(
        landmark,
        "\n\n".join((HERE / name).read_text(encoding="utf-8").rstrip() for name in snippets)
        + "\n\n" + landmark + "\n      " + dispatch,
        1,
    )


def transform(source: str) -> str:
    # Share the native hold replay timing. The spring's lower end stays
    # put while the stem compresses it and the contact closes against its stop.
    pivot = """      if ($('.kd-hinge', button)) {"""
    if source.count(pivot) != 1:
        raise ValueError("Missing keyboard replay location")
    source = source.replace(pivot, """      if ($('.kd-aula-leaf', button))
        parts.push(['.kd-aula-leaf', 'rotate(6deg)'])
""" + pivot)

    # Ply's Inspect view serializes the running functions for each section.
    for anchor, extra in [
        ("          drawRoutes,", """          changeDevice,
          aulaProjection,
          aulaProjectionShape,
          paintAulaChassis,
          aulaCaseSurface,
          drawAulaEncoder,
          aulaMould,
          shadeAulaCap,
          aulaSkirt,
          aulaCrown,
          aulaPaintCap,
          aulaPrint,"""),
        ("          switchDrawing,", """          aulaSectionMark,
          aulaSwitchDrawing,"""),
    ]:
        if source.count(anchor) != 1:
            raise ValueError(f"Missing Inspect section at {anchor}")
        source = source.replace(anchor, anchor + "\n" + extra)

    source = inject(
        source, "    function keyPaint(ctx, g, raw, emphasis, press, fade) {",
        ("integrated-print.js", "integrated-caps.js"),
        "if (g.k.aula) return aulaPaintCap(ctx, g, raw, emphasis, press, fade)",
    )
    source = inject(
        source, "    function switchDrawing(code) {",
        ("integrated-witness.js",),
        "if (byCode.get(code)?.aula) return aulaSwitchDrawing(code)",
    )
    return inject(
        source, "    function legendPaint() {",
        ("integrated-legend.js",),
        "if (caps.some(k => k.aula)) return aulaLegendPaint()",
    )
