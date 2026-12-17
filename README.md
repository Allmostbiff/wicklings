# Wicklings

Two small goblins that live on your Windows desktop. They climb your windows, play ball, hoard treasures and nap in a pile.

![Skrutt and Pyssla playing with a football on top of a window](docs/wicklings.png)

**Skrutt** has one crooked horn, a glowing lantern tail and no manners. Skrutt shoves teapots off ledges, digs up treasures and hangs from your cursor.

**Pyssla** is small, shy and tidy. She carries the teapot back up, puts loose treasures in the tin and shares her mushrooms.

## What you can do

- **Stroke** a goblin with the mouse, or drag to pick one up.
- **Move, shake or close a window** they are standing on.
- **Right-click** a goblin, or use the tray icon, for mushrooms, balls, crockery, a firefly, colours and sound.
- **Throw a ball** by grabbing it, swinging and letting go.
- **Click the tin** to see the hoard and how much each goblin trusts you.
- **Calm mode** keeps them quiet while you work.

## Privacy

Wicklings needs to know where your windows are, where the cursor is and whether a mouse button is down. It checks whether a window has a title, to skip invisible helper windows, but never reads the title, the window's contents or the keyboard. It never moves or closes a window, and has no network code of its own. The hoard and settings are saved in `%LOCALAPPDATA%\Wicklings`.

## Build it

You need Windows 11 (or Windows 10 with the WebView2 runtime) and [Rust](https://rustup.rs).

```powershell
powershell -ExecutionPolicy Bypass -File build.ps1
```

This makes `Wicklings.exe` in the project folder. There is nothing to install: run it to start, and choose **Quit** in the menu to stop.

## How it works

- [desktop/src/main.rs](desktop/src/main.rs) is the native part: a transparent, click-through window that reports window edges and the cursor.
- [desktop/src/overlay.html](desktop/src/overlay.html) holds the goblins: behaviour, drawing and sound.
- [web/index.html](web/index.html) is the first version, a toy with Skrutt alone on a pretend desktop. Open it in any browser; it loads its font from Google Fonts.

## Test it

The tests need [Node.js](https://nodejs.org) 22 or later and Edge or Chrome.

```powershell
node tests/behaviour.mjs
```

## Known limits

- The goblins stay on one screen at a time. **Move to next screen** in the menu takes them to another.
- With a maximised window in front, they can only walk along the taskbar.
- A goblin standing in front of a button catches the click.

## Licence

[MIT](LICENSE)
