/** High scores, kept in the plugin's own folder (not synced, not in MyStyle). */
import {NativeModules} from 'react-native';

import {cacheDir} from '../paths';

const {DashboardNative} = NativeModules;

export type GameId = 'dino' | 'snake' | 'pong' | 'life';
let cache: Partial<Record<GameId, number>> | null = null;

async function file() {
  return (await cacheDir()) + 'hiscores.json';
}

export async function loadHi(): Promise<Partial<Record<GameId, number>>> {
  if (cache) return cache;
  try {
    cache = JSON.parse((await DashboardNative.readTextFile(await file())) || '{}') ?? {};
  } catch {
    cache = {};
  }
  return cache!;
}

/** Keep a score if it beats the best; returns the best. */
export async function saveHi(game: GameId, score: number): Promise<number> {
  const hi = await loadHi();
  if (score > (hi[game] ?? 0)) {
    hi[game] = score;
    DashboardNative.writeFile(await file(), JSON.stringify(hi)).catch(() => {});
  }
  return hi[game] ?? 0;
}
