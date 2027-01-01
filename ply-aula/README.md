# Ply · AULA F99 Pro

An interactive study of the **White Black Grey**, US ANSI AULA F99 Pro in the same keyboard workspace as [Ply Mac](../ply-mac/). The keyboard is rendered locally with Canvas, not drawn over a photograph. The edition is independent of the manufacturer.

[Standalone HTML](index.html) · [Silent screen recording](demo.mp4) · [Instrument close-up](images/instrument.webp)

[![The White Black Grey keyboard in the Ply activity workspace](preview.webp)](images/workspace.webp)

## Try it

1. Download `index.html` and open it directly in a modern browser. No server, network connection or sign-in is required. The initial statistics are fictional sample data.
2. Select a cap or use the keyboard map’s arrow-key navigation. Inspect its count and hold time; select the same cap again to return to the whole instrument. **Relief** changes the projection and uses height to encode activity, not the physical height of an individual switch. **Shortcuts** traces the combinations.
3. Click the encoder to mute, rotate it with a drag or wheel, or hold it to switch between volume and lighting. With the dial focused, use arrow keys to turn, Enter to press, or M to change modes. On a phone, expand the instrument and swipe it horizontally for larger targets. The dial is an interface simulation: it does not change your computer’s sound settings or configure a physical keyboard.

## Model notes

- **Layout:** 99 switches plus a separate pressable rotary encoder, not 100 switches. The six rows contain 16 / 19 / 19 / 17 / 17 / 11 keys. The function banks, narrow navigation column, arrows and number pad retain their separate positions. The manual lists a 406.76 × 139.31 × 43.28 mm enclosure; this is a visual reconstruction, not manufacturing CAD.
- **Finish:** the top-printed White Black Grey set has porcelain alphas, grey modifiers, dark accents, an off-white case and a machined-looking encoder ring. Material and lighting are reconstructed from photographs, not measured physical samples.
- **References:** [official EPOMAKER × AULA F99 Pro listing](https://epomaker.com/products/epomaker-x-aula-f99-pro), [White Black Grey top view](https://epomaker.com/cdn/shop/files/IMG_0643.png), [AULA F99 Pro guide, layout on p. 2](https://www.aulastar.com/uploads/soft/20250611/1-250611111G14V.pdf#page=2). No manufacturer photography is embedded or redistributed.

## Development

The checked-in HTML is the file to open. To regenerate it, run `python3 -B .github/aula/build.py` from the repository root. The generator takes the shell, typography, keyboard statistics, charting and native interactions from `ply-mac/index.html`, and adds the F99 Pro's dedicated geometry and finish. `python3 -B .github/aula/build.py --check` detects stale generated output. Settings for this edition use a separate storage namespace.

To reproduce the screenshots and silent H.264 demo, install the repository’s Playwright dependency, Chrome and an FFmpeg build with libwebp and libx264, then run `node .github/aula/qa-capture.cjs`. Set `CHROME_BIN` or `FFMPEG` if they are not on your path.

[All templates](../README.md) · [Credits](../CREDITS.md)
