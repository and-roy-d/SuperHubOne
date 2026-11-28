/**
 * Pixel icons you draw yourself: 20 x 20 cells, kept in the settings file as text
 * ("px:" and 100 hex digits, one bit a cell, row by row), and drawn as views. No image file is
 * needed, so nothing has to be written in a binary format.
 */
import React, {useMemo, useRef, useState} from 'react';
import {PanResponder, Text, TouchableOpacity, View} from 'react-native';

export const PX = 20;
export const isPixelIcon = (icon?: string): icon is string => !!icon && icon.startsWith('px:') && icon.length === 3 + (PX * PX) / 4;

export function pxDecode(icon?: string): Uint8Array {
  const out = new Uint8Array(PX * PX);
  if (!isPixelIcon(icon)) return out;
  for (let k = 0; k < (PX * PX) / 4; k++) {
    const v = parseInt(icon[3 + k], 16) || 0;
    for (let b = 0; b < 4; b++) out[k * 4 + b] = (v >> (3 - b)) & 1;
  }
  return out;
}

export function pxEncode(cells: Uint8Array): string {
  let s = 'px:';
  for (let k = 0; k < (PX * PX) / 4; k++) s += ((cells[k * 4] << 3) | (cells[k * 4 + 1] << 2) | (cells[k * 4 + 2] << 1) | cells[k * 4 + 3]).toString(16);
  return s;
}

/** A pixel icon at `size` (screen units): one view per run of dark cells in a row. */
export function PixelIcon({icon, size, color = '#222222'}: {icon: string; size: number; color?: string}) {
  const cells = useMemo(() => pxDecode(icon), [icon]);
  const c = size / PX;
  const out: React.ReactNode[] = [];
  for (let y = 0; y < PX; y++) {
    let x = 0;
    while (x < PX) {
      if (!cells[y * PX + x]) {
        x++;
        continue;
      }
      let k = x;
      while (k < PX && cells[y * PX + k]) k++;
      out.push(<View key={`${y}-${x}`} style={{position: 'absolute', left: x * c, top: y * c, width: (k - x) * c + 0.3, height: c + 0.3, backgroundColor: color}} />);
      x = k;
    }
  }
  return <View style={{width: size, height: size}}>{out}</View>;
}

/** Draw a pixel icon with the pen or a finger. A stroke that starts on a dark cell erases. */
export function PixelIconEditor({icon, onSave, onCancel}: {icon?: string; onSave: (icon: string) => void; onCancel: () => void}) {
  const [cells, setCells] = useState<Uint8Array>(() => pxDecode(icon));
  const [box, setBox] = useState(0);
  const st = useRef({mode: 1, last: null as null | {x: number; y: number}, box: 0, cells});
  st.current.box = box;
  st.current.cells = cells;
  const pan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: e => paint(e.nativeEvent, true),
        onPanResponderMove: e => paint(e.nativeEvent, false),
        onPanResponderRelease: () => void (st.current.last = null),
      }),
    [], // eslint-disable-line react-hooks/exhaustive-deps
  );
  function paint(ev: any, first: boolean) {
    const c = st.current.box / PX;
    if (!c) return;
    const x = Math.floor(ev.locationX / c), y = Math.floor(ev.locationY / c);
    if (x < 0 || y < 0 || x >= PX || y >= PX) return;
    if (first) st.current.mode = st.current.cells[y * PX + x] ? 0 : 1;
    const from = st.current.last ?? {x, y};
    st.current.last = {x, y};
    setCells(p => {
      const n = p.slice();
      const steps = Math.max(Math.abs(x - from.x), Math.abs(y - from.y), 1);
      for (let k = 0; k <= steps; k++) n[Math.round(from.y + ((y - from.y) * k) / steps) * PX + Math.round(from.x + ((x - from.x) * k) / steps)] = st.current.mode;
      return n;
    });
  }
  const code = pxEncode(cells);
  const b = (label: string, onPress: () => void, primary = false) => (
    <TouchableOpacity onPress={onPress} style={{paddingHorizontal: 22, minHeight: 60, justifyContent: 'center', borderWidth: 2, borderColor: '#000000', borderRadius: 14, marginRight: 12, marginBottom: 12, backgroundColor: primary ? '#000000' : '#ffffff'}}>
      <Text style={{fontSize: 22, fontWeight: '700', color: primary ? '#ffffff' : '#000000'}}>{label}</Text>
    </TouchableOpacity>
  );
  return (
    <View style={{flex: 1, backgroundColor: '#ffffff', padding: 24}}>
      <Text style={{fontSize: 30, fontWeight: '700', color: '#000000'}}>Draw a pixel icon</Text>
      <Text style={{fontSize: 18, color: '#666666', marginTop: 6, marginBottom: 14}}>20 × 20 cells. Draw with the pen or a finger; a stroke that starts on a dark cell erases.</Text>
      <View style={{flexDirection: 'row', flexWrap: 'wrap'}}>
        {b('Save', () => onSave(code), true)}
        {b('Clear', () => setCells(new Uint8Array(PX * PX)))}
        {b('Invert', () => setCells(p => p.map(v => 1 - v)))}
        {b('Cancel', onCancel)}
      </View>
      <View style={{flex: 1, flexDirection: 'row', alignItems: 'flex-start'}} onLayout={e => setBox(Math.floor(Math.min(e.nativeEvent.layout.width - 200, e.nativeEvent.layout.height)))}>
        {box > 0 && (
          <>
            <View {...pan.panHandlers} style={{width: box, height: box, borderWidth: 2, borderColor: '#000000'}}>
              <View pointerEvents="none" style={{position: 'absolute', left: 0, top: 0}}>
                {/* faint grid, then the cells */}
                {Array.from({length: PX - 1}, (_, i) => (
                  <React.Fragment key={i}>
                    <View style={{position: 'absolute', left: ((i + 1) * box) / PX, top: 0, width: 1, height: box, backgroundColor: '#dddddd'}} />
                    <View style={{position: 'absolute', top: ((i + 1) * box) / PX, left: 0, height: 1, width: box, backgroundColor: '#dddddd'}} />
                  </React.Fragment>
                ))}
                <PixelIcon icon={code} size={box} color="#000000" />
              </View>
            </View>
            <View style={{marginLeft: 24, alignItems: 'center'}}>
              <Text style={{fontSize: 16, color: '#666666', marginBottom: 8}}>Actual size</Text>
              <View style={{padding: 10, borderWidth: 1, borderColor: '#cccccc'}}>
                <PixelIcon icon={code} size={60} />
              </View>
            </View>
          </>
        )}
      </View>
    </View>
  );
}
