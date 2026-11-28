/**
 * Weekly notes: a small dot beside each week row of the calendar.
 *
 * The weekly-notes folder holds notes whose names start with a date, as the Supernote names new
 * notes (YYYYMMDD_HHMMSS.note). Each note belongs to the Monday-to-Sunday week of that date.
 * A filled dot = that week has a note; a hollow dot = it has none.
 * Tapping a filled dot opens the week's note; if the week has more than one, the earliest one.
 * Tapping a hollow dot makes that week's note: named <Monday YYYYMMDD>_Week<NN>, on the weekly template.
 */
import {useCallback, useEffect, useMemo, useState} from 'react';
import {NativeModules} from 'react-native';

import {createNote, openFile} from './open';

const {DashboardNative} = NativeModules;

const p2 = (n: number) => String(n).padStart(2, '0');

export const DEFAULT_WEEKLY_ROOT = '/storage/emulated/0/Note/Work/Weekly notes';
/** The page a new weekly note starts on: the four-panel matrix the weekly notes already use. */
export const DEFAULT_WEEKLY_TEMPLATE = '/storage/emulated/0/MyStyle/To Do List 2 Matrix A5X2.png';

/** ISO 8601 week number (weeks start on Monday; week 1 holds the year's first Thursday). */
export function isoWeekOf(d: Date): number {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  t.setUTCDate(t.getUTCDate() + 4 - (t.getUTCDay() || 7));
  const y0 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  return Math.ceil(((t.getTime() - y0.getTime()) / 86400000 + 1) / 7);
}

/** A weekly note's name: the week's Monday as YYYYMMDD, then _Week and the ISO week number. */
export function weekNoteName(anyDay: Date): string {
  const mon = new Date(anyDay.getFullYear(), anyDay.getMonth(), anyDay.getDate() - ((anyDay.getDay() + 6) % 7));
  return `${mon.getFullYear()}${p2(mon.getMonth() + 1)}${p2(mon.getDate())}_Week${p2(isoWeekOf(mon))}`;
}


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
export function useWeekNotes(root: string | null, nonce: number, template: string = DEFAULT_WEEKLY_TEMPLATE) {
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
      else void createNote(root, template, false, weekNoteName(monday));
    },
    [root, notes, template],
  );
  return useMemo(() => (root ? {notes, onWeek} : null), [root, notes, onWeek]);
}

export type Weekly = {notes: WeekNotes; onWeek: (monday: Date) => void};

/** The Monday of a calendar row, from any day in it. */
export function rowMonday(y: number, m: number, d: number, col: number): Date {
  return new Date(y, m, d - col);
}
