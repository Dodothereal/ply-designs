# Ply · AULA F99 Pro

An interactive reconstruction of the **White Black Grey**, US ANSI AULA F99 Pro in the same keyboard workspace as [Ply Mac](../ply-mac/). This second pass separates the actual keyboard's shape and finish from the data drawn on it. The instrument is drawn and lit locally in Canvas, not drawn over a photograph.

[Standalone HTML](index.html) · [Silent screen recording](demo.mp4) · [Physical Studio view](images/studio-instrument.webp)

[![Studio projection of the F99 Pro's factory profile](images/studio.webp)](images/studio-instrument.webp)

## Try it

1. Download `index.html` and open it directly in a modern browser. No server, network connection or sign-in is required. The initial statistics are fictional sample data.
2. Select a cap or use the keyboard map’s arrow-key navigation. Inspect its count and hold time; select the same cap again to return to the whole instrument. The schematic cutaway shows a generic MX-compatible spring; long keys also have schematic stabilizers.
3. Switch between the four views with the toolbar or **1 / 2 / 3 / 4**. **Heatmap** uses an amber inlay to show relative activity independently of each key’s stock color. **Relief** adds data-driven height. **Shortcuts** traces the combinations. **Studio** shows only the physical row profile, plain original legends and material finish; other views and count preferences remain available when switching back.
4. In the simulated Office mode, click the encoder to mute and turn it with a drag or wheel to adjust volume. Hold the dial to enter Game mode; turn to adjust light and press to cycle illustrative RGB effects. With the dial focused, use arrow keys to turn, Enter to press, or M to change modes. The separate light icon toggles simulated illumination. The encoder does not change your computer’s sound settings or configure a physical keyboard.
5. On a phone, expand the instrument and swipe it horizontally for larger targets. A typing session counts supported physical F99 Pro key positions only while the board is in its active recording state.

## Model notes

- **Layout:** 99 switches plus a separate pressable rotary encoder, not 100 switches. The six rows contain 16 / 19 / 19 / 17 / 17 / 11 keys. The function banks, narrow navigation column, arrows and number pad retain their separate positions. The manual lists a 406.76 × 139.31 × 43.28 mm enclosure. The silhouette uses those documented dimensions with photo-derived sculpted profiles and case details; this is a visual reconstruction, not manufacturing CAD.
- **Finish:** the top-printed White Black Grey set has porcelain alphas, grey modifiers, dark accents, an off-white case and a silver encoder. Separate keycap crown, heel and switch height, object-space matte microtexture, plate apertures, local RGB illumination and the case's upper and lower housing are drawn programmatically.
- **Input:** the model's real inventory governs keyboard recording and imports. Unsupported physical codes from other boards are not shown as phantom switches. Imports of unrelated keys are rejected with an explanation. The rotary control, lighting modes and MX cutaway are illustrative rather than device firmware or exact supplied switch claims.
- **References:** [official EPOMAKER × AULA F99 Pro listing](https://epomaker.com/products/epomaker-x-aula-f99-pro), [White Black Grey top view](https://epomaker.com/cdn/shop/files/IMG_0643.png), [AULA F99 Pro guide, layout on p. 2 and knob operation on p. 6](https://www.aulastar.com/uploads/soft/20250611/1-250611111G14V.pdf#page=2). No manufacturer photography is embedded or redistributed. Colors, exact optical finish and component shape have not been physically measured.

## See the iteration

The two actual renders below use the same sample date, browser size, projection and expanded layout. V1 is left; V2 is right.

![Expanded Heatmap render from V1 and V2 side-by-side](images/comparison.webp)

[Heatmap workspace](images/workspace.webp) · [Relief and hold inspection](images/relief.webp) · [Encoder and keypad](images/detail.webp) · [Phone layout](images/mobile.webp)

## Development

The checked-in HTML is the file to open. To regenerate it, run `python3 -B .github/aula/build.py` from the repository root. The generator takes the shell, typography, keyboard statistics, charting and native interactions from `ply-mac/index.html`, and adds the F99 Pro's dedicated geometry, finish and Studio presentation. `python3 -B .github/aula/build.py --check` detects stale generated output. Settings for this edition use a separate storage namespace.

When illuminated, the enclosure mesh is cached only after the exact projection has settled, at the current canvas resolution. The unlit model and canvases above 12 million backing pixels use the original vector path; the former also avoids a repeated Chromium canvas-readback regression. Lighting, knob position, indicators and cap animation remain live. Camera transitions are still drawn as vectors.

The repository’s browser regression suite includes the F99 Pro. To reproduce the screenshots and silent H.264 demo, install the repository’s Playwright dependency, Chrome and an FFmpeg build with libwebp and libx264, then run `node .github/aula/qa-capture.cjs`. Set `CHROME_BIN` or `FFMPEG` if they are not on your path; set `AULA_BASELINE` to a local V1 HTML file to reproduce the optional two-render comparison.

For a controlled responsiveness comparison, run `node .github/aula/qa-benchmark.cjs path/to/v1.html ply-aula/index.html`. It alternates three 40-click browser trials per edition at a fixed clock, 1440 × 900 and DPR 1. Its event-to-second-animation-frame result is a browser responsiveness estimate, not display input-to-photon timing or physical-hardware latency.

### Measured tradeoff

On an Apple M2 with Chrome 159 at 1440 × 900 (DPR 1), the final V2 was compared with V1 using 120 trusted physical Map/Relief clicks per version, three interleaved trials each:

| Metric | V1 | V2 |
| --- | ---: | ---: |
| Event → second animation frame, median | 26 ms | 30 ms |
| Event → second animation frame, p95 | 33 ms | 37 ms |
| Transition animation-frame interval, p95 | 18 ms | 22 ms |
| Median script work per trial, CDP | 390.95 ms | 787.84 ms |
| Median total task time per trial, CDP | 900.89 ms | 1401.44 ms |

The richer material, chassis and switch renderer costs more CPU than V1. In a separate pre-cache run, median script work was 815.34 ms and total task time was 1452.60 ms; the cache reduces repeat geometry work, but the separate measurements do not establish an input-latency speedup.

To check the cache without changing the product, compare with the preserved pre-cache standalone using `node .github/aula/qa-pixels.cjs path/to/pre-cache.html ply-aula/index.html`. At three viewport sizes and device-pixel ratios, the lit-state screenshot comparison had very small edge-antialias differences (worst average channel delta below 0.003/255); after repeated canvas readbacks, the three unlit and three expanded-unlit states matched raw RGBA exactly. The other states are not claimed to be pixel-identical.

[All templates](../README.md) · [Credits](../CREDITS.md)
