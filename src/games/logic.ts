/**
 * Conway's Game of Life, kept apart from drawing so it can be tested on a computer.
 * The board is w x h cells (1 byte each) and wraps round at the edges (a torus).
 */

export type Rng = () => number;
export type LifeState = {w: number; h: number; cells: Uint8Array; gen: number; pop: number};

/** The most cells a board may have. Memory is not the limit (one byte a cell); drawing is: every
 *  run of live cells in a row is one view, and the e-ink tablet must lay them all out each step. */
export const MAX_CELLS = 20000;

const count = (c: Uint8Array) => c.reduce((a, b) => a + b, 0);

export function lifeEmpty(w: number, h: number): LifeState {
  return {w, h, cells: new Uint8Array(w * h), gen: 0, pop: 0};
}

export function lifeRandom(w: number, h: number, rng: Rng = Math.random, density = 0.3): LifeState {
  const cells = new Uint8Array(w * h);
  for (let i = 0; i < cells.length; i++) cells[i] = rng() < density ? 1 : 0;
  return {w, h, cells, gen: 0, pop: count(cells)};
}

/** The same cells on a board of another size, kept from the top-left corner. */
export function lifeResize(s: LifeState, w: number, h: number): LifeState {
  const cells = new Uint8Array(w * h);
  for (let y = 0; y < Math.min(h, s.h); y++) for (let x = 0; x < Math.min(w, s.w); x++) cells[y * w + x] = s.cells[y * s.w + x];
  return {w, h, cells, gen: s.gen, pop: count(cells)};
}

/** Set (alive = true) or clear cells along a straight line between two cells: one stroke of the pen. */
export function lifePaint(s: LifeState, x0: number, y0: number, x1: number, y1: number, alive: boolean): LifeState {
  const cells = s.cells.slice();
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  for (let k = 0; k <= n; k++) {
    const x = Math.round(x0 + ((x1 - x0) * k) / n), y = Math.round(y0 + ((y1 - y0) * k) / n);
    if (x >= 0 && y >= 0 && x < s.w && y < s.h) cells[y * s.w + x] = alive ? 1 : 0;
  }
  return {...s, cells, pop: count(cells)};
}

/** One generation. */
export function lifeStep(s: LifeState): LifeState {
  const {w, h, cells} = s;
  const out = new Uint8Array(w * h);
  let pop = 0;
  for (let y = 0; y < h; y++) {
    const up = ((y + h - 1) % h) * w, mid = y * w, dn = ((y + 1) % h) * w;
    for (let x = 0; x < w; x++) {
      const l = (x + w - 1) % w, r = (x + 1) % w;
      const k = cells[up + l] + cells[up + x] + cells[up + r] + cells[mid + l] + cells[mid + r] + cells[dn + l] + cells[dn + x] + cells[dn + r];
      if (cells[mid + x] ? k === 2 || k === 3 : k === 3) {
        out[mid + x] = 1;
        pop++;
      }
    }
  }
  return {w, h, cells: out, gen: s.gen + 1, pop};
}

/** Row y as text ('#' = alive): a drawn row repaints only when its text changes. */
export function lifeRow(s: LifeState, y: number): string {
  let r = '';
  for (let x = 0; x < s.w; x++) r += s.cells[y * s.w + x] ? '#' : '.';
  return r;
}

/** Board sizes, as cells across the screen: only those whose board stays within MAX_CELLS. */
export function lifeSizes(widthPx: number, heightPx: number, across = [30, 45, 60, 90, 120]): {cols: number; rows: number; cell: number}[] {
  return across
    .map(cols => {
      const cell = widthPx / cols;
      return {cols, rows: Math.floor(heightPx / cell), cell};
    })
    .filter(s => s.rows > 0 && s.cols * s.rows <= MAX_CELLS);
}
