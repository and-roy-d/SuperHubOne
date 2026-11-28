/**
 * The mini-games' rules, kept apart from drawing so they can be tested on a computer.
 * Every game moves in whole ticks (e-ink repaints slowly, so a tick is long: 120-400 ms)
 * and counts in cells, not pixels.
 */

export type Rng = () => number;

// ---------------------------------------------------------------- Dino: run, jump over cacti
export const DINO = {dx: 4, dw: 8, dh: 7, jumpV: 5, gravity: 1, start: 3, faster: 300, maxSpeed: 5};

export type Cactus = {x: number; w: number; h: number};
export type DinoState = {w: number; y: number; vy: number; cacti: Cactus[]; score: number; speed: number; alive: boolean; gap: number};

export function dinoNew(w: number): DinoState {
  return {w, y: 0, vy: 0, cacti: [], score: 0, speed: DINO.start, alive: true, gap: 0};
}

/** Jump when on the ground: the lift starts at once, so the press shows on the next repaint. */
export function dinoJump(s: DinoState): DinoState {
  return s.alive && s.y === 0 ? {...s, y: DINO.jumpV, vy: DINO.jumpV - DINO.gravity} : s;
}

/** Fall at once (the down control). */
export function dinoDrop(s: DinoState): DinoState {
  return s.alive && s.y > 0 ? {...s, y: 0, vy: 0} : s;
}

export function dinoStep(s: DinoState, rng: Rng = Math.random): DinoState {
  if (!s.alive) return s;
  let y = s.y + s.vy;
  let vy = s.vy - DINO.gravity;
  if (y <= 0) {
    y = 0;
    vy = 0;
  }
  const speed = Math.min(DINO.maxSpeed, DINO.start + Math.floor(s.score / DINO.faster));
  let cacti = s.cacti.map(c => ({...c, x: c.x - speed})).filter(c => c.x + c.w > 0);
  let gap = s.gap - speed;
  if (gap <= 0) {
    const w = 2 + Math.floor(rng() * 3); // 2-4 cells wide
    const h = 4 + Math.floor(rng() * 4); // 4-7 cells high
    cacti = [...cacti, {x: s.w, w, h}];
    gap = 34 + Math.floor(rng() * 40); // room to land and jump again
  }
  // a cell of grace on each side: on e-ink a near miss should count as a miss
  const hit = cacti.some(c => c.x + 1 < DINO.dx + DINO.dw && c.x + c.w - 1 > DINO.dx && y < c.h - 1);
  return {...s, y, vy, cacti, gap, speed, score: s.score + 1, alive: !hit};
}

// ---------------------------------------------------------------- Snake
export type Dir = 'up' | 'down' | 'left' | 'right';
export type Cell = {x: number; y: number};
export type SnakeState = {n: number; body: Cell[]; dir: Dir; next: Dir; food: Cell; score: number; alive: boolean};

const STEP: Record<Dir, Cell> = {up: {x: 0, y: -1}, down: {x: 0, y: 1}, left: {x: -1, y: 0}, right: {x: 1, y: 0}};
const BACK: Record<Dir, Dir> = {up: 'down', down: 'up', left: 'right', right: 'left'};

function freeCell(n: number, body: Cell[], rng: Rng): Cell {
  const taken = new Set(body.map(c => c.y * n + c.x));
  const free: number[] = [];
  for (let i = 0; i < n * n; i++) if (!taken.has(i)) free.push(i);
  const k = free[Math.floor(rng() * free.length)] ?? 0;
  return {x: k % n, y: Math.floor(k / n)};
}

export function snakeNew(n: number, rng: Rng = Math.random): SnakeState {
  const m = Math.floor(n / 2);
  // three segments on one cell: the snake uncoils from the centre, so the first turn can go any way
  const body = [{x: m, y: m}, {x: m, y: m}, {x: m, y: m}];
  return {n, body, dir: 'right', next: 'right', food: freeCell(n, body, rng), score: 0, alive: true};
}

/** Turn on the next tick; a turn straight back is ignored. */
export function snakeTurn(s: SnakeState, d: Dir): SnakeState {
  const coiled = s.body.every(c => c.x === s.body[0].x && c.y === s.body[0].y);
  return d === BACK[s.dir] && !coiled ? s : {...s, next: d};
}

export function snakeStep(s: SnakeState, rng: Rng = Math.random): SnakeState {
  if (!s.alive) return s;
  const dir = s.next;
  const h = s.body[0];
  const head = {x: h.x + STEP[dir].x, y: h.y + STEP[dir].y};
  const eats = head.x === s.food.x && head.y === s.food.y;
  const rest = eats ? s.body : s.body.slice(0, -1);
  const dead = head.x < 0 || head.y < 0 || head.x >= s.n || head.y >= s.n || rest.some(c => c.x === head.x && c.y === head.y);
  if (dead) return {...s, dir, alive: false};
  const body = [head, ...rest];
  return {...s, dir, body, food: eats ? freeCell(s.n, body, rng) : s.food, score: s.score + (eats ? 1 : 0)};
}

/** Ticks get shorter as the snake grows: 400 ms down to 200 ms. */
export function snakeTick(s: SnakeState): number {
  return Math.max(200, 400 - s.score * 10);
}

// ---------------------------------------------------------------- Pong
export const PONG = {w: 44, h: 30, ph: 6, win: 7, paddleStep: 2, cpuStep: 1};
export type PongState = {by: number; bx: number; vx: number; vy: number; l: number; r: number; ls: number; rs: number; over: boolean};

export function pongNew(serveRight = true): PongState {
  return {bx: PONG.w / 2, by: PONG.h / 2, vx: serveRight ? 1 : -1, vy: 0.5, l: (PONG.h - PONG.ph) / 2, r: (PONG.h - PONG.ph) / 2, ls: 0, rs: 0, over: false};
}

const clampP = (y: number) => Math.max(0, Math.min(PONG.h - PONG.ph, y));

/** One tick. lMove/rMove: -1 up, 1 down, 0 still; rMove null = the computer plays the right side. */
export function pongStep(s: PongState, lMove: number, rMove: number | null): PongState {
  if (s.over) return s;
  const l = clampP(s.l + lMove * PONG.paddleStep);
  const want = s.by - PONG.ph / 2;
  const r = rMove === null ? clampP(s.r + Math.sign(want - s.r) * Math.min(PONG.cpuStep, Math.abs(want - s.r))) : clampP(s.r + rMove * PONG.paddleStep);
  let {bx, by, vx, vy} = s;
  bx += vx;
  by += vy;
  if (by < 0) {
    by = -by;
    vy = -vy;
  }
  if (by > PONG.h - 1) {
    by = 2 * (PONG.h - 1) - by;
    vy = -vy;
  }
  // a paddle sits in column 1 (left) or w-2 (right); where the ball meets it sets the new slope
  const bounce = (p: number) => {
    const off = (by - (p + PONG.ph / 2)) / (PONG.ph / 2); // -1 top .. 1 bottom
    return Math.max(-1, Math.min(1, Math.round(off * 2) / 2));
  };
  if (vx < 0 && bx <= 1 && by >= l - 0.5 && by <= l + PONG.ph - 0.5) {
    bx = 2 - bx;
    vx = 1;
    vy = bounce(l);
  } else if (vx > 0 && bx >= PONG.w - 2 && by >= r - 0.5 && by <= r + PONG.ph - 0.5) {
    bx = 2 * (PONG.w - 2) - bx;
    vx = -1;
    vy = bounce(r);
  }
  let {ls, rs} = s;
  if (bx < 0 || bx > PONG.w - 1) {
    if (bx < 0) rs++;
    else ls++;
    const over = ls >= PONG.win || rs >= PONG.win;
    return {...pongNew(bx < 0), l, r, ls, rs, over};
  }
  return {...s, bx, by, vx, vy, l, r};
}

// ---------------------------------------------------------------- Life (Conway): no player, just watch
export type LifeState = {n: number; cells: Uint8Array; gen: number; pop: number};
export const LIFE_PATTERNS = ['RANDOM', 'GLIDER GUN', 'ACORN', 'R-PENTOMINO'] as const;
export type LifePattern = (typeof LIFE_PATTERNS)[number];

const SHAPES: Record<Exclude<LifePattern, 'RANDOM'>, string[]> = {
  'GLIDER GUN': [
    '........................#...........',
    '......................#.#...........',
    '............##......##............##',
    '...........#...#....##............##',
    '##........#.....#...##..............',
    '##........#...#.##....#.#...........',
    '..........#.....#.......#...........',
    '...........#...#....................',
    '............##......................',
  ],
  ACORN: ['.#.....', '...#...', '##..###'],
  'R-PENTOMINO': ['.##', '##.', '.#.'],
};

export function lifeNew(n: number, pattern: LifePattern = 'RANDOM', rng: Rng = Math.random): LifeState {
  const cells = new Uint8Array(n * n);
  if (pattern === 'RANDOM') for (let i = 0; i < cells.length; i++) cells[i] = rng() < 0.3 ? 1 : 0;
  else {
    const rows = SHAPES[pattern];
    const x0 = pattern === 'GLIDER GUN' ? 1 : Math.floor((n - rows[0].length) / 2);
    const y0 = pattern === 'GLIDER GUN' ? 1 : Math.floor((n - rows.length) / 2);
    rows.forEach((r, j) => [...r].forEach((c, i) => c === '#' && (cells[(y0 + j) * n + x0 + i] = 1)));
  }
  return {n, cells, gen: 0, pop: cells.reduce((a, b) => a + b, 0)};
}

/** One generation. The glider gun runs on a board with walls (its gliders leave at the edge);
 *  the others wrap round, so the board is a torus. */
export function lifeStep(s: LifeState, wrap = true): LifeState {
  const {n, cells} = s;
  const out = new Uint8Array(n * n);
  let pop = 0;
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      let k = 0;
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          if (!dx && !dy) continue;
          let xx = x + dx, yy = y + dy;
          if (wrap) {
            xx = (xx + n) % n;
            yy = (yy + n) % n;
          } else if (xx < 0 || yy < 0 || xx >= n || yy >= n) continue;
          k += cells[yy * n + xx];
        }
      const live = cells[y * n + x] ? k === 2 || k === 3 : k === 3;
      if (live) {
        out[y * n + x] = 1;
        pop++;
      }
    }
  return {n, cells: out, gen: s.gen + 1, pop};
}

/** The board as text rows ('#' = alive), for drawing a row's runs of live cells at once. */
export function lifeRows(s: LifeState): string[] {
  const rows: string[] = [];
  for (let y = 0; y < s.n; y++) {
    let r = '';
    for (let x = 0; x < s.n; x++) r += s.cells[y * s.n + x] ? '#' : '.';
    rows.push(r);
  }
  return rows;
}
