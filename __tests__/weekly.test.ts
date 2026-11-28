jest.mock('../src/open', () => ({createNote: jest.fn(), openFile: jest.fn()}));
import {isoWeekOf, weekKey, weekNoteName} from '../src/weekly';

test('weekly note names: the Monday, then _Week and the ISO week', () => {
  expect(weekNoteName(new Date(2026, 10, 28))).toBe('20261123_Week48');
  expect(weekNoteName(new Date(2025, 6, 2))).toBe('20250630_Week27');
  expect(weekNoteName(new Date(2026, 0, 1))).toBe('20251229_Week01'); // Thursday: week 1 of 2026 starts in 2025
  expect(weekNoteName(new Date(2027, 0, 1))).toBe('20261228_Week53');
  expect(isoWeekOf(new Date(2026, 0, 5))).toBe(2);
  // a renamed note still belongs to its week
  expect(weekKey(new Date(2026, 10, 23))).toBe('2026-11-23');
});
