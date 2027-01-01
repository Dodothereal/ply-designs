# Ply Mac

**Ply 2.0** · Keyboard Stats and Trackpad Stats.

[Download HTML](https://github.com/Dodothereal/ply-designs/releases/latest/download/Ply-Mac.html) · [Watch the recording](https://cdn.jsdelivr.net/gh/Dodothereal/ply-designs@main/ply-mac/demo.mp4) · [Source](index.html)

[![A dark Mac-style keyboard with an activity graph and ranked keys.](preview.webp)](https://cdn.jsdelivr.net/gh/Dodothereal/ply-designs@main/ply-mac/demo.mp4)

Pick a key to see its count and hold time, then replay the switch travel. Compare layouts and examine typing patterns across the day. The public copy uses sample data.

## Trackpad Stats

Select the trackpad icon beside Keyboard Stats or [open Trackpad Stats directly](https://ply-designs.dodothereal.chatgpt.site/ply-mac/#trackpad). Use the switch below the glass to view the same clicks and swipes on a MacBook or a Magic Trackpad. Hover or touch and hold to inspect a spot. Select a zone or a half, drag across the activity chart and replay the selection.

[![Trackpad Stats with a MacBook heatmap, ranked zones and touch balance](../ply-trackpad/preview.webp)](https://ply-designs.dodothereal.chatgpt.site/?watch=ply-trackpad)

**Start session** records interactions on the illustrated pad. To map physical touch positions, follow the [Mac recorder instructions](../ply-trackpad/#record-physical-positions-on-a-mac). [Ply Trackpad](../ply-trackpad/) contains the same workspaces and opens on the trackpad.

## Switch keyboards

In **Keyboard Stats**, use **Mac / AULA F99 Pro** just below the board. Click or tap either model, or focus the switch and use Left and Right. On a phone the second label shortens to **AULA**. Both models show the same activity, date range and count labels.

[![Mac above and AULA F99 Pro below, with the same sample data and model switch](images/aula-models.webp)](images/aula-switching.mp4)

[Watch the switch](images/aula-switching.mp4) · [Full dashboard](images/aula-top-down.webp) · [Layout menu](images/aula-chooser.webp) · [Expanded keys](images/aula-expanded.webp) · [Phone layout](images/aula-mobile.webp)

Mac opens on first use. Ply remembers your model on reload and keeps the original keyboard's locale, optional number pad and last view when you return. The layout menu still offers **Windows / Linux**. Choosing it changes the left button to **PC**. Finish a typing session before changing models.

## Explore the AULA F99 Pro

The White Black Grey model has 99 keys in a fixed US ANSI layout. The number pad stays attached. On a narrow display, expand the keyboard and swipe sideways or use the arrow keys to reach it.

- **Heatmap** opens directly overhead. Amber marks show usage even with the backlight off. Use the number button to display counts on the keys.
- **Relief** raises active keys. Select **E** and click the switch cutaway to replay the average hold. The stem, spring and moving contact follow the same timing.
- **Shortcuts** traces the combination through the gaps between keys. The space bar shows the combination and its usage when there is room.

[![Sculpted keys, status lamp, rotary dial and number pad](images/aula-detail.webp)](images/aula-relief.webp)

[See the raised board in Relief](images/aula-relief.webp)

Drag the dial, scroll over it or focus it and use the arrow keys. In **Office** mode it adjusts the simulated volume and a click toggles mute. Hold the dial or press **M** to enter **Game** mode, where turning adjusts brightness and clicking changes the lighting effect. The sun button restores the last brightness after switching the lights off. All controls are local simulations. They leave the computer's volume and hardware settings alone.

The [product gallery](https://epomaker.com/products/epomaker-x-aula-f99-pro) and [AULA manual](https://www.aulastar.com/uploads/soft/20250611/1-250611111G14V.pdf#page=2) informed the proportions. The model uses the documented 406.76 × 139.31 × 43.28 mm enclosure and estimates the smaller details from photographs. The switch section illustrates a generic mechanical mechanism. All key shapes, lettering and materials are drawn locally.

## Reproduce the integration

The standalone `index.html` opens offline. To check the generated keyboard against the original Ply Mac 2.0 file, run these commands from the repository root with Python, the repository's Playwright dependency, Chrome and FFmpeg available.

```sh
mkdir -p _build
git show eb2bd56:ply-mac/index.html > _build/original-ply-mac.html
python3 -B .github/aula/integrate.py --base _build/original-ply-mac.html --check
node .github/aula-integrated/qa-mac-regression.cjs _build/original-ply-mac.html ply-mac/index.html
node .github/check.cjs
```

The source layers live in `.github/aula/` and `.github/trackpad/`. Run `node .github/aula-integrated/capture.cjs` to refresh the model gallery and switching video. The original Mac preview and walkthrough remain available. The release keeps the `Ply-Mac.html` download name.

Press **⌘ K** or **Ctrl K** to change workspaces. Press **I** to inspect the selected design. When porting this keyboard, preserve key widths, row offsets, the resting hit area and the press and release timing.

[Compare the other keyboard](../ply-keyboard/)

[All templates](../README.md) · [Credits](../CREDITS.md)
