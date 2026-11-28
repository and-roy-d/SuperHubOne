import {lifeEmpty, lifePaint, lifeResize, lifeRow, lifeSizes, lifeStep, MAX_CELLS} from '../src/games/logic';

const from = (rows: string[]) => {
  let s = lifeEmpty(rows[0].length, rows.length);
  rows.forEach((r, y) => [...r].forEach((c, x) => c === '#' && (s = lifePaint(s, x, y, x, y, true))));
  return s;
};
const all = (s: ReturnType<typeof lifeEmpty>) => Array.from({length: s.h}, (_, y) => lifeRow(s, y));

describe('life', () => {
  test('a blinker flips and flips back; a block stays', () => {
    const b = from(['.....', '..#..', '..#..', '..#..', '.....']);
    expect(all(lifeStep(b))).toEqual(['.....', '.....', '.###.', '.....', '.....']);
    expect(all(lifeStep(lifeStep(b)))).toEqual(all(b));
    const k = from(['....', '.##.', '.##.', '....']);
    expect(all(lifeStep(k))).toEqual(all(k));
  });
  test('a glider moves one cell down and right every 4 generations, on a wide board too', () => {
    let g = from(['.#........', '..#.......', '###.......', '..........', '..........', '..........']);
    for (let i = 0; i < 4; i++) g = lifeStep(g);
    expect(all(g).slice(0, 4)).toEqual(['..........', '..#.......', '...#......', '.###......']);
    expect(g.pop).toBe(5);
    expect(g.gen).toBe(4);
  });
  test('the board wraps round at the edges', () => {
    const b = from(['#....', '#....', '.....', '.....', '#....']); // a blinker across the top-bottom edge
    expect(all(lifeStep(b))[0]).toBe('##..#');
  });
  test('a pen stroke paints a line of cells and can erase it', () => {
    let s = lifePaint(lifeEmpty(10, 10), 0, 0, 9, 9, true);
    expect(s.pop).toBe(10);
    s = lifePaint(s, 0, 0, 4, 4, false);
    expect(s.pop).toBe(5);
    expect(lifePaint(s, -3, 20, -1, 30, true).pop).toBe(5); // off the board: nothing
  });
  test('resizing keeps the top-left cells', () => {
    const s = lifeResize(from(['##.', '.#.', '...']), 2, 4);
    expect(all(s)).toEqual(['##', '.#', '..', '..']);
  });
  test('board sizes fill the width and stay within the cell limit', () => {
    const sizes = lifeSizes(1404, 1700);
    expect(sizes.length).toBeGreaterThan(2);
    for (const z of sizes) {
      expect(z.cols * z.cell).toBeCloseTo(1404);
      expect(z.rows * z.cell).toBeLessThanOrEqual(1700);
      expect(z.cols * z.rows).toBeLessThanOrEqual(MAX_CELLS);
    }
  });
});
