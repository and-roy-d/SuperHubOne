/**
 * THIS WEEK: an 8-bit window beside Ready's listing. Through the glass: tonight's moon (its real
 * phase), a few stars, and out in the street a road sign that says THIS WEEK, with a small crow
 * perched on it. On the sill stand a fiddle-leaf fig and an aloe in their pots.
 * Tap the road sign to open this week's weekly note (the four-panel matrix note). With no note yet
 * this week, the glass says so, and a tap on the sign makes the note (as the calendar's hollow dot).
 */
import React from 'react';
import {Pressable, View} from 'react-native';

import {at, Geo, T} from '../looks/drawn';
import {weekKey, Weekly} from '../weekly';
import {Moon} from './moon';

// pixel maps: '#' ink, 'o' paper (light), '.' nothing
const FIG = [
  '.......####.......',
  '......######......',
  '......###.##......',
  '......##.###......',
  '.......####.......',
  '..####...#........',
  '.######..#..####..',
  '.###.##..#.######.',
  '.##.###..#.##.###.',
  '..####...#.###.##.',
  '...##....#..####..',
  '.........#...##...',
  '..####...#........',
  '.######..#..####..',
  '.##.###..#.######.',
  '.###.##..#.###.##.',
  '..####...#..####..',
  '...##....#...##...',
  '.........#........',
  '.........#........',
  '.....########.....',
  '.....#oooooo#.....',
  '.....########.....',
  '......#oooo#......',
  '......######......',
];
const ALOE = [
  '......#......',
  '..#...#...#..',
  '..#...#...#..',
  '..##..#..##..',
  '#..#..#..#..#',
  '##.##.#.##.##',
  '.##.#####.##.',
  '..#########..',
  '...#######...',
  '.###########.',
  '.#ooooooooo#.',
  '..#########..',
  '..#ooooooo#..',
  '...#######...',
  '...#ooooo#...',
  '...#######...',
];
// a small crow, facing left, perched (its feet are the last row)
const CROW = [
  '..###......',
  '##o###.....',
  '..#####....',
  '..#######..',
  '...########',
  '....#####..',
  '.....#.#...',
];
// stars, as (x, y) fractions of the glass; kept clear of the moon in the upper-right pane
const STARS: [number, number][] = [
  [0.1, 0.06], [0.4, 0.08], [0.06, 0.4], [0.62, 0.44], [0.9, 0.42], [0.08, 0.62], [0.4, 0.7],
];

function Pixels({g, x, y, cell, rows, ink, paper}: {g: Geo; x: number; y: number; cell: number; rows: string[]; ink: string; paper: string}) {
  const out: React.ReactNode[] = [];
  rows.forEach((row, j) => {
    let i = 0;
    while (i < row.length) {
      const c = row[i];
      if (c === '.') {
        i++;
        continue;
      }
      let k = i;
      while (k < row.length && row[k] === c) k++;
      out.push(<View key={`${j}-${i}`} style={[at(g, x + i * cell, y + j * cell, (k - i) * cell + 0.2, cell + 0.2), {backgroundColor: c === '#' ? ink : paper}]} />);
      i = k;
    }
  });
  return <>{out}</>;
}

/** The whole scene fits the box (x, y, w, h) on the page: the window above, the sill along the bottom. */
export function ThisWeek({g, x, y, w, h, weekly, now, ink, mid, font, paper = '#ffffff'}: {
  g: Geo; x: number; y: number; w: number; h: number; weekly: Weekly; now: Date; ink: string; mid: string; font: string; paper?: string;
}) {
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7));
  const path = weekly.notes[weekKey(monday)];

  const cell = 2.6; // one pixel of the plants, in page units
  const sillH = 13, frame = 6, bar = 4; // sill height, frame and glazing-bar widths
  const ww = w - 16; // the window is a little narrower than the sill
  const wh = Math.min(h - sillH - 2, Math.round(((ww - 2 * frame) * 4) / 3) + 2 * frame);
  const wx = x + 8, wy = y + h - sillH - wh; // the window's top-left corner
  const gx = wx + frame, gy = wy + frame, gw = ww - 2 * frame, gh = wh - 2 * frame; // the glass
  const pw = (gw - bar) / 2, ph = (gh - bar) / 2; // one pane
  const sy = y + h - sillH; // the sill's top
  const base = sy + 5; // where things stand: on the sill's top, in front of the frame
  const moonCell = 3, moonD = 13 * moonCell;
  // the road sign, out in the street, seen through the lower-right pane
  const rsW = 46, rsH = 30, post = 3;
  const rsX = gx + pw + bar + (pw - rsW) / 2 + 4, rsY = gy + ph + bar + 22; // the board's top-left
  const crowCell = 2;

  return (
    <>
      {/* the glass, with stars and tonight's moon in the upper-right pane */}
      <View style={[at(g, gx, gy, gw, gh), {backgroundColor: paper}]} />
      {STARS.map(([fx, fy], i) => (
        <View key={i} style={[at(g, gx + fx * gw, gy + fy * gh, 2.4, 2.4), {backgroundColor: mid}]} />
      ))}
      <Moon g={g} x={gx + pw + bar + (pw - moonD) / 2} y={gy + (ph - moonD) / 2} cell={moonCell} now={now} color={ink} light={paper} />
      {/* the road sign: a post and a dark board with a light rim and light letters; a crow on top */}
      <View style={[at(g, rsX + rsW / 2 - post / 2, rsY + rsH, post, gy + gh - (rsY + rsH)), {backgroundColor: ink}]} />
      <View style={[at(g, rsX, rsY, rsW, rsH), {backgroundColor: ink}]} />
      <View style={[at(g, rsX + 2.5, rsY + 2.5, rsW - 5, rsH - 5), {borderWidth: 1.2 * g.s, borderColor: paper}]} />
      <T g={g} x={rsX + rsW / 2} y={rsY + 13} w={rsW} font={font} size={8} color={paper} align="center" text="THIS" />
      <T g={g} x={rsX + rsW / 2} y={rsY + 24} w={rsW} font={font} size={8} color={paper} align="center" text="WEEK" />
      <Pixels g={g} x={rsX + rsW - 8 - CROW[0].length * crowCell} y={rsY - CROW.length * crowCell} cell={crowCell} rows={CROW} ink={ink} paper={paper} />
      {!path &&
        ['NO NOTE', 'TAP TO', 'MAKE'].map((t, i) => <T g={g} key={t} x={gx + pw / 2} y={gy + ph / 2 - 6 + i * 11} w={pw} font={font} size={7} color={mid} align="center" text={t} />)}
      {/* the frame and the glazing bars (a cross: four panes) */}
      <View style={[at(g, wx, wy, ww, wh), {borderWidth: frame * g.s, borderColor: ink}]} />
      <View style={[at(g, gx + pw, gy, bar, gh), {backgroundColor: ink}]} />
      <View style={[at(g, gx, gy + ph, gw, bar), {backgroundColor: ink}]} />
      {/* the sill: a ledge a little wider than the window; its top is a light strip, its front ink */}
      <View style={[at(g, x, sy, w, sillH), {backgroundColor: ink}]} />
      <View style={[at(g, x + 2, sy + 2, w - 4, 4), {backgroundColor: paper}]} />
      {/* a fiddle-leaf fig and an aloe, side by side on the left of the sill */}
      <Pixels g={g} x={x + 4} y={base - FIG.length * cell} cell={cell} rows={FIG} ink={ink} paper={paper} />
      <Pixels g={g} x={x + 4 + FIG[0].length * cell} y={base - ALOE.length * cell} cell={cell} rows={ALOE} ink={ink} paper={paper} />
      {/* tap the road sign (with room around it) */}
      <Pressable onPress={() => weekly.onWeek(monday)} hitSlop={{top: 8, bottom: 8, left: 8, right: 8}} style={at(g, rsX - 6, rsY - 18, rsW + 12, gy + gh - rsY + 18)} />
    </>
  );
}
