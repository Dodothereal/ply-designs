# Adding a template

Place each project directly at the repository root, alongside `ply/`, `spris/` and `tandem/`. Give a distinct edition its own folder so the previous design remains available. The root contains the projects. Shared checks and release tooling live under `.github/`.

1. Add a lowercase, hyphenated folder with a self-contained `index.html`. Keep the styles, icons, motion and interactions intact. Use sample data that can be published.
2. Capture `preview.webp` and `demo.mp4` from the working file. The current previews are 1440 × 900 and the recordings are silent H.264 at 60 fps. Include a short `README.md` with the actions worth trying.
3. Register the folder and a stable HTML filename in [the catalog](.github/catalog.json). Update [the main table](README.md), [release notes](.github/release-notes.md) and [media credits](CREDITS.md). Keep download names stable between releases.
4. Add a browser check in [check.cjs](.github/check.cjs) for the new template. Check phone, tablet and desktop layouts. Try rapid changes, keyboard navigation, reduced motion and interrupted transitions.
5. Review the actual files and recordings for personal details before pushing. Keep usage snapshots, real session data, keyboard logs, calls, private projects and machine paths out of the public tree.

## Build and test

Use Python 3.10 or newer, Node.js 22 or newer and a Chrome installation. The templates themselves do not need Python or Node.

```sh
python3 -B .github/release.py dist
npm ci --prefix .github --ignore-scripts --no-audit --no-fund
BROWSER_CHANNEL=chrome node .github/check.cjs dist
```

Use a fresh output directory for each build. Replace `dist` in both commands to keep prior outputs. In PowerShell, set `$env:BROWSER_CHANNEL = 'chrome'` before running `node .github/check.cjs dist`. Set `CHROME_BIN` to the executable path instead if using a portable Chrome installation.

The package check compares the root folders with the catalog, checks the HTML and media, verifies both installers and compares every file in the combined ZIP. The browser checks open every standalone download offline. For the AULA edition, regenerate `ply-aula/index.html` with `python3 -B .github/aula/build.py` after editing the source layers in `.github/aula/`. Use `--check` to verify the result byte-for-byte. For each Tandem edition, two isolated Chromium processes exchange generated audio and video over local WebRTC, first with a manual invite and then with the packaged server. They check that both receivers decode changing camera and screen frames, and test messages, muting, stopping one share, restarting it and hanging up. The tests never request physical cameras or screen capture.

## Publish and verify

The [release workflow](.github/workflows/release.yml) runs on changes to a template, its preview assets, the credits or the release tooling on `main`. After the checks pass, it publishes the complete set of templates, call kits, combined ZIP and checksums as a versioned GitHub Release. A failed run leaves the last published set available. Documentation-only edits do not need a release.

To verify a public release, start from its tagged checkout. Use its tag and a fresh missing directory, then run the browser checks against the downloaded files.

```sh
python3 -B .github/download.py v2.0.0 release-files
npm ci --prefix .github --ignore-scripts --no-audit --no-fund
BROWSER_CHANNEL=chrome node .github/check.cjs release-files
```

If you already have the published assets, run `python3 -B .github/release.py --check release-files` to verify them and prepare both call kits for testing. The [latest release](https://github.com/Dodothereal/ply-designs/releases/latest) always lists the current tag.
