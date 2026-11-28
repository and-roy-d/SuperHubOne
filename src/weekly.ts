/**
 * Weekly notes: a small dot beside each week row of the calendar.
 *
 * The weekly-notes folder holds notes whose names start with a date, as the Supernote names new
 * notes (YYYYMMDD_HHMMSS.note). Each note belongs to the Monday-to-Sunday week of that date.
 * A filled dot = that week has a note; a hollow dot = it has none.
 * Tapping a filled dot opens the week's note; if the week has more than one, the earliest one.
 * Tapping a hollow dot opens the folder.
 */
import {useCallback, useEffect, useMemo, useState} from 'react';
import {NativeModules} from 'react-native';

import {openFile, openFolder} from './open';

const {DashboardNative} = NativeModules;

export const DEFAULT_WEEKLY_ROOT = '/storage/emulated/0/Note/Work/Weekly notes';

const p2 = (n: number) => String(n).padStart(2, '0');

/** The Monday of the week that holds d, as YYYY-MM-DD. */
export function weekKey(d: Date): string {
  const mon = new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7));
  return `${mon.getFullYear()}-${p2(mon.getMonth() + 1)}-${p2(mon.getDate())}`;
}

/** Week key -> path of that week's earliest dated note. */
export type WeekNotes = Record<string, string>;

export async function loadWeekNotes(root: string): Promise<WeekNotes> {
  const out: WeekNotes = {};
  const first: Record<string, string> = {};
  try {
    const list: any[] = (await DashboardNative.listDir(root)) ?? [];
    for (const e of list) {
      if (e.isDir || !/\.note$/i.test(e.name)) continue;
      const m = /^(\d{4})(\d{2})(\d{2})/.exec(e.name);
      if (!m) continue;
      const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
      if (d.getMonth() !== Number(m[2]) - 1) continue; // not a real date
      const k = weekKey(d);
      if (!first[k] || e.name < first[k]) {
        first[k] = e.name;
        out[k] = e.path ?? `${root}/${e.name}`;
      }
    }
  } catch {
    /* folder missing or unreadable: every dot stays hollow */
  }
  return out;
}

/** The weekly notes for the calendar, read again when nonce (refresh) or the folder changes.
 *  root null = the feature is off. */
export function useWeekNotes(root: string | null, nonce: number) {
  const [notes, setNotes] = useState<WeekNotes>({});
  useEffect(() => {
    let live = true;
    if (!root) setNotes({});
    else loadWeekNotes(root).then(n => live && setNotes(n));
    return () => {
      live = false;
    };
  }, [root, nonce]);
  const onWeek = useCallback(
    (monday: Date) => {
      if (!root) return;
      const path = notes[weekKey(monday)];
      if (path) void openFile(path, 0);
      else openFolder(root);
    },
    [root, notes],
  );
  return useMemo(() => (root ? {notes, onWeek} : null), [root, notes, onWeek]);
}

export type Weekly = {notes: WeekNotes; onWeek: (monday: Date) => void};

/** The Monday of a calendar row, from any day in it. */
export function rowMonday(y: number, m: number, d: number, col: number): Date {
  return new Date(y, m, d - col);
}
