# Wicklings

Two small goblins that live on your Windows desktop. They climb your windows, play ball, hoard treasures and build themselves a house.

![Skrutt and Pyssla by their mushroom house, with a football goal at the other end](docs/wicklings.png)

**[Download for Windows](https://github.com/Allmostbiff/wicklings/releases/latest/download/Wicklings.exe)**

**Skrutt** has one crooked horn, a glowing lantern tail and no manners. Skrutt shoves teapots off ledges, digs up treasures and hangs from your cursor.

**Pyssla** is small, shy and tidy. She carries the teapot back up, puts loose treasures in the tin and shares her mushrooms.

## The first day

The first time you start it, they come floating down with a suitcase and show you around: how to stroke them, throw a ball, open the tin and find the menu. Click a note to skip it. **Show me how it works** in the menu shows the notes again.

## What you can do

- **Stroke** a goblin with the mouse, or drag to pick one up.
- **Move, shake or close a window** they are standing on.
- **Right-click** a goblin, or use the tray icon, for mushrooms, balls, crockery, a firefly, colours, volume and settings.
- **Throw a ball** by grabbing it, swinging and letting go. It can fly from one screen to the next.
- **Put up the football goal**: you throw, Skrutt keeps goal, and Pyssla sits on top and lays a pebble for every goal and save. First to five.
- **Click the tin** to see the hoard, the house and how much each goblin trusts you. **Drag the tin** to move the house, also to another screen. **Move the house to next screen** under **Settings** does the same.

## The house

Spare treasures become building material. A floor and walls come first, then a mushroom roof to nap under, and later a lookout, a teacup bath and much more. Some parts wait for the right find: the doorknob is a brass button. The last part takes a few weeks.

After that, spare treasures go into new looks: roofs, walls, gardens and decorations. You choose what they build next under **Decorate the house**, and can swap between everything they have built. Once all of it is built, they earn gold stars.

## Games

Choose **Play a game** in the menu.

- **Hide and seek:** they hide behind your windows, the taskbar, the tin or the house, with a horn or an antler showing. Click them to find them. Moving a window gives away whoever is behind it.
- **Bowling:** throw the ball at six pieces of crockery, two throws a round for three rounds. Skrutt sends the ball back, and Pyssla sets everything up again.

## Wishes

Sometimes one of them thinks of something: a mushroom, a ball, a cuddle, a lift up to a window. It shows in a small bubble over their head. Give it to them and they trust you more. A click on the bubble hands over what can be handed over, and nothing bad happens if you are busy.

## Visitors

Now and then somebody comes by.

- **Old Moss** is an old snail with a shop on its back, and comes in the daytime. Click it to swap mushrooms from the basket for hats, glasses, wings and mystery bags. Things to wear go in the **Wardrobe** tab, where you choose who wears what.
- **A moth** comes to the light after dark. Hold the cursor still close to it and it may land on it.

## Days and seasons

- **Day and night** follow the clock on your PC. The house lights up after dark, and the goblins yawn, slow down and go to bed late in the evening. Set the mood to **Lively** to keep them up.
- **In spring** (20 March to 31 May) flowers grow on your windows and the goblins wear tulips. Now and then a painted egg hides somewhere: click it, there is a treasure inside. There are more of them at Easter.
- **Before Halloween** (17 to 31 October) leaves fall on your windows, the lanterns come out and the goblins dress up. If one of them wishes for something sweet and gets nothing, expect bats.
- **In December** they wear red hats, the roof gets snow and coloured lights, and snow settles on your windows.
- Move a window, and what lies on it falls off. Under **Settings**, **Season** you can turn the seasons off or keep your favourite all year.
- **Mushrooms** come up along the bottom of the screen. Pyssla gathers them in a basket, Skrutt eats them on the spot. Some only come up after dark.
- **The diary** tells what the goblins did each day. Open it from the menu or beside the hoard.

## When you work

- **Automatic mood** (the default) keeps them calm while you use the PC and livelier when you pause. After five minutes away they go home, and they run out to greet you when you come back. You can also pick calm or lively yourself.
- **Rest the cursor** on a goblin, or click it once, and it lets your clicks through and steps aside.
- **Break timer:** pick 15, 25, 45 or 60 minutes in the menu. They put on their helmets and work quietly beside you while a sign on the tin counts down. When the time is up they come and knock. Take five minutes, and they give you something they found.
- **Send them home** when you need the desk to yourself.
- **Screen sharing, recordings and screenshots** leave them out. Turn that off under **Settings** to take pictures of them.

## Privacy

Wicklings needs to know where your windows are, where the cursor is, whether a mouse button is down and how long ago you last used the mouse or keyboard. It checks whether a window has a title, to skip invisible helper windows, but never reads the title, the window's contents or the keyboard. It never moves or closes a window, and has no network code of its own. The diary only holds what the goblins did, counted per day. The hoard, diary and settings are saved in `%LOCALAPPDATA%\Wicklings`. **Start with Windows** is off until you turn it on, and adds one entry to your own startup list.

## Get it

Download `Wicklings.exe` from the [latest release](https://github.com/Allmostbiff/wicklings/releases/latest) and run it. There is nothing to install: choose **Quit** in the menu to stop. The program is not signed, so Windows may warn you the first time.

You need 64-bit Windows 11, or 64-bit Windows 10 with the [WebView2 runtime](https://developer.microsoft.com/microsoft-edge/webview2/).

There are also two matching [wallpapers](Wallpapers/), a sunset for the left screen and a night for the right, in 2560x1440 and 3840x2160. They are optional: the goblins walk on any background.

## Build it

You need [Rust](https://rustup.rs).

```powershell
powershell -ExecutionPolicy Bypass -File build.ps1
```

This makes `Wicklings.exe` in the project folder.

## How it works

- [desktop/src/main.rs](desktop/src/main.rs) is the native part: a transparent, click-through window that reports window edges and the cursor.
- [desktop/src/overlay.html](desktop/src/overlay.html) holds the goblins: behaviour, drawing and sound.
- [desktop/sounds/](desktop/sounds/) holds the sound effects, which are built into the program. The page sets how loud each one is.
- [web/index.html](web/index.html) is the first version, a toy with Skrutt alone on a pretend desktop. Open it in any browser; it loads its font from Google Fonts.

## Test it

The tests need [Node.js](https://nodejs.org) 22 or later and Edge or Chrome.

```powershell
node tests/all.mjs
cd desktop; cargo test --release
```

## Known limits

- With a maximised window in front, they only have the bottom of the screen, their house and the goal to climb on.
- A goblin you have only just reached with the cursor still catches the first click.
- On screens with different scaling, the goblins look larger on one than on the other.

## Licence

[MIT](LICENSE)
