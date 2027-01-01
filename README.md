# Ply Designs

Every template lives in its own **top-level folder**. The working `index.html` in that folder is the design source of truth.

**Copy the design directly.** Match the original layout, spacing, typography, SVG paths, timing, easing and responsive behavior as closely as possible. Interpret only the parts for which no design exists.

[Open the library](https://ply-designs.dodothereal.chatgpt.site/) · [Download all seven HTML files](https://github.com/Dodothereal/ply-designs/releases/latest/download/Ply-Designs.zip) · [Latest release](https://github.com/Dodothereal/ply-designs/releases/latest)

[![Ply switching from a terrain chart to a heatmap, daily bars and a flow diagram.](ply/motion.webp)](https://ply-designs.dodothereal.chatgpt.site/?watch=ply)

## Templates

Download one HTML file and open it in a browser. No build step or account is required. Each folder also includes a full-size screenshot and a silent 60 fps screen recording.

| Template | What to try | Preview | Download |
| --- | --- | --- | --- |
| [**Ply**](ply/) | Workspaces, controls and animated SVGs | [Open](https://ply-designs.dodothereal.chatgpt.site/ply/) · [Watch MP4](https://cdn.jsdelivr.net/gh/Dodothereal/ply-designs@main/ply/demo.mp4) | [HTML](https://github.com/Dodothereal/ply-designs/releases/latest/download/Ply.html) |
| [**Ply Keyboard**](ply-keyboard/) | Key counts, holds and shortcut combinations | [Open](https://ply-designs.dodothereal.chatgpt.site/ply-keyboard/) · [Watch MP4](https://cdn.jsdelivr.net/gh/Dodothereal/ply-designs@main/ply-keyboard/demo.mp4) | [HTML](https://github.com/Dodothereal/ply-designs/releases/latest/download/Ply-Keyboard.html) |
| [**Ply Mac**](ply-mac/) | Switch between Mac and AULA F99 Pro, then replay a keypress | [Open](https://ply-designs.dodothereal.chatgpt.site/ply-mac/) · [Watch MP4](https://cdn.jsdelivr.net/gh/Dodothereal/ply-designs@main/ply-mac/demo.mp4) · [Watch the switch](ply-mac/images/aula-switching.mp4) | [HTML](https://github.com/Dodothereal/ply-designs/releases/latest/download/Ply-Mac.html) |
| [**Ply Trackpad**](ply-trackpad/) | Map clicks and swipes on a MacBook or Magic Trackpad | [Open](https://ply-designs.dodothereal.chatgpt.site/ply-trackpad/) · [Watch MP4](https://cdn.jsdelivr.net/gh/Dodothereal/ply-designs@main/ply-trackpad/demo.mp4) | [HTML](https://github.com/Dodothereal/ply-designs/releases/latest/download/Ply-Trackpad.html) |
| [**Spris**](spris/) | Streaming, playback and downloads | [Open](https://ply-designs.dodothereal.chatgpt.site/spris/) · [Watch MP4](https://cdn.jsdelivr.net/gh/Dodothereal/ply-designs@main/spris/demo.mp4) | [HTML](https://github.com/Dodothereal/ply-designs/releases/latest/download/Spris.html) |
| [**Tandem**](tandem/) | Two cameras and two screens with a floating dock | [Open](https://ply-designs.dodothereal.chatgpt.site/tandem/) · [Watch MP4](https://cdn.jsdelivr.net/gh/Dodothereal/ply-designs@main/tandem/demo.mp4) | [HTML](https://github.com/Dodothereal/ply-designs/releases/latest/download/Tandem.html) · [App kit](https://github.com/Dodothereal/ply-designs/releases/latest/download/Tandem-app.zip) |
| [**Tandem Ply**](tandem-ply/) | Side controls and a draggable screen divider | [Open](https://ply-designs.dodothereal.chatgpt.site/tandem-ply/) · [Watch MP4](https://cdn.jsdelivr.net/gh/Dodothereal/ply-designs@main/tandem-ply/demo.mp4) | [HTML](https://github.com/Dodothereal/ply-designs/releases/latest/download/Tandem-Ply.html) · [App kit](https://github.com/Dodothereal/ply-designs/releases/latest/download/Tandem-Ply-app.zip) |

## Using a template in a project

Start with the working HTML. In Ply, press **I** to inspect an interaction or **⌘ K** / **Ctrl K** to find a workspace. Use the recordings to check how states connect. Compare the result at phone, tablet and desktop sizes, including what happens when someone reverses an action midway.

When handing a template to a coding agent, give it the folder and this instruction.

```text
Use this folder's index.html as the source of truth. Run it first.
Copy the existing design and behavior as faithfully as the target stack allows.
Keep the typography, spacing, SVG geometry, hit areas, easing, delays and durations.
Preserve focus, keyboard navigation, reduced motion and responsive layouts.
Change the data and product logic as needed. Interpret only missing design decisions.
Verify the result against the original during transitions and at rest.
```

## Recordings

Select any screenshot to watch that template in use.

[![Ply Trackpad showing a MacBook palm rest with a click and swipe heatmap, ranked zones and touch balance.](ply-trackpad/preview.webp)](https://ply-designs.dodothereal.chatgpt.site/?watch=ply-trackpad)

| [Ply](ply/) | [Spris](spris/) |
| --- | --- |
| [![A terrain chart of sample token usage with model and cache breakdowns.](ply/preview.webp)](https://ply-designs.dodothereal.chatgpt.site/?watch=ply) | [![Spris showing Charge above a row of film covers.](spris/preview.webp)](https://ply-designs.dodothereal.chatgpt.site/?watch=spris) |

| [Ply Keyboard](ply-keyboard/) | [Ply Mac](ply-mac/) |
| --- | --- |
| [![A keyboard heatmap with a numeric keypad, per-key counts and a time-of-day graph.](ply-keyboard/preview.webp)](https://ply-designs.dodothereal.chatgpt.site/?watch=ply-keyboard) | [![A dark Mac-style keyboard with an activity graph and ranked keys.](ply-mac/preview.webp)](https://ply-designs.dodothereal.chatgpt.site/?watch=ply-mac) |

| [Tandem](tandem/) | [Tandem Ply](tandem-ply/) |
| --- | --- |
| [![Two preview cameras above two shared screens with a floating call dock.](tandem/preview.webp)](https://ply-designs.dodothereal.chatgpt.site/?watch=tandem) | [![Comparing two shared screens alongside a pair of camera previews.](tandem-ply/preview.webp)](https://ply-designs.dodothereal.chatgpt.site/?watch=tandem-ply) |

## Running the apps

**Ply** opens with sample data in all four editions. Both Ply Mac and Ply Trackpad include Keyboard Stats and Trackpad Stats. Browser sessions capture gestures on the illustrated pad. To map physical touches, use the [optional Mac recorder](ply-trackpad/#record-physical-positions-on-a-mac). Keep personal usage logs and recordings out of public templates.

**Spris** includes a compact copy of *Charge* for offline playback in the download. Other films stream from their public hosts. Scenes stay hidden until you select them.

**Tandem** and **Tandem Ply** both support a camera and screen from each person at the same time. The HTML files use a private invite and reply. For call links or an installable web app, unzip the corresponding app kit and run `node server.mjs` with Node.js 20 or newer. Use HTTPS between devices. Screen capture depends on the browser and operating system. Each kit includes a setup guide.

## Releases

The [latest release](https://github.com/Dodothereal/ply-designs/releases/latest) contains every standalone HTML, both call app kits, a combined ZIP and SHA-256 checksums. The individual download links always point to that release. Open a versioned release to keep a specific revision.

[Adding a template and checking a release](CONTRIBUTING.md) · [Media credits and licenses](CREDITS.md)
