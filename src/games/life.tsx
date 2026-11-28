/**
 * Conway's Game of Life, full screen, in the Ready look's 8-bit style. Opened by tapping READY.
 * at the bottom of Ready's home screen.
 *
 * A bar of controls at the top; below it, the board fills the rest of the screen. Paint live cells
 * with the pen or a finger (a stroke that starts on a live cell erases), then RUN.
 *
 * e-ink: the board moves only while it runs, one generation per tick, and each row repaints only when
 * its cells change.
 */
import React, {memo, useEffect, useMemo, useRef, useState} from 'react';
import {PanResponder, View} from 'react-native';

import {at, T} from '../looks/drawn';
import SPEC_JSON from '../looks/spec.json';
import {glog, repaint, tickMeter} from './glog';
import {lifeEmpty, lifePaint, lifeRandom, lifeResize, lifeRow, lifeSizes, lifeStep, LifeState} from './logic';

const R: any = (SPEC_JSON as any).ready;
const INK: string = R.ink, MID: string = R.mid, SCREEN: string = R.screen, FONT: string = R.font;
const BAR = 104; // the control bar's height, in page units (the page is 600 wide)
const SPEEDS = [1000, 600, 300, 150]; // ms per generation
const pad = (n: number, k: number) => String(n).padStart(k, '0');

// the board survives closing the screen while the plugin stays loaded
let kept: {s: LifeState; cols: number} | null = null;

/** One row of the board: one view per run of live cells. Repaints only when its text changes. */
const Row = memo(function Row({row, y, cell}: {row: string; y: number; cell: number}) {
  const out: React.ReactNode[] = [];
  let i = 0;
  while (i < row.length) {
    if (row[i] !== '#') {
      i++;
      continue;
    }
    let k = i;
    while (k < row.length && row[k] === '#') k++;
    out.push(<View key={i} style={{position: 'absolute', left: i * cell, top: y * cell, width: (k - i) * cell + 0.3, height: cell + 0.3, backgroundColor: INK}} />);
    i = k;
  }
  return <>{out}</>;
});

export function LifeScreen({onClose}: {onClose: () => void}) {
  const [box, setBox] = useState({w: 0, h: 0});
  const s = box.w ? Math.min(box.w / 600, box.h / 800) : 0;
  const g = useMemo(() => ({ox: (box.w - 600 * s) / 2, oy: 0, s}), [box.w, s]);
  const top = Math.round(BAR * s); // the board starts below the bar, in screen units
  const sizes = useMemo(() => (box.w ? lifeSizes(box.w, box.h - top) : []), [box.w, box.h, top]);
  const [cols, setCols] = useState(kept?.cols ?? 60);
  const size = sizes.find(z => z.cols === cols) ?? sizes[Math.min(2, sizes.length - 1)];
  const [life, setLife] = useState<LifeState | null>(kept?.s ?? null);
  const [run, setRun] = useState(false);
  const [speed, setSpeed] = useState(1);

  // a board of the chosen size (keeping what is painted when the size changes)
  useEffect(() => {
    if (!size) return;
    setLife(p => (!p ? lifeEmpty(size.cols, size.rows) : p.w === size.cols && p.h === size.rows ? p : lifeResize(p, size.cols, size.rows)));
  }, [size?.cols, size?.rows]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (life && size) kept = {s: life, cols: size.cols};
  }, [life, size]);
  useEffect(() => {
    glog(`life: open, screen ${Math.round(box.w)} x ${Math.round(box.h)}`);
  }, [box.w > 0]); // eslint-disable-line react-hooks/exhaustive-deps

  // run
  useEffect(() => {
    if (!run) return;
    const meter = tickMeter('life');
    const id = setInterval(() => {
      meter();
      setLife(p => (p ? lifeStep(p) : p));
    }, SPEEDS[speed]);
    return () => clearInterval(id);
  }, [run, speed]);
  useEffect(() => repaint(), [life]);

  // painting: a stroke paints live cells, or erases if it starts on a live cell
  const ref = useRef({life, size, mode: true, last: null as null | {x: number; y: number}});
  ref.current.life = life;
  ref.current.size = size;
  const pan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: e => paint(e.nativeEvent, true),
        onPanResponderMove: e => paint(e.nativeEvent, false),
        onPanResponderRelease: () => void (ref.current.last = null),
      }),
    [], // eslint-disable-line react-hooks/exhaustive-deps
  );
  function paint(ev: any, first: boolean) {
    const {life: L, size: Z} = ref.current;
    if (!L || !Z) return;
    // the board's children take no touches, so locationX/Y are on the board itself
    const x = Math.floor(ev.locationX / Z.cell), y = Math.floor(ev.locationY / Z.cell);
    if (first) {
      ref.current.mode = !L.cells[y * L.w + x];
      glog(`life: stroke at ${x},${y} (locationX ${Math.round(ev.locationX)}, pageX ${Math.round(ev.pageX)}) ${ref.current.mode ? 'paint' : 'erase'}`);
    }
    const from = ref.current.last ?? {x, y};
    ref.current.last = {x, y};
    setLife(p => (p ? lifePaint(p, from.x, from.y, x, y, ref.current.mode) : p));
  }

  const rows = useMemo(() => (life ? Array.from({length: life.h}, (_, y) => lifeRow(life, y)) : []), [life]);
  const btn = (x: number, y: number, text: string, onPress: () => void, on = false, w = text.length * 12 + 16) => (
    <React.Fragment key={text + x}>
      <View style={[at(g, x, y - 17, w, 24), {borderWidth: 2 * s, borderColor: INK, backgroundColor: on ? INK : 'transparent'}]} />
      <T g={g} x={x + w / 2} y={y} w={w} font={FONT} size={12} color={on ? SCREEN : INK} align="center" text={text} onPress={onPress} />
    </React.Fragment>
  );

  return (
    <View
      style={{flex: 1, backgroundColor: SCREEN}}
      onLayout={e => {
        const {width: w, height: h} = e.nativeEvent.layout;
        if (w !== box.w || h !== box.h) setBox({w, h});
      }}>
      {s > 0 && life && size && (
        <>
          {/* the board: fills the screen below the bar */}
          <View {...pan.panHandlers} style={{position: 'absolute', left: (box.w - size.cols * size.cell) / 2, top, width: size.cols * size.cell, height: size.rows * size.cell}}>
            <View pointerEvents="none" style={{position: 'absolute', left: 0, top: 0, right: 0, bottom: 0}}>
              {rows.map((r, y) => (
                <Row key={y} row={r} y={y} cell={size.cell} />
              ))}
            </View>
          </View>
          <View style={{position: 'absolute', left: 0, right: 0, top: top - 2, height: 2, backgroundColor: INK}} />

          {/* the bar */}
          {btn(14, 30, '<HOME', () => (setRun(false), onClose()))}
          {btn(110, 30, run ? 'STOP' : 'RUN', () => setRun(r => !r), run)}
          {btn(194, 30, 'STEP', () => (setRun(false), setLife(p => (p ? lifeStep(p) : p))))}
          {btn(278, 30, 'CLEAR', () => (setRun(false), setLife(lifeEmpty(size.cols, size.rows))))}
          {btn(374, 30, 'RANDOM', () => setLife(lifeRandom(size.cols, size.rows)))}
          <T g={g} x={14} y={66} font={FONT} size={12} color={INK} text="SIZE" />
          {sizes.map((z, i) => btn(70 + i * 52, 66, String(z.cols), () => setCols(z.cols), z.cols === size.cols, 46))}
          <T g={g} x={354} y={66} font={FONT} size={12} color={INK} text="SPEED" />
          {SPEEDS.map((_, i) => btn(426 + i * 40, 66, String(i + 1), () => setSpeed(i), i === speed, 34))}
          <T g={g} x={14} y={94} w={572} font={FONT} size={10} color={MID} text={`GEN ${pad(life.gen, 5)}  POP ${pad(life.pop, 5)}  ${size.cols}X${size.rows}`} />
          <T g={g} x={586} y={94} w={240} font={FONT} size={10} color={MID} align="right" text={run ? '' : 'PAINT, THEN RUN.'} />
        </>
      )}
    </View>
  );
}
