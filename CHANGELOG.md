# Changelog

## 1.6.0 (28 November 2026)

- **THIS WEEK is a window.** Beside Ready's listing: an 8-bit window with four panes. Through the glass, a night sky with a few stars and tonight's moon (moved here from the date line, and larger), and a road sign that says THIS WEEK with a small crow perched on it. On the sill, a fiddle-leaf fig and an aloe in their pots. Tap the road sign to open this week's weekly note; with no note yet, the glass says so and the tap makes it.
- `tools/preview` draws the current Ready home screen to `docs/img/ready-current.png`.

## 1.5.1 (28 November 2026)

- The moon read the wrong way round: its lit part was drawn in ink. Now the lit part is light and the shadow is ink, inside an ink rim, so a waning gibbous moon shows a dark edge on the right.

## 1.5.0 (28 November 2026)

- **THIS WEEK.** Beside Ready's recent-pages listing: a small picture of the last page of this week's weekly note, in a thin frame. Tap it to open the note. With no note yet this week, the frame says so, and a tap makes the note (named by the Monday and week number, on the matrix page). The picture is made again only when the note changes.

## 1.4.3 (28 November 2026)

- Ready: the READY. above the clock is gone (it did nothing); the one at the bottom of the listing still opens the Game of Life.

## 1.4.2 (28 November 2026)

- The moon is a little larger and centred on the date line.
- **The refresh control (left of the fold arrow) now does something in the drawn looks:** it flashes the screen black then white, which clears e-ink ghosting, and reads everything again (battery, recent pages, weekly notes).

## 1.4.1 (28 November 2026)

- **Moon phase.** A small pixel moon after Ready's date, worked out on the Supernote (lit on the right while waxing, on the left while waning).
- **The battery hearts and the charging bolt keep up.** The battery is read again each time the home screen comes into view and every 10 seconds while it is in view, and the plugin asks the Supernote to repaint after a change (a plugin view that comes back into view could show its last picture).

## 1.4.0 (28 November 2026)

- **Start screen.** When SuperHubOne first loads, Ready shows a C64-style start screen with your title, how many notes you have (counted in the background, at most once a day) and the free storage. Tap to skip; Settings → Title → Start screen turns it off.
- **LOAD"$",8 lists a folder.** Tap it on the home screen: Note as a C64 disk directory, newest first, with sizes in 254-byte blocks and the free blocks. Tap a folder to go in, a file to open it; UP, PREV and NEXT.
- **Day, week and year bars** under Ready's clock.
- **Pixel icons.** Settings → a button → Draw a pixel icon: draw a 20 × 20 icon with the pen or a finger. It is kept in the settings file and drawn in every look.
- **A small Life on the home screen**, in the space under READY.: one generation each time the home screen opens, still in between; it starts again when it dies out or stops changing. Tap it for the full-screen Life.

## 1.3.0 (28 November 2026)

- **A hollow week dot makes that week's note**, in the weekly-notes folder, on the To Do List 2 Matrix page (MyStyle/To Do List 2 Matrix A5X2.png; `home.weeklyTemplate` in the settings file chooses another), named by the week's Monday and ISO week number: `20261123_Week48`.
- `tools/rename-weekly-notes.ps1` renames existing weekly notes the same way (dry run by default, `-Apply` to rename, `-Undo` to put the names back).
- **Ready: ISO week numbers** in grey beside the calendar's week dots.
- **Ready: a lightning bolt** after the battery hearts while charging.

## 1.2.0 (28 November 2026)

- **One game: Conway's Game of Life, full screen.** Tap READY. at the bottom of Ready's home screen. Choose the board size (30 to 120 cells across, always filling the screen, at most 20,000 cells), paint cells with the pen or a finger, then RUN; STEP, CLEAR, RANDOM and four speeds. The board stays as you left it while the plugin is loaded.
- Snake, Pong, Dino, the Dino strip and the games menu are gone. A home button that opened a game now opens Life.
- **Battery as five pixel hearts** in place of "% BATTERY FREE.": four quarters a heart, one quarter for every 5%.
- Ready's recent-pages listing can now run to the bottom of the screen.

## 1.1.2 (28 November 2026)

- **Life.** Conway's Game of Life joins the games menu (and the Game choice for a home button): a 40 x 40 board that starts from a random board, the Gosper glider gun, the acorn or the R-pentomino. Tap the small screen to run or pause; the side strips make it faster or slower; the pattern button chooses the start and begins again.

## 1.1.1 (28 November 2026)

- **Your own title.** Ready's top line is now **** AVIRUP ROY **** (Settings → Title to change it), on the home screen and the games screen.
- Snake: the left and right halves of the small screen are now two separate touch areas, so left and right turns no longer depend on where the touch is read. The snake starts coiled, so the first turn can go any way.
- Dino: the jump starts at once, goes higher and lasts longer; ticks are a little slower; a near miss counts as a miss. The home strip reacts on touch-down.
- The games ask the plugin host to repaint after each step, and keep a short log of touches and tick timing in MyStyle/Plugins/SuperHubOne/games_log.txt.

## 1.1.0 (28 November 2026), and-roy-d's fork

- **Weekly-note dots.** A small dot beside each week of the calendar opens that week's weekly note (filled dot) or the weekly-notes folder (hollow dot). Settings → Weekly notes chooses the folder or turns the dots off.
- **Ready: one row of buttons to start, and Add a row.** Up to three rows of five; Remove last row keeps that row's buttons for later. Ready's button frames are now drawn by the plugin, not in its artwork.
- **Ready: mini-games.** A Dino run along the bottom of the home screen, and a games menu (GAMES>) with Snake, Pong and Dino on a small screen with touch strips down each side. High scores are kept. A home button can open a game (Opens → Game), with new pixel icons for Snake, Pong and Dino.

## 1.0.1 (28 November 2026)

- **Two Supernotes that sync no longer clash.** Each Supernote now keeps its own settings file (`config.<Manta|Nomad>-xxxx.json` in `MyStyle/Plugins/SuperHubOne`), so a Manta and a Nomad syncing through Supernote Cloud or a Private Cloud can each have their own look and buttons, with no more `CONFLICT` copies. On first open, each Supernote starts from the shared 1.0.0 settings, so nothing is lost. Settings shows which Supernote you are on; use **Saved copies of your settings** to copy a set-up from one Supernote to the other. The old `config.json` and any `CONFLICT` files can be deleted.
- **Ready speaks real C64.** The Ready look now uses Pet Me 64 by Kreative Software, a pixel-for-pixel copy of the Commodore 64's own character set (included unmodified, with its licence).
- **Ready's new layout.** The battery appears once, as the listing's last line ("92% BATTERY FREE."), which now stays even when recent pages are switched off. On the Nomad, the clock is a little smaller and this month's calendar sits beside it, as on the Manta. The calendar's first line is level with READY.
- **Newest file in a folder.** A new button type: it opens whichever note, PDF, EPUB or other document in a folder arrived or changed most recently, whatever it is called. Handy when another app drops a new file in a folder every day.
- Fixed: in Ready, tapping a name in the recent-pages listing (and a date on the calendar) now opens it.
- Ready no longer has a grey frame around the screen.
- The look gallery's previews are sized to fit two to a row on both the Manta and the Nomad.

## 1.0.0 (28 November 2026)

- First release: SuperHub, SuperHub-v2 and SuperHub-v3 in one plugin, with seven looks (Pencil sketch, Minimal, Gamer, Orbit, Interface, Lattice and Ready), each new look with its own 48 icons.
- Lays itself out for the Manta or the Nomad, read from the screen size; this month's calendar beside the clock on the Manta.
- Set-up in three steps: confirm the Supernote, choose a look from a gallery of large previews, then that look's own settings.
- Starts from an existing SuperHub, SuperHub-v2 or SuperHub-v3's settings on first open.
