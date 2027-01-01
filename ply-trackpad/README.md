# Ply Trackpad

[Open Trackpad Stats](https://ply-designs.dodothereal.chatgpt.site/ply-trackpad/) · [Download HTML](https://github.com/Dodothereal/ply-designs/releases/latest/download/Ply-Trackpad.html) · [Watch the recording](demo.mp4) · [Phone layout](mobile.webp)

[![A MacBook palm rest with a click and swipe heatmap, ranked zones and left and right touch totals.](preview.webp)](https://ply-designs.dodothereal.chatgpt.site/?watch=ply-trackpad)

**Ply Trackpad** opens directly on Trackpad Stats. [Ply Mac](../ply-mac/) opens on Keyboard Stats. Both HTML files contain both workspaces. Use the trackpad and keyboard icons in the sidebar or search with **⌘ K** or **Ctrl K**.

## Read the glass

Switch between **MacBook** and **Magic Trackpad** below the glass. Both show the same gestures. Your selection, date range and session stay in place when you switch.

- **Heatmap** shows individual gestures in a small session. As activity builds up, dots mark clusters of clicks and short lines follow the local angle of swipes. Brighter marks mean more activity. Hover or touch and hold to see the breakdown within about 5 mm of a spot on the model. A swipe that doubles back counts once at that spot.
- **Clicks** uses dots for primary clicks and rings for secondary clicks. Nearby clicks share a mark in a busy view. **Swipes** traces paths from a starting dot to an arrowhead. On a busy pad the arrows show a sample of the paths. Every gesture contributes to the shading.
- **Touch balance** splits gestures by the half of the glass where they began. The two illustrations are drawn from fixed curves. Select a half or one of the nine zones to filter the totals and activity. Use the arrows beside Touch balance to see the direction compass or click types.
- Drag over the chart to narrow the time range. Try **By hour** and **By weekday** to find patterns across days. Replay follows the last 12 gestures in the selection.

Press **1**, **2** or **3** to switch views. **G** shows the zone grid, **F** expands the glass and **R** replays gestures. Focus the glass or the chart and use the arrow keys and **Enter** to select. **Esc** stops playback, pauses recording or clears a selection.

## Try your own gestures

**Start session** records only on the drawn pad. Click, right-click, tap, drag or scroll there. A scroll path starts at the pointer and follows relative wheel movement. A browser cannot report absolute finger positions on a physical trackpad. Leaving the page or switching apps pauses the session.

Choose **End** and open the export menu. **Heatmap image** saves just the glass. **Device image** includes the housing. Both PNGs are 2,400 pixels wide. Use **Gesture data** for a JSON recording you can reopen or **Gesture list** for a CSV file.

The session holds up to 10,000 gestures. **My gestures** stores the last 2,000 browser gestures from the past year in this browser when local storage is available. Use **Clear my gestures** in the source menu to erase them. The default **Sample data** is generated locally. Imported files stay in memory and separate from saved browser gestures.

## Record physical positions on a Mac

1. Open **Session options** beside Start session and choose **Record on a Mac**. Save the [Swift recorder](../ply-mac/TrackpadRecorder.swift).
2. In Terminal, open its folder and run `swift TrackpadRecorder.swift`. This requires macOS and the Xcode Command Line Tools.
3. Choose **Start session** in the Mac window and keep the pointer over its pad as you click and swipe. The recorder reads [AppKit contact positions](https://developer.apple.com/documentation/appkit/nstouch/normalizedposition) only in this window. It pauses on focus loss and writes only when you choose **Save JSON**.
4. Drop the JSON file onto the pad or select it with **Open trackpad data**. **Mac recording** identifies the imported session. Positions are scaled to the illustrated glass on either model. For a multi-finger swipe the line follows the center of the group.

## Reproduce the page

The shared build uses the original Ply Mac 2.0 document. The gesture model, drawing, charts, session handling and styles live in [the trackpad sources](../.github/trackpad/). From the repository root, with the [browser dependencies](../CONTRIBUTING.md) installed, run the following.

```sh
mkdir -p _build
git show eb2bd56:ply-mac/index.html > _build/original-ply-mac.html
python3 -B .github/aula/integrate.py --base _build/original-ply-mac.html --check
BROWSER_CHANNEL=chrome node .github/trackpad/qa.cjs
BROWSER_CHANNEL=chrome node .github/trackpad/qa.cjs ply-trackpad/index.html
```

Omit `--check` to rebuild both HTML files. On a Mac, run `swift ply-mac/TrackpadRecorder.swift --self-test > _build/contacts.json` and set `PLY_TRACKPAD_TEST=_build/contacts.json` for the first browser check to import the recorder's simulated contacts. With FFmpeg on the path, `node .github/trackpad/capture.cjs` refreshes the screenshots and walkthrough using only scripted gestures and sample data.

[All templates](../README.md) · [Media credits](../CREDITS.md)
