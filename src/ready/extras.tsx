/**
 * Ready's extras, in its 8-bit style:
 * - BootScreen: a C64-style start screen when the plugin first opens (tap to skip).
 * - ListScreen: LOAD"$",8 as a disk directory of a folder; tap a line to open it.
 * - ProgressBars: how far through the day, the week and the year.
 * - MiniLife: a small Game of Life under READY. that moves one generation each time the
 *   home screen opens, and stays still in between.
 */
import React, {useEffect, useMemo, useState} from 'react';
import {NativeModules, Pressable, View} from 'react-native';

import {at, Geo, T} from '../looks/drawn';
import SPEC_JSON from '../looks/spec.json';
import {openFile} from '../open';
import {cacheDir} from '../paths';
import {lifeRandom, lifeResize, lifeRow, lifeStep, LifeState} from '../games/logic';

const {DashboardNative} = NativeModules;
const R: any = (SPEC_JSON as any).ready;
const INK: string = R.ink, MID: string = R.mid, SCREEN: string = R.screen, FONT: string = R.font;
const ROOT = '/storage/emulated/0';
const pad = (n: number, k: number) => String(n).padStart(k, ' ');
const thousands = (n: number) => n.toLocaleString('en-US');

/** A page of 600 x 800 units scaled to fit the view, like the drawn looks. */
function usePage() {
  const [box, setBox] = useState({w: 0, h: 0});
  const s = box.w ? Math.min(box.w / 600, box.h / 800) : 0;
  const g = useMemo(() => ({ox: (box.w - 600 * s) / 2, oy: (box.h - 800 * s) / 2, s}), [box.w, box.h, s]);
  const onLayout = (e: any) => {
    const {width: w, height: h} = e.nativeEvent.layout;
    if (w !== box.w || h !== box.h) setBox({w, h});
  };
  return {g, s, onLayout};
}

// ---------------------------------------------------------------- counting notes (for the start screen)
type Counts = {notes: number; at: number};
let countsMem: Counts | null = null;

async function countNotes(): Promise<number> {
  let n = 0;
  let level = [ROOT + '/Note'];
  for (let depth = 0; depth < 8 && level.length; depth++) {
    const next: string[] = [];
    for (let i = 0; i < level.length; i += 16) {
      const lists = await Promise.all(level.slice(i, i + 16).map(d => DashboardNative.listDir(d).catch(() => [])));
      for (const list of lists)
        for (const e of list ?? []) {
          if (e.name.startsWith('.')) continue;
          if (e.isDir) next.push(e.path);
          else if (/\.note$/i.test(e.name)) n++;
        }
    }
    level = next;
  }
  return n;
}

/** The number of notes: the saved count at once, counted again in the background at most daily. */
async function noteCount(onFresh: (n: number) => void): Promise<number | null> {
  const file = (await cacheDir()) + 'counts.json';
  if (!countsMem) {
    try {
      countsMem = JSON.parse((await DashboardNative.readTextFile(file)) || 'null');
    } catch {
      countsMem = null;
    }
  }
  if (!countsMem || Date.now() - countsMem.at > 86400000)
    countNotes()
      .then(notes => {
        countsMem = {notes, at: Date.now()};
        DashboardNative.writeFile(file, JSON.stringify(countsMem)).catch(() => {});
        onFresh(notes);
      })
      .catch(() => {});
  return countsMem?.notes ?? null;
}

async function freeBytes(): Promise<number | null> {
  try {
    const s = await DashboardNative.getStorage();
    return typeof s?.internalFree === 'number' ? s.internalFree : null;
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------- the start screen
export function BootScreen({title, onDone}: {title: string; onDone: () => void}) {
  const {g, s, onLayout} = usePage();
  const [notes, setNotes] = useState<number | null>(null);
  const [free, setFree] = useState<number | null>(null);
  useEffect(() => {
    noteCount(setNotes).then(setNotes);
    freeBytes().then(setFree);
    const t = setTimeout(onDone, 1600);
    return () => clearTimeout(t);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const line2 = [notes !== null ? `${thousands(notes)} NOTES` : null, free !== null ? `${(free / 1e9).toFixed(1)} GB FREE` : null].filter(Boolean).join('  ') || '64K RAM SYSTEM';
  return (
    <Pressable onPress={onDone} style={{flex: 1, backgroundColor: SCREEN}} onLayout={onLayout}>
      {s > 0 && (
        <>
          <T g={g} x={300} y={150} font={FONT} size={14} color={INK} align="center" text={title} />
          <T g={g} x={300} y={186} font={FONT} size={14} color={INK} align="center" text={line2} />
          <T g={g} x={44} y={250} font={FONT} size={14} color={INK} text="READY." />
          <T g={g} x={44} y={278} font={FONT} size={14} color={INK} text={'LOAD"HOME",8,1'} />
          <T g={g} x={44} y={334} font={FONT} size={14} color={INK} text="SEARCHING FOR HOME" />
          <T g={g} x={44} y={362} font={FONT} size={14} color={INK} text="LOADING" />
          <View style={[at(g, 44, 374, 14, 16), {backgroundColor: INK}]} />
        </>
      )}
    </Pressable>
  );
}

// ---------------------------------------------------------------- LOAD"$",8: a folder as a disk listing
const TYPE = (e: any) => (e.isDir ? 'DIR' : (/\.([a-z0-9]+)$/i.exec(e.name)?.[1] ?? 'PRG').toUpperCase().slice(0, 4));
const BLOCKS = (bytes: number) => Math.ceil((bytes || 0) / 254); // a C64 disk block holds 254 bytes of a file

export function ListScreen({start, onClose}: {start: string; onClose: () => void}) {
  const {g, s, onLayout} = usePage();
  const [dir, setDir] = useState(start);
  const [list, setList] = useState<any[] | null>(null);
  const [page, setPage] = useState(0);
  const [free, setFree] = useState<number | null>(null);
  useEffect(() => void freeBytes().then(setFree), []);
  useEffect(() => {
    setList(null);
    setPage(0);
    DashboardNative.listDir(dir)
      .then((x: any[]) =>
        setList(
          (x ?? [])
            .filter(e => !e.name.startsWith('.') && !/\.(tmp|mark)$/i.test(e.name))
            .sort((a, b) => (a.isDir === b.isDir ? (b.mtime ?? 0) - (a.mtime ?? 0) : a.isDir ? -1 : 1)),
        ),
      )
      .catch(() => setList([]));
  }, [dir]);
  const PER = 20, top = 196, step = 26;
  const shown = (list ?? []).slice(page * PER, page * PER + PER);
  const pages = Math.max(1, Math.ceil((list?.length ?? 0) / PER));
  const name = dir === ROOT ? 'SUPERNOTE' : dir.slice(dir.lastIndexOf('/') + 1).toUpperCase();
  const btn = (x: number, text: string, onPress: () => void, w = text.length * 12 + 18) => (
    <React.Fragment key={text}>
      <View style={[at(g, x, 724, w, 30), {borderWidth: 2 * s, borderColor: INK}]} />
      <T g={g} x={x + w / 2} y={745} w={w} font={FONT} size={12} color={INK} align="center" text={text} onPress={onPress} />
    </React.Fragment>
  );
  return (
    <View style={{flex: 1, backgroundColor: SCREEN}} onLayout={onLayout}>
      {s > 0 && (
        <>
          <T g={g} x={30} y={72} w={90} font={FONT} size={12} color={INK} text="<HOME" onPress={onClose} />
          <T g={g} x={44} y={120} font={FONT} size={12} color={INK} text={'LOAD"$",8'} />
          <T g={g} x={44} y={146} font={FONT} size={12} color={INK} text="SEARCHING FOR $" />
          <View style={[at(g, 68, 156, (name.slice(0, 16).length + 9) * 12 + 6, 15), {backgroundColor: INK}]} />
          <T g={g} x={44} y={169} font={FONT} size={12} color={INK} text="0" />
          <T g={g} x={70} y={169} font={FONT} size={12} color={SCREEN} text={`"${name.slice(0, 16)}" 64 2A`} />
          {list === null && <T g={g} x={44} y={top} font={FONT} size={12} color={INK} text="LOADING" />}
          {shown.map((e, i) => (
            <T
              g={g}
              key={e.path}
              x={44}
              y={top + 4 + i * step}
              font={FONT}
              size={12}
              color={INK}
              text={`${pad(e.isDir ? 0 : BLOCKS(e.size), 6)}  ${`"${e.name.replace(/\.[a-z0-9]+$/i, '').toUpperCase().slice(0, 22)}"`.padEnd(26, ' ')}${TYPE(e)}`}
              onPress={() => (e.isDir ? setDir(e.path) : void openFile(e.path, /\.note$/i.test(e.name) ? 0 : 1))}
            />
          ))}
          {list !== null && (
            <T g={g} x={44} y={top + 4 + shown.length * step + 6} font={FONT} size={12} color={INK} text={`${free !== null ? thousands(BLOCKS(free)) : '0'} BLOCKS FREE.`} />
          )}
          {dir !== ROOT && btn(44, 'UP', () => setDir(dir.slice(0, dir.lastIndexOf('/')) || ROOT))}
          {page > 0 && btn(120, 'PREV', () => setPage(p => p - 1))}
          {page < pages - 1 && btn(220, 'NEXT', () => setPage(p => p + 1))}
          <T g={g} x={556} y={745} w={140} font={FONT} size={10} color={MID} align="right" text={`PAGE ${page + 1}/${pages}`} />
        </>
      )}
    </View>
  );
}

// ---------------------------------------------------------------- day / week / year progress
function fractions(now: Date) {
  const mid = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const day = (now.getTime() - mid.getTime()) / 86400000;
  const week = (((now.getDay() + 6) % 7) + day) / 7;
  const y0 = new Date(now.getFullYear(), 0, 1).getTime(), y1 = new Date(now.getFullYear() + 1, 0, 1).getTime();
  return {DAY: day, WEEK: week, YEAR: (now.getTime() - y0) / (y1 - y0)};
}

/** Three bars of ten blocks under the clock. They change only when a percentage does. */
export function ProgressBars({g, x, y, now}: {g: Geo; x: number; y: number; now: Date}) {
  const f = fractions(now);
  return (
    <>
      {(Object.keys(f) as (keyof typeof f)[]).map((k, i) => {
        const pct = Math.floor(f[k] * 100), full = Math.floor(f[k] * 10);
        const yy = y + i * 24;
        return (
          <React.Fragment key={k}>
            <T g={g} x={x} y={yy} font={FONT} size={10} color={INK} text={k} />
            {Array.from({length: 10}, (_, j) => (
              <View key={j} style={[at(g, x + 50 + j * 13, yy - 10, 11, 11), j < full ? {backgroundColor: INK} : {borderWidth: 1.2 * g.s, borderColor: MID}]} />
            ))}
            <T g={g} x={x + 186} y={yy} font={FONT} size={10} color={INK} text={`${pct}%`} />
          </React.Fragment>
        );
      })}
    </>
  );
}

// ---------------------------------------------------------------- a small Life under READY.
type Saved = {w: number; h: number; bits: string; gen: number; seen: string[]};
let lifeMem: {s: LifeState; seen: string[]} | null = null;

const toBits = (s: LifeState) => Array.from({length: s.h}, (_, y) => lifeRow(s, y)).join('');
function fromSaved(v: Saved): LifeState {
  const cells = new Uint8Array(v.w * v.h);
  for (let i = 0; i < cells.length; i++) cells[i] = v.bits[i] === '#' ? 1 : 0;
  return {w: v.w, h: v.h, cells, gen: v.gen, pop: cells.reduce((a, b) => a + b, 0)};
}

/** One generation each time `nonce` changes (each time the home screen opens). A board that dies out or
 *  stops changing (still, or flipping between two states) starts again from a random one. */
export function MiniLife({g, x, y, w, h, cell, nonce, onPress}: {g: Geo; x: number; y: number; w: number; h: number; cell: number; nonce: number; onPress?: () => void}) {
  const cols = Math.floor(w / cell), rows = Math.floor(h / cell);
  const [s, setS] = useState<LifeState | null>(lifeMem?.s ?? null);
  useEffect(() => {
    if (cols < 4 || rows < 4) return;
    let live = true;
    (async () => {
      const file = (await cacheDir()) + 'minilife.json';
      if (!lifeMem) {
        try {
          const v: Saved = JSON.parse((await DashboardNative.readTextFile(file)) || 'null');
          if (v?.bits) lifeMem = {s: fromSaved(v), seen: v.seen ?? []};
        } catch {
          /* first time */
        }
      }
      let cur = lifeMem?.s ?? lifeRandom(cols, rows, Math.random, 0.18);
      if (cur.w !== cols || cur.h !== rows) cur = lifeResize(cur, cols, rows);
      let next = lifeStep(cur);
      const key = toBits(next);
      const seen = lifeMem?.seen ?? [];
      if (next.pop === 0 || seen.includes(key)) next = lifeRandom(cols, rows, Math.random, 0.18);
      lifeMem = {s: next, seen: [toBits(cur), key].slice(-2)};
      DashboardNative.writeFile(file, JSON.stringify({w: next.w, h: next.h, bits: toBits(next), gen: next.gen, seen: lifeMem.seen})).catch(() => {});
      if (live) setS(next);
    })();
    return () => {
      live = false;
    };
  }, [nonce, cols, rows]);
  const out = useMemo(() => {
    if (!s || s.w !== cols || s.h !== rows) return null;
    const v: React.ReactNode[] = [];
    for (let yy = 0; yy < s.h; yy++) {
      const r = lifeRow(s, yy);
      let i = 0;
      while (i < r.length) {
        if (r[i] !== '#') {
          i++;
          continue;
        }
        let k = i;
        while (k < r.length && r[k] === '#') k++;
        v.push(<View key={`${yy}-${i}`} style={[at(g, x + i * cell, y + yy * cell, (k - i) * cell + 0.2, cell + 0.2), {backgroundColor: INK}]} />);
        i = k;
      }
    }
    return v;
  }, [s, g, x, y, cell, cols, rows]);
  if (cols < 4 || rows < 4) return null;
  return (
    <>
      <View style={[at(g, x - 3, y - 3, cols * cell + 6, rows * cell + 6), {borderWidth: 1.2 * g.s, borderColor: MID}]} />
      {out}
      {s && <T g={g} x={x + cols * cell} y={y - 7} w={200} font={FONT} size={8} color={MID} align="right" text={`GEN ${s.gen}`} />}
      {onPress && <Pressable onPress={onPress} style={at(g, x - 3, y - 3, cols * cell + 6, rows * cell + 6)} />}
    </>
  );
}
