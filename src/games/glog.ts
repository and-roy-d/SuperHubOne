/**
 * A short log of what the games see (touches, tick timing), written to
 * MyStyle/Plugins/SuperHubOne/games_log.txt so it can be read from a synced copy of MyStyle.
 * Kept small: the last 300 lines of this session, written at most every 3 seconds.
 */
import {NativeModules, TurboModuleRegistry} from 'react-native';

const {DashboardNative} = NativeModules;
const FILE = '/storage/emulated/0/MyStyle/Plugins/SuperHubOne/games_log.txt';
const lines: string[] = [];
let timer: ReturnType<typeof setTimeout> | null = null;
const t0 = Date.now();

export function glog(msg: string) {
  lines.push(`${((Date.now() - t0) / 1000).toFixed(2)}s ${msg}`);
  if (lines.length > 300) lines.splice(0, lines.length - 300);
  if (!timer)
    timer = setTimeout(() => {
      timer = null;
      DashboardNative?.writeFile?.(FILE, lines.join('\n') + '\n').catch(() => {});
    }, 3000);
}

/** Tick timing: logs the mean and worst gap between ticks every 20 ticks. */
export function tickMeter(name: string) {
  let last = 0, n = 0, sum = 0, worst = 0;
  return () => {
    const now = Date.now();
    if (last) {
      const dt = now - last;
      n++;
      sum += dt;
      worst = Math.max(worst, dt);
      if (n === 20) {
        glog(`${name} ticks: mean ${Math.round(sum / n)} ms, worst ${worst} ms`);
        n = sum = worst = 0;
      }
    }
    last = now;
  };
}

// Ask the plugin host to repaint the plugin view (the SDK's "Refresh plugin view").
const host: any = (() => {
  try {
    return TurboModuleRegistry.get('NativePluginManager') ?? NativeModules.NativePluginManager;
  } catch {
    return NativeModules.NativePluginManager;
  }
})();
export function repaint() {
  try {
    host?.invalidatePluginView?.();
  } catch {
    /* older host: nothing to do */
  }
}
