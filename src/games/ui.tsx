/**
 * The mini-games, drawn in the Ready look's 8-bit style.
 *
 * - DinoStrip: a small Dino run along the bottom of the Ready home screen. Tap it to run and to jump.
 * - GameScreen: the games menu and each game on a small screen of its own, with a touch strip down
 *   each side of the screen (upper half = up, lower half = down), next to the Supernote's own side bars.
 *
 * e-ink: everything moves in whole ticks, and nothing ticks unless a game is running.
 */
import React, {useEffect, useMemo, useRef, useState} from 'react';
import {Pressable, View} from 'react-native';

import {at, Geo, T} from '../looks/drawn';
import SPEC_JSON from '../looks/spec.json';
import {loadHi, saveHi, GameId} from './hiscore';
import {glog, repaint, tickMeter} from './glog';
import {
  Dir, DINO, dinoDrop, dinoJump, dinoNew, dinoStep, DinoState, LIFE_PATTERNS, LifePattern, lifeNew, lifeRows, lifeStep, LifeState,
  PONG, pongNew, pongStep, PongState, snakeNew, snakeStep, snakeTick, snakeTurn, SnakeState,
} from './logic';

const R: any = (SPEC_JSON as any).ready;
const INK: string = R.ink, MID: string = R.mid, SCREEN: string = R.screen, FONT: string = R.font;
const pad = (n: number, k = 5) => String(n).padStart(k, '0');

/** A run of filled cells from a pixel map ('#' = ink), drawn as one View per run of a row. */
function Pixels({g, x, y, cell, rows, color = INK}: {g: Geo; x: number; y: number; cell: number; rows: string[]; color?: string}) {
  const out: React.ReactNode[] = [];
  rows.forEach((row, j) => {
    let i = 0;
    while (i < row.length) {
      if (row[i] !== '#') {
        i++;
        continue;
      }
      let k = i;
      while (k < row.length && row[k] === '#') k++;
      out.push(<View key={`${j}-${i}`} style={[at(g, x + i * cell, y + j * cell, (k - i) * cell + 0.2, cell + 0.2), {backgroundColor: color}]} />);
      i = k;
    }
  });
  return <>{out}</>;
}

// a small long-necked dinosaur of our own (8 x 7 cells), legs taking turns as it runs
const DINO_ROWS = (t: number) => ['......##', '......##', '.....##.', '..####..', '#######.', '..####..', t % 2 ? '.#...#..' : '..#.#...'];
const UP = ['...#...', '..###..', '.#####.', '#######'];
const DOWN = [...UP].reverse();

/** Ticks a callback while `on`; the interval can change between ticks. */
function useTicker(on: boolean, ms: number, fn: () => void, name = 'game') {
  const ref = useRef(fn);
  ref.current = fn;
  useEffect(() => {
    if (!on) return;
    const meter = tickMeter(name);
    const id = setInterval(() => {
      meter();
      ref.current();
    }, ms);
    return () => clearInterval(id);
  }, [on, ms, name]);
}

/** Ask the host to repaint after each change of a game's state (e-ink may not repaint by itself). */
function useRepaint(dep: unknown) {
  useEffect(() => repaint(), [dep]);
}

/** The Dino world inside a box (x, y, w, h) on the page, cell = page units per cell. */
function DinoWorld({g, x, y, w, h, cell, s}: {g: Geo; x: number; y: number; w: number; h: number; cell: number; s: DinoState}) {
  const ground = y + h - 2;
  return (
    <>
      <View style={[at(g, x, ground, w, 1.2), {backgroundColor: INK}]} />
      <Pixels g={g} x={x + DINO.dx * cell} y={ground - (DINO.dh + s.y) * cell} cell={cell} rows={DINO_ROWS(s.alive ? s.score : 0)} />
      {s.cacti.map((c, i) => (
        <View key={i} style={[at(g, x + c.x * cell, ground - c.h * cell, c.w * cell, c.h * cell), {backgroundColor: INK}]} />
      ))}
    </>
  );
}

// ---------------------------------------------------------------- the strip on the home screen
export function DinoStrip({g, x, y, w, h, onGames}: {g: Geo; x: number; y: number; w: number; h: number; onGames: () => void}) {
  const cell = 3;
  const cols = Math.floor(w / cell);
  const [s, setS] = useState<DinoState>(() => dinoNew(cols));
  const [run, setRun] = useState(false);
  const [hi, setHi] = useState(0);
  useEffect(() => void loadHi().then(x => setHi(x.dino ?? 0)), []);
  useTicker(
    run,
    180,
    () =>
      setS(p => {
        const n = dinoStep(p);
        if (!n.alive) {
          setRun(false);
          glog(`strip: game over at ${n.score}`);
          saveHi('dino', n.score).then(setHi);
        }
        return n;
      }),
    'strip',
  );
  useRepaint(s);
  const tap = () => {
    glog(`strip: tap (${run ? 'jump' : 'start'})`);
    if (run) setS(p => dinoJump(p));
    else {
      setS(dinoJump(dinoNew(cols)));
      setRun(true);
    }
  };
  const top = y + 12;
  const label = run ? '' : s.score ? '?GAME OVER  TAP TO RUN' : 'TAP TO RUN';
  return (
    <>
      <T g={g} x={x} y={top} font={FONT} size={10} color={INK} text={`HI ${pad(hi)} ${pad(s.score)}`} />
      {label ? <T g={g} x={x + w / 2} y={top} w={300} font={FONT} size={10} color={MID} align="center" text={label} /> : null}
      <DinoWorld g={g} x={x} y={y} w={w} h={h} cell={cell} s={s} />
      <Pressable onPressIn={tap} style={at(g, x, y, w - 80, h)} />
      <T g={g} x={x + w} y={top} w={80} font={FONT} size={10} color={INK} align="right" text="GAMES>" onPress={onGames} />
    </>
  );
}

// ---------------------------------------------------------------- the games screen
type Held = {l: number; r: number};

/** A touch strip down one side: upper half = up (-1), lower half = down (+1). */
function SideStrip({g, x, y, w, h, onDir}: {g: Geo; x: number; y: number; w: number; h: number; onDir: (d: number) => void}) {
  const half = h / 2;
  const box = (yy: number, d: number) => <Pressable key={d} onPressIn={() => onDir(d)} onPressOut={() => onDir(0)} style={at(g, x, yy, w, half)} />;
  return (
    <>
      <View style={[at(g, x, y, w, h), {borderWidth: 2 * g.s, borderColor: MID}]} />
      <View style={[at(g, x + 8, y + half - 1, w - 16, 2), {backgroundColor: MID}]} />
      <Pixels g={g} x={x + w / 2 - 14} y={y + half / 2 - 8} cell={4} rows={UP} />
      <Pixels g={g} x={x + w / 2 - 14} y={y + half + half / 2 - 8} cell={4} rows={DOWN} />
      {box(y, -1)}
      {box(y + half, 1)}
    </>
  );
}

function Btn({g, x, y, w, text, onPress, on}: {g: Geo; x: number; y: number; w: number; text: string; onPress: () => void; on?: boolean}) {
  return (
    <>
      <View style={[at(g, x, y, w, 34), {borderWidth: 2 * g.s, borderColor: INK, backgroundColor: on ? INK : 'transparent'}]} />
      <T g={g} x={x + w / 2} y={y + 23} w={w} font={FONT} size={12} color={on ? SCREEN : INK} align="center" text={text} onPress={onPress} />
    </>
  );
}

const GAMES: {id: GameId; name: string; how: string}[] = [
  {id: 'snake', name: 'SNAKE', how: 'SIDE STRIPS: UP/DOWN. TAP LEFT OR RIGHT HALF: TURN.'},
  {id: 'pong', name: 'PONG', how: 'HOLD A SIDE STRIP TO MOVE YOUR PADDLE.'},
  {id: 'dino', name: 'DINO', how: 'UP OR TAP: JUMP. DOWN: DROP.'},
  {id: 'life', name: 'LIFE', how: 'TAP: RUN OR PAUSE. STRIPS: FASTER/SLOWER.'},
];

export function GameScreen({start, onClose, title = '**** SUPERHUBONE 64 ****'}: {start?: GameId | null; onClose: () => void; title?: string}) {
  const [box, setBox] = useState({w: 0, h: 0});
  const s = box.w ? Math.min(box.w / 600, box.h / 800) : 0;
  const g = useMemo(() => ({ox: (box.w - 600 * s) / 2, oy: (box.h - 800 * s) / 2, s}), [box.w, box.h, s]);
  const [game, setGame] = useState<GameId | null>(start ?? null);
  useEffect(() => glog(`open ${game ?? 'menu'}`), [game]);
  return (
    <View
      style={{flex: 1, backgroundColor: SCREEN}}
      onLayout={e => {
        const {width: w, height: h} = e.nativeEvent.layout;
        if (w !== box.w || h !== box.h) setBox({w, h});
      }}>
      {s > 0 && (
        <>
          <T g={g} x={300} y={72} font={FONT} size={12} color={INK} align="center" text={title} />
          <T g={g} x={30} y={72} w={90} font={FONT} size={12} color={INK} text={game ? '<MENU' : '<HOME'} onPress={() => (game ? setGame(null) : onClose())} />
          {game ? <Game key={game} g={g} id={game} /> : <Menu g={g} onPick={setGame} />}
        </>
      )}
    </View>
  );
}

function Menu({g, onPick}: {g: Geo; onPick: (id: GameId) => void}) {
  const [hi, setHi] = useState<Partial<Record<GameId, number>>>({});
  useEffect(() => void loadHi().then(x => setHi({...x})), []);
  return (
    <>
      <T g={g} x={44} y={140} font={FONT} size={14} color={INK} text={'LOAD"$",8'} />
      <View style={[at(g, 76, 154, 250, 20), {backgroundColor: INK}]} />
      <T g={g} x={44} y={170} font={FONT} size={14} color={INK} text="0" />
      <T g={g} x={80} y={170} font={FONT} size={14} color={SCREEN} text={'"GAMES"'} />
      {GAMES.map((m, i) => (
        <React.Fragment key={m.id}>
          <T g={g} x={44} y={226 + i * 78} font={FONT} size={22} color={INK} text={`${i + 1}  "${m.name}"`.padEnd(14, ' ') + (m.id === 'life' ? '' : `HI ${pad(hi[m.id] ?? 0, 4)}`)} onPress={() => onPick(m.id)} />
          <T g={g} x={84} y={250 + i * 78} font={FONT} size={9} color={MID} text={m.id === 'life' ? 'CONWAY\'S GAME OF LIFE. TAP: RUN OR PAUSE.' : m.how} />
        </React.Fragment>
      ))}
      <T g={g} x={44} y={560} font={FONT} size={12} color={INK} text="READY." />
      <View style={[at(g, 44, 570, 12, 13), {backgroundColor: INK}]} />
      <T g={g} x={44} y={620} w={512} font={FONT} size={9} color={MID} text="TAP A GAME TO LOAD IT." />
    </>
  );
}

/** One game on its small screen, with the side strips and the score line. */
function Game({g, id}: {g: Geo; id: GameId}) {
  const name = GAMES.find(m => m.id === id)!.name;
  // the small screen: square for Snake, wide for Pong and Dino
  const scr = id === 'snake' || id === 'life' ? {x: 100, y: 150, w: 400, h: 400} : id === 'pong' ? {x: 80, y: 200, w: 440, h: 300} : {x: 80, y: 240, w: 440, h: 200};
  const strip = {y: 150, h: 400, w: 56};
  const [hi, setHi] = useState(0);
  const [score, setScore] = useState(0);
  const [state, setState] = useState<'ready' | 'run' | 'over'>('ready');
  const [nonce, setNonce] = useState(0);
  const [two, setTwo] = useState(false);
  const [pattern, setPattern] = useState<LifePattern>('RANDOM');
  const [status, setStatus] = useState('');
  const held = useRef<Held>({l: 0, r: 0});
  const ctl = useRef<{dir: (side: 'l' | 'r', d: number) => void; tap: (half: -1 | 1) => void}>({dir: () => {}, tap: () => {}});
  useEffect(() => void loadHi().then(x => setHi(x[id] ?? 0)), [id]);
  const over = (n: number) => {
    setState('over');
    saveHi(id, n).then(setHi);
  };
  useRepaint(state);
  const restart = () => {
    setScore(0);
    setState('ready');
    setNonce(k => k + 1);
  };
  const dir = (side: 'l' | 'r', d: number) => {
    glog(`${id}: strip ${side} ${d < 0 ? 'up' : d > 0 ? 'down' : 'release'}`);
    held.current[side] = d;
    if (d) ctl.current.dir(side, d);
  };
  return (
    <>
      <T g={g} x={44} y={110} font={FONT} size={12} color={INK} text={`LOAD"${name}",8,1`} />
      <View style={[at(g, scr.x - 4, scr.y - 4, scr.w + 8, scr.h + 8), {borderWidth: 3 * g.s, borderColor: INK}]} />
      {id === 'snake' && <SnakeGame key={nonce} g={g} scr={scr} state={state} setState={setState} setScore={setScore} over={over} ctl={ctl} />}
      {id === 'pong' && <PongGame key={nonce} g={g} scr={scr} state={state} setState={setState} setScore={setScore} over={over} ctl={ctl} held={held} two={two} />}
      {id === 'dino' && <DinoGame key={nonce} g={g} scr={scr} state={state} setState={setState} setScore={setScore} over={over} ctl={ctl} />}
      {id === 'life' && <LifeGame key={nonce} g={g} scr={scr} state={state} setState={setState} setScore={setScore} over={over} ctl={ctl} pattern={pattern} setStatus={setStatus} />}
      {state !== 'run' && (
        <>
          <View style={[at(g, scr.x + scr.w / 2 - 150, scr.y + scr.h / 2 - 22, 300, 40), {backgroundColor: SCREEN, borderWidth: 2 * g.s, borderColor: INK}]} />
          <T g={g} x={scr.x + scr.w / 2} y={scr.y + scr.h / 2 + 4} w={300} font={FONT} size={12} color={INK} align="center" text={state === 'over' ? '?GAME OVER ERROR' : id === 'life' ? 'TOUCH TO RUN' : 'TOUCH TO START'} />
        </>
      )}
      {/* on top of the game, so a tap anywhere on the small screen counts: left half or right half */}
      <Pressable onPressIn={() => ctl.current.tap(-1)} style={at(g, scr.x, scr.y, scr.w / 2, scr.h)} />
      <Pressable onPressIn={() => ctl.current.tap(1)} style={at(g, scr.x + scr.w / 2, scr.y, scr.w / 2, scr.h)} />
      <SideStrip g={g} x={6} y={strip.y} w={strip.w} h={strip.h} onDir={d => dir('l', d)} />
      <SideStrip g={g} x={600 - 6 - strip.w} y={strip.y} w={strip.w} h={strip.h} onDir={d => dir('r', d)} />
      <T g={g} x={44} y={600} font={FONT} size={14} color={INK} text={id === 'life' ? status || 'GEN 0000' : `SCORE ${pad(score, 4)}   HI ${pad(hi, 4)}`} />
      <Btn g={g} x={44} y={640} w={150} text="RESTART" onPress={restart} />
      {id === 'life' && (
        <Btn
          g={g}
          x={214}
          y={640}
          w={240}
          text={pattern}
          onPress={() => {
            setPattern(p => LIFE_PATTERNS[(LIFE_PATTERNS.indexOf(p) + 1) % LIFE_PATTERNS.length]);
            restart();
          }}
        />
      )}
      {id === 'pong' && <Btn g={g} x={214} y={640} w={150} text={two ? '2 PLAYERS' : '1 PLAYER'} on={two} onPress={() => (setTwo(t => !t), restart())} />}
      <T g={g} x={44} y={720} w={512} font={FONT} size={9} color={MID} text={GAMES.find(m => m.id === id)!.how} />
    </>
  );
}

type GameProps = {
  g: Geo;
  scr: {x: number; y: number; w: number; h: number};
  state: 'ready' | 'run' | 'over';
  setState: (s: 'ready' | 'run' | 'over') => void;
  setScore: (n: number) => void;
  over: (n: number) => void;
  ctl: React.MutableRefObject<{dir: (side: 'l' | 'r', d: number) => void; tap: (half: -1 | 1) => void}>;
};

function SnakeGame({g, scr, state, setState, setScore, over, ctl}: GameProps) {
  const N = 20, cell = scr.w / N;
  const [s, setS] = useState<SnakeState>(() => snakeNew(N));
  const go = (d: Dir) => {
    setS(p => snakeTurn(p, d));
    if (state !== 'run' && state !== 'over') setState('run');
  };
  ctl.current = {
    dir: (_side, d) => go(d < 0 ? 'up' : 'down'),
    tap: half => {
      glog(`snake: tap ${half < 0 ? 'left' : 'right'} half, heading ${s.dir}`);
      go(half < 0 ? 'left' : 'right');
    },
  };
  useTicker(
    state === 'run',
    snakeTick(s),
    () =>
      setS(p => {
        const n = snakeStep(p);
        if (n.score !== p.score) setScore(n.score);
        if (!n.alive) over(n.score);
        return n;
      }),
    'snake',
  );
  useRepaint(s);
  return (
    <>
      <View style={[at(g, scr.x + s.food.x * cell + cell * 0.25, scr.y + s.food.y * cell + cell * 0.25, cell * 0.5, cell * 0.5), {backgroundColor: INK}]} />
      {s.body.map((c, i) => (
        <View key={i} style={[at(g, scr.x + c.x * cell + 1, scr.y + c.y * cell + 1, cell - 2, cell - 2), {backgroundColor: i ? INK : 'transparent', borderWidth: i ? 0 : 3 * g.s, borderColor: INK}]} />
      ))}
    </>
  );
}

function PongGame({g, scr, state, setState, setScore, over, ctl, held, two}: GameProps & {held: React.MutableRefObject<Held>; two: boolean}) {
  const cell = scr.w / PONG.w;
  const [s, setS] = useState<PongState>(() => pongNew(true));
  const start = () => state === 'ready' && setState('run');
  ctl.current = {dir: () => start(), tap: () => start()};
  useRepaint(s);
  useTicker(state === 'run', 120, () =>
    setS(p => {
      const {l, r} = held.current;
      // one player: either strip moves your (left) paddle; two players: one strip each
      const n = pongStep(p, two ? l : l || r, two ? r : null);
      if (n.ls !== p.ls) setScore(n.ls);
      if (n.over) over(n.ls);
      return n;
    }),
  );
  return (
    <>
      {Array.from({length: PONG.h / 2}, (_, k) => (
        <View key={k} style={[at(g, scr.x + scr.w / 2 - 1, scr.y + k * 2 * cell, 2, cell), {backgroundColor: MID}]} />
      ))}
      <T g={g} x={scr.x + scr.w / 2 - 30} y={scr.y + 30} w={60} font={FONT} size={20} color={INK} align="right" text={String(s.ls)} />
      <T g={g} x={scr.x + scr.w / 2 + 30} y={scr.y + 30} w={60} font={FONT} size={20} color={INK} text={String(s.rs)} />
      <View style={[at(g, scr.x + 1 * cell, scr.y + s.l * cell, cell, PONG.ph * cell), {backgroundColor: INK}]} />
      <View style={[at(g, scr.x + (PONG.w - 2) * cell, scr.y + s.r * cell, cell, PONG.ph * cell), {backgroundColor: INK}]} />
      <View style={[at(g, scr.x + s.bx * cell, scr.y + s.by * cell, cell, cell), {backgroundColor: INK}]} />
    </>
  );
}

function DinoGame({g, scr, state, setState, setScore, over, ctl}: GameProps) {
  const cell = 5;
  const cols = Math.floor(scr.w / cell);
  const [s, setS] = useState<DinoState>(() => dinoNew(cols));
  useRepaint(s);
  const up = () => {
    glog('dino: jump');
    setS(p => dinoJump(p));
    if (state === 'ready') setState('run');
  };
  ctl.current = {dir: (_side, d) => (d < 0 ? up() : setS(p => dinoDrop(p))), tap: () => up()};
  useTicker(state === 'run', 160, () =>
    setS(p => {
      const n = dinoStep(p);
      if (n.score % 10 === 0 || !n.alive) setScore(n.score);
      if (!n.alive) over(n.score);
      return n;
    }),
  );
  return <DinoWorld g={g} x={scr.x} y={scr.y} w={scr.w} h={scr.h} cell={cell} s={s} />;
}

const LIFE_SPEEDS = [1000, 600, 400, 250];

/** Conway's Game of Life on a 40 x 40 board. No player: tap to run or pause, strips change the speed. */
function LifeGame({g, scr, state, setState, ctl, pattern, setStatus}: GameProps & {pattern: LifePattern; setStatus: (t: string) => void}) {
  const N = 40, cell = scr.w / N;
  const wrap = pattern !== 'GLIDER GUN'; // the gun's gliders leave at the edge instead of coming round
  const [s, setS] = useState<LifeState>(() => lifeNew(N, pattern));
  const [speed, setSpeed] = useState(2);
  ctl.current = {
    dir: (_side, d) => setSpeed(v => Math.max(0, Math.min(LIFE_SPEEDS.length - 1, v - d))),
    tap: () => setState(state === 'run' ? 'ready' : 'run'),
  };
  useEffect(() => setStatus(`GEN ${pad(s.gen, 4)} POP ${pad(s.pop, 4)} SPEED ${speed + 1}`), [s, speed]); // eslint-disable-line react-hooks/exhaustive-deps
  useTicker(state === 'run', LIFE_SPEEDS[speed], () => setS(p => lifeStep(p, wrap)), 'life');
  useRepaint(s);
  return <Pixels g={g} x={scr.x} y={scr.y} cell={cell} rows={lifeRows(s)} />;
}
