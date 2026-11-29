# SuperHubOne (and-roy-d's fork)

A fork of [SuperHubOne](https://github.com/weedwhitesandwine/SuperHubOne) by weedwhitesandwine. 
<img src="docs/img/ready-current.png" width="420" alt="The Ready look's home screen in this fork">

*Ready's home screen as it is now (sample notes), drawn from the plugin's own layout. Make it again after a change with* `PREVIEW=1 npx jest tools/preview && python3 tools/preview/paint.py`.

It adds:

- **Weekly notes on the calendar.** A small dot beside each week: filled when that week has a weekly note (a note in the weekly-notes folder whose name starts with a date, `YYYYMMDD_…`). Tap a filled dot to open the note. Tap a hollow dot to make that week's note on the To Do List 2 Matrix page, named by the week's Monday and ISO week number (`20261123_Week48`). `tools/rename-weekly-notes.ps1` renames older weekly notes the same way. Choose the folder, or turn the dots off, under **Weekly notes** in settings. The default folder is `Note/Work/Weekly notes`.
- **Ready: rows of buttons as you need them.** Ready starts with one row of five buttons. In settings, **Add a row** gives you another row (up to three); **Remove last row** hides one again and keeps its buttons. The recent-pages listing moves to fit and lists as many pages as there is room for.
- **Ready: your own title.** The top line shows `**** AVIRUP ROY ****`; change it under **Title** in settings.
- **Ready: battery as five pixel hearts.** Each heart has four upright quarters, so the twenty quarters read the battery in 5% steps. A lightning bolt follows them while the Supernote charges. Ready's calendar also shows ISO week numbers beside the week dots.
- **Ready: THIS WEEK window.** Beside the recent pages, an 8-bit window: tonight's moon and stars, fig and aloe on the sill, and a road sign with a crow on it. Tap the sign to open this week's weekly note (or make it).
- **Ready: start screen, disk listing, progress bars, small Life.** A C64-style start screen when the plugin loads (note count, free storage); tap `LOAD"$",8` for a disk listing of your notes (tap to open); day, week and year bars under the clock; and a small Life under READY. that moves one generation each time you open the home screen.
- **Pixel icons.** Draw your own 20 × 20 button icons with the pen or a finger (Settings → a button → Draw a pixel icon).
- **Ready: Conway's Game of Life, full screen.** Tap **READY.** at the bottom of the home screen. The board fills the screen below a bar of controls. Paint live cells with the pen or a finger (a stroke that starts on a live cell erases), then **RUN**. **STEP**, **CLEAR** and **RANDOM** do what they say; **SIZE** sets how many cells fit across the screen (30 to 120, always filling the width); **SPEED** goes from one generation a second to about seven. The board wraps round at the edges. A home button can open it too: **Opens → Game of Life**.

A board has at most 20,000 cells. Memory is not the limit (one byte a cell); drawing is: each run of live cells in a row is one view that the tablet lays out at every generation. The Supernote's own side bars (on the bezel) belong to the system, and a plugin cannot read them.

---

**SuperHubOne** is a home screen for Supernote with seven looks to choose from. Each look has a clock, buttons you name and point at anything, and your recent pages at a glance. It sets itself up for the Manta or the Nomad.

SuperHubOne brings together [SuperHub](https://github.com/weedwhitesandwine/SuperHub), [SuperHub-v2](https://github.com/weedwhitesandwine/SuperHub-v2) and [SuperHub-v3](https://github.com/weedwhitesandwine/SuperHub-v3), and adds four new looks. It is based on [SuperDashboard](https://github.com/AgP42/SuperDashboard) by **AgP42**, used under the MIT licence. Thank you to AgP42 for the original plugin.

![SuperHubOne](docs/img/0-hero.png)

![The seven looks](docs/img/1-looks.png)

## The looks

| Look | What it is like |
|---|---|
| **Pencil sketch** | Hand-drawn pencil icons and a sketched frame around the clock. |
| **Minimal** | Clean line icons on soft tiles, with this month's calendar beside the clock. |
| **Gamer** | A retro handheld console. Its nine buttons are yours to point at anything. |
| **Orbit** | Hairline rings like an instrument dial. The battery is the arc around the clock. |
| **Interface** | Cut-corner panels on a faint dot grid, like a cockpit display. |
| **Lattice** | An outlined honeycomb: black lines on white, no filled blocks. |
| **Ready** | An 8-bit home computer at the READY prompt, with pixel icons. Your recent pages are a disk listing. |

Every look except Gamer has its own set of 48 icons, drawn in its own style. When you change look, your buttons keep their pictures in the new style.

| | |
|---|---|
| ![Orbit](docs/img/2-orbit.png) | ![Interface](docs/img/3-interface.png) |
| ![Lattice](docs/img/4-lattice.png) | ![Ready](docs/img/5-ready.png) |

## Manta and Nomad

SuperHubOne reads your Supernote's screen size and lays itself out to suit it:

- **On the Manta**, the clock sits beside this month's calendar (in Minimal, Orbit, Interface, Lattice and Ready), with five recent pages.
- **On the Nomad**, the screen is smaller, so the clock is bigger and there is no calendar (except in Minimal, which keeps a smaller one), with three recent pages.

You can change the layout in settings if you ever want the other one.

## What the buttons can open

Give each button a name and point it at:

- a folder, or a note or document
- any app installed on your Supernote
- a SuperHubOne page: Favourites, Starred pages, Keywords, Search, Note Clips, To-do or the Bookshelf
- a **new note** (choose its name, folder, page style, handwriting recognition and orientation) or a **new typed document**
- **today's notebook** in a folder of dated notebooks (`YYYY/YYYY-MM-DD.note`), for a planner or journal
- the **newest file in a folder**: whichever note, PDF, EPUB or other document arrived or changed most recently, whatever it is called. Handy when another app drops a new file in a folder every day.
- closing SuperHubOne (the same as the ⌄ button)

Any button can open anything, and you can point several buttons at the same thing.

### Tapping a date on the calendar

The dates on the calendar open that day's notebook, **but only when one of your buttons is set to "Today's notebook"**. SuperHubOne then knows where your dated notebooks are, and a tap on a date opens the matching `YYYY/YYYY-MM-DD.note` in that folder. Without such a button, the calendar is there to read and tapping a date does nothing.

## Install

You need Supernote firmware with plugin support: Chauvet **3.29.43 or later** on Manta and Nomad.

1. Download `SuperHubOne.snplg` from [Releases](https://github.com/weedwhitesandwine/SuperHubOne/releases/latest).
2. Copy it into the **MyStyle** folder on your Supernote (USB cable, Browse & Access, or your cloud sync).
3. On the Supernote: **Settings → Apps → Plugins → Add Plugin**, and choose `SuperHubOne.snplg`.

## First open

1. Open any note. In the toolbar, tap the plugin button (the puzzle piece) and choose **SuperHubOne**. Allow file access when asked: SuperHubOne needs it to show your files and save its settings. It never uses the internet.
2. **Step 1** confirms your Supernote (Manta or Nomad). It has already read the screen, so you can go straight on.
3. **Step 2** is the look gallery: a large preview of every look as it will appear on your Supernote. Tap one.
4. **Step 3** is that look's own settings: its buttons, clock and recent pages. Settings shared by every look (Favourites, the Bookshelf, Starred pages and keywords, Note Clips, text size, the floating button, saved copies) are under **For every look**.
5. Tap **Done**. From then on, a small **house** floats over every screen. Tap it to open SuperHubOne from anywhere; drag it to move it.

If you already use SuperHub, SuperHub-v2 or SuperHub-v3, SuperHubOne starts from those settings the first time: your buttons, favourites and clips come across, and you still choose a look.

To change look later, open settings with the gear and tap **Change look**.

**Your own pictures**: copy square PNG or JPG files into `MyStyle/SuperHubOne/Icons`, then reopen settings. They appear after the built-in icons.

## Your settings

Settings are saved as you change them, in `MyStyle/Plugins/SuperHubOne/config.<your Supernote>.json`, with an automatic backup beside it. Updating or reinstalling SuperHubOne keeps them. Under **Saved copies of your settings** you can keep named copies and bring them back.

## Two Supernotes that sync

If you have two Supernotes (a Manta and a Nomad, say) that sync through Supernote Cloud or a Private Cloud, the MyStyle folder is shared between them. SuperHubOne keeps **each Supernote's settings in its own file**, named after the tablet (for example `config.Nomad-6493.json`), so the two never overwrite each other: each can have its own look and its own buttons. Settings shows which Supernote you are on, next to the layout.

To give your second Supernote the same set-up as the first: on the first, open **Saved copies of your settings** and save a copy; on the second, open the same page and tap **Use this** on that copy. Saved copies are shared between your Supernotes on purpose.

Version 1.0.0 kept one shared settings file, which two syncing Supernotes could both write, leaving files with `CONFLICT` in their names in `MyStyle/Plugins/SuperHubOne`. From 1.0.1 each Supernote starts from that shared file once and then uses its own; the old file and any CONFLICT copies can be deleted.

## Permissions

- **File read and write**: to list and open your notes and folders, show previews, make new notes, and save settings in MyStyle.
- **No internet**: SuperHubOne works entirely on your Supernote and sends nothing anywhere.

## Build from source

```bash
npm ci
./buildPlugin.sh                    # -> build/outputs/SuperHubOne.snplg
bash asset-src/build-assets.sh      # redraw the looks' artwork, icons and previews (needs Chromium)
bash asset-src/build-samples.sh     # redraw the sample pictures in docs/img
```

Needs Node 22, JDK 21 and the Android SDK (platform 35, build-tools 35.0.0, NDK 27.1, CMake 3.22). React Native is fixed at 0.79.2 to match the Supernote's plugin host. The drawn looks' layout lives in one file, `asset-src/spec.js`: the artwork is drawn from it and the plugin places the clock, calendar, buttons and recent pages from it.

## Licence

MIT. See [LICENSE](LICENSE). SuperHubOne keeps AgP42's SuperDashboard copyright notice alongside its own.

- Minimal's icons are from [Lucide](https://lucide.dev) (ISC licence, in `assets/looks/minimal/LUCIDE-LICENSE`).
- The fonts in the Orbit, Interface and Lattice looks (Chakra Petch, IBM Plex Mono, Oxanium, Rajdhani) are under the SIL Open Font License 1.1; their licences are in `assets/fonts/`.
- The Ready look uses **Pet Me 64** by **Kreative Software** ([kreativekorp.com](https://www.kreativekorp.com/software/fonts/c64/)), the Commodore 64's own character set. It is included whole and unmodified under the Kreative Software Relay Fonts Free Use License 1.2f, reproduced verbatim in `assets/fonts/petme/FreeLicense.txt` and inside the plugin.
