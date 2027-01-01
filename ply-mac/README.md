# Ply Mac

**Ply 2.0** · The newest iteration of Ply.

[Download HTML](https://github.com/Dodothereal/ply-designs/releases/latest/download/Ply-Mac.html) · [Watch the recording](https://cdn.jsdelivr.net/gh/Dodothereal/ply-designs@main/ply-mac/demo.mp4) · [Source](index.html)

[![A dark Mac-style keyboard with an activity graph and ranked keys.](preview.webp)](https://cdn.jsdelivr.net/gh/Dodothereal/ply-designs@main/ply-mac/demo.mp4)

Pick a key to see its count and hold time, then replay the switch travel. Compare layouts and examine typing patterns across the day. The public copy uses sample data.

## Select the keyboard

The existing **Keyboard Stats** workspace now supports the **AULA F99 Pro** alongside the original Mac and Windows / Linux models. Open the keyboard model/layout dropdown under the keyboard (initially **Mac · US QWERTY** or the local keyboard legend) and select **AULA F99 Pro**. It opens in the same **top-down Heatmap** as Mac. There is no separate AULA app, download, workspace or data store.

[![The AULA F99 Pro overhead in the existing Ply Mac keyboard workspace](images/aula-top-down.webp)](images/aula-switching.mp4)

[Watch model switching](images/aula-switching.mp4) · [Native model chooser](images/aula-chooser.webp) · [Expanded top-down keys](images/aula-expanded.webp) · [Encoder and keypad](images/aula-detail.webp) · [Phone layout](images/aula-mobile.webp)

![Same Ply Mac workspace and sample date, original Mac on the left and selected AULA F99 Pro on the right](images/aula-models.webp)

- The F99 Pro uses its fixed White Black Grey US ANSI layout: **99 switches plus a separate rotary encoder**. Its numeric keypad remains attached, including when expanded; on a phone swipe the enlarged instrument sideways.
- Original Mac / PC locale, optional numpad and previous standard view are restored when switching back. Count labels and statistics are shared across the models; existing local data and downloads use their original namespace and format. The selected model is retained on reload. The board cannot change hardware models during a typing session.
- The usual Heatmap, Relief and Shortcuts actions work on both. Heatmap remains the default physical overhead view; Relief exaggerates activity heights. Select a cap to inspect its hold replay.
- The F99 rotary encoder and light button are local simulations. The dial turns with a wheel, drag or arrow keys, presses to mute in Office mode or cycle illustrative effects in Game mode, and switches modes with a hold or M. They do not operate physical hardware or change system volume.
- Visual reference: [official F99 Pro gallery](https://epomaker.com/products/epomaker-x-aula-f99-pro) and [AULA hardware manual](https://www.aulastar.com/uploads/soft/20250611/1-250611111G14V.pdf#page=2) (406.76 × 139.31 × 43.28 mm enclosure). The model is photograph-derived, not factory CAD or a physically measured sample. The original Mac spring/scissor witness remains intact; the F99 cutaway is a generic mechanical illustration. No product photos are embedded.

The existing `index.html` is the source of truth and still opens offline. To reproduce this integration against the original Ply 2.0 keyboard at commit `eb2bd56`, provide that file to `python3 -B .github/aula/integrate.py --base path/to/original-ply-mac.html --check`. The source layers and optional pixel/model QA live in `.github/aula/` and `.github/aula-integrated/`. The usual release includes the same six templates and the same `Ply-Mac.html` download name.

With the repository's Playwright dependency, Chrome and FFmpeg (libwebp/libx264), `node .github/aula-integrated/capture.cjs` regenerates the new device gallery and switching demonstration without touching the original Mac preview/recording. To repeat the Mac canvas preservation test, run `node .github/aula-integrated/qa-mac-regression.cjs path/to/original-ply-mac.html ply-mac/index.html`. The usual repository browser suite exercises the actual integrated selector, both keyboard models and their shared data.


Press **⌘ K** or **Ctrl K** to change workspaces. Press **I** to inspect the selected design. When porting this keyboard, preserve key widths, row offsets, the resting hit area and the press and release timing.

[Compare the other keyboard](../ply-keyboard/)

[All templates](../README.md) · [Credits](../CREDITS.md)
