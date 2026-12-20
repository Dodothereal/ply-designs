# Tandem Ply

[Download HTML](https://github.com/Dodothereal/ply-designs/releases/latest/download/Tandem-Ply.html) · [Download the app kit](https://github.com/Dodothereal/ply-designs/releases/latest/download/Tandem-Ply-app.zip) · [Watch the recording](https://cdn.jsdelivr.net/gh/Dodothereal/ply-designs@main/tandem-ply/demo.mp4) · [Source](index.html)

[![Comparing two shared screens alongside a pair of camera previews.](preview.webp)](https://cdn.jsdelivr.net/gh/Dodothereal/ply-designs@main/tandem-ply/demo.mp4)

Compare two shared screens with a draggable divider. The controls move from a side rail to the bottom on a phone.

### Try a direct call

The preview starts with sample cameras and screen shares. Both people open the standalone HTML in a browser.

1. Choose **New call**, set a display name, then choose **Create invite**. Send the invite privately and keep the window open.
2. The second person chooses **Join**, pastes the invite and sends the generated reply back privately.
3. Paste the reply and choose **Connect**. Each person can now enable their camera and choose a screen independently. Invitations contain connection details.

### Use a link or install the app

Unzip the app kit and run `node server.mjs` with Node.js 20 or newer. Open [localhost](http://127.0.0.1:4141) in two browser windows to try a link on one computer. For different devices, host the kit on an HTTPS address they can reach. The included README covers certificates, relay configuration and installation on iPhone, iPad and desktop.

Screen sharing depends on the browser and operating system. A device that cannot send a screen can still view the other person's share.

[All templates](../README.md) · [Credits](../CREDITS.md)
