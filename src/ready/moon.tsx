/**
 * The moon's phase, worked out on the Supernote (no internet), drawn as a small pixel moon.
 * Mean synodic month from a known new moon: good to within about a day, plenty for a picture.
 */
import React, {useMemo} from 'react';
import {View} from 'react-native';

import {at, Geo} from '../looks/drawn';

const SYNODIC = 29.530588853; // days
const NEW_MOON = Date.UTC(2000, 0, 6, 18, 14); // a new moon, 6 January 2000 18:14 UTC

/** The moon's age in days since the last new moon (0 to 29.53). */
export function moonAge(d: Date): number {
  const days = (d.getTime() - NEW_MOON) / 86400000;
  return ((days % SYNODIC) + SYNODIC) % SYNODIC;
}

/** The lit fraction of the disc (0 new, 1 full). */
export function moonLit(d: Date): number {
  return (1 - Math.cos((2 * Math.PI * moonAge(d)) / SYNODIC)) / 2;
}

/** The moon as an n x n pixel map ('#' lit, '-' in shadow, '+' the rim, '.' sky), lit on the right
 *  while it waxes and on the left while it wanes, as seen from the northern hemisphere. */
export function moonPixels(d: Date, n = 13): string[] {
  const th = (2 * Math.PI * moonAge(d)) / SYNODIC;
  const r = n / 2, rows: string[] = [];
  for (let j = 0; j < n; j++) {
    let row = '';
    const y = j + 0.5 - r;
    const w = Math.sqrt(Math.max(0, r * r - y * y)); // half-width of the disc on this row
    for (let i = 0; i < n; i++) {
      const x = i + 0.5 - r;
      if (Math.abs(x) > w) {
        row += '.';
        continue;
      }
      const lit = th < Math.PI ? x > w * Math.cos(th) : x < -w * Math.cos(th);
      const edge = Math.abs(x) > w - 1 || Math.abs(y) > r - 1;
      row += edge ? '+' : lit ? '#' : '-';
    }
    rows.push(row);
  }
  return rows;
}

/** A pixel moon whose top-left corner is (x, y) on the page. On paper the lit part is light and the
 *  shadow is ink, inside an ink rim (drawing the lit part in ink made it read the wrong way round). */
export function Moon({g, x, y, now, cell = 1.7, color, light = '#ffffff'}: {g: Geo; x: number; y: number; now: Date; cell?: number; color: string; light?: string}) {
  const day = now.toDateString();
  const rows = useMemo(() => moonPixels(now), [day]); // eslint-disable-line react-hooks/exhaustive-deps
  const out: React.ReactNode[] = [];
  rows.forEach((r, j) =>
    [...r].forEach((c, i) => {
      if (c !== '.') out.push(<View key={`${j}-${i}`} style={[at(g, x + i * cell, y + j * cell, cell + 0.2, cell + 0.2), {backgroundColor: c === '#' ? light : color}]} />);
    }),
  );
  return <>{out}</>;
}
