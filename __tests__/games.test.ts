import {DINO, dinoJump, dinoNew, dinoStep, pongNew, pongStep, PONG, snakeNew, snakeStep, snakeTurn} from '../src/games/logic';

const fixed = (v: number) => () => v;

describe('dino', () => {
  test('a jump goes up, comes down and lands', () => {
    let s = dinoJump(dinoNew(170));
    const ys: number[] = [];
    for (let i = 0; i < 12; i++) {
      s = dinoStep({...s, cacti: [], gap: 999});
      ys.push(s.y);
    }
    expect(Math.max(...ys)).toBeGreaterThanOrEqual(7); // clears the tallest cactus
    expect(s.y).toBe(0);
  });
  test('standing still into a cactus ends the run', () => {
    let s = dinoNew(170);
    let ticks = 0;
    while (s.alive && ticks < 200) {
      s = dinoStep(s, fixed(0.5));
      ticks++;
    }
    expect(s.alive).toBe(false);
  });
  test('jumping in time clears a cactus', () => {
    let s: ReturnType<typeof dinoNew> = {...dinoNew(170), cacti: [{x: 30, w: 4, h: 7}], gap: 9999};
    for (let i = 0; i < 40 && s.alive; i++) {
      const c = s.cacti[0];
      if (c && c.x - (DINO.dx + DINO.dw) <= 6 && c.x - (DINO.dx + DINO.dw) > 0) s = dinoJump(s);
      s = dinoStep(s);
    }
    expect(s.alive).toBe(true);
  });
});

describe('snake', () => {
  test('moves, cannot reverse, dies at the wall', () => {
    let s = snakeNew(10, fixed(0.99));
    s = snakeTurn(s, 'left'); // coiled at the start: any way is fine
    s = snakeStep(s, fixed(0.99));
    expect(s.body[0]).toEqual({x: 4, y: 5});
    s = snakeTurn(s, 'right'); // straight back once moving: ignored
    s = snakeStep(s, fixed(0.99));
    expect(s.body[0]).toEqual({x: 3, y: 5});
    s = snakeTurn(s, 'down');
    s = snakeStep(s, fixed(0.99));
    expect(s.body[0]).toEqual({x: 3, y: 6});
    for (let i = 0; i < 10; i++) s = snakeStep(s, fixed(0));
    expect(s.alive).toBe(false);
  });
  test('eats and grows', () => {
    let s = {...snakeNew(10, fixed(0)), food: {x: 6, y: 5}};
    s = snakeStep(s, fixed(0));
    expect(s.score).toBe(1);
    expect(s.body.length).toBe(4);
  });
});

describe('pong', () => {
  test('the computer side returns a straight ball; a missed ball scores', () => {
    let s = {...pongNew(true), vy: 0, by: 15, r: 12};
    for (let i = 0; i < 30; i++) s = pongStep(s, 0, null);
    expect(s.vx).toBe(-1); // bounced back from the right paddle
    let t = {...pongNew(false), vy: 0, by: 2, l: 20};
    for (let i = 0; i < 40; i++) t = pongStep(t, 0, null);
    expect(t.rs).toBe(1);
    expect(PONG.win).toBe(7);
  });
});

describe('life', () => {
  const {lifeNew, lifeStep, lifeRows} = require('../src/games/logic');
  const from = (rows: string[]) => {
    const n = rows.length;
    const s = lifeNew(n, 'RANDOM', () => 1); // empty
    rows.forEach((r: string, j: number) => [...r].forEach((c, i) => (s.cells[j * n + i] = c === '#' ? 1 : 0)));
    return s;
  };
  test('a blinker flips and flips back; a block stays', () => {
    const b = from(['.....', '..#..', '..#..', '..#..', '.....']);
    expect(lifeRows(lifeStep(b))).toEqual(['.....', '.....', '.###.', '.....', '.....']);
    expect(lifeRows(lifeStep(lifeStep(b)))).toEqual(lifeRows(b));
    const k = from(['....', '.##.', '.##.', '....']);
    expect(lifeRows(lifeStep(k))).toEqual(lifeRows(k));
  });
  test('a glider moves one cell down and right every 4 generations', () => {
    let g = from(['.#......', '..#.....', '###.....', '........', '........', '........', '........', '........']);
    for (let i = 0; i < 4; i++) g = lifeStep(g);
    expect(lifeRows(g).slice(0, 4)).toEqual(['........', '..#.....', '...#....', '.###....']);
    expect(g.pop).toBe(5);
  });
  test('the glider gun makes a glider within 30 generations and keeps going', () => {
    let s = lifeNew(40, 'GLIDER GUN');
    const p0 = s.pop;
    for (let i = 0; i < 30; i++) s = lifeStep(s, false);
    expect(s.pop).toBeGreaterThan(p0);
    for (let i = 0; i < 120; i++) s = lifeStep(s, false);
    expect(s.pop).toBeGreaterThan(p0);
  });
});
