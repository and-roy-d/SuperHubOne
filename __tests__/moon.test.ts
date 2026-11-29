jest.mock('../src/looks/drawn', () => ({at: () => ({})}));
import {moonAge, moonLit, moonPixels} from '../src/ready/moon';

test('known phases', () => {
  // full moon 25 January 2024 17:54 UTC; new moon 10 February 2024 22:59 UTC
  expect(moonLit(new Date(Date.UTC(2024, 0, 25, 17, 54)))).toBeGreaterThan(0.97);
  expect(moonLit(new Date(Date.UTC(2024, 1, 10, 22, 59)))).toBeLessThan(0.03);
  // first quarter 17 January 2024: about half lit, waxing (lit on the right)
  const d = new Date(Date.UTC(2024, 0, 18, 3, 53));
  expect(moonLit(d)).toBeGreaterThan(0.4);
  expect(moonLit(d)).toBeLessThan(0.6);
  expect(moonAge(d)).toBeLessThan(14.8);
  const mid = moonPixels(d)[6];
  expect(mid.slice(8, 12)).toMatch(/^#+$/); // waxing: lit on the right
  expect(mid.slice(1, 5)).toMatch(/^-+$/);
  // waning gibbous (28 November 2026): lit on the left, a shadow on the right
  const wg = moonPixels(new Date(2026, 10, 28, 18))[6];
  expect(wg.slice(1, 8)).toMatch(/^#+$/);
  expect(wg.slice(10, 12)).toMatch(/-/);
});
