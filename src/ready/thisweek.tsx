/**
 * THIS WEEK: a small picture of the last page of this week's weekly note, in a thin frame, beside
 * Ready's listing. Tap it to open the note. With no note yet this week, the frame says so and a tap
 * makes the note (the same as the calendar's hollow dot).
 * The picture is made once per change of the note (cached by its modified time).
 */
import React, {useEffect, useState} from 'react';
import {Image, Pressable, View} from 'react-native';

import {repaint} from '../games/glog';
import {mtimeOf, pagePreview} from '../home';
import {at, Geo, T} from '../looks/drawn';
import {weekKey, Weekly} from '../weekly';

export function ThisWeek({g, x, y, w, h, weekly, now, nonce, ink, mid, font}: {
  g: Geo; x: number; y: number; w: number; h: number; weekly: Weekly; now: Date; nonce: number; ink: string; mid: string; font: string;
}) {
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7));
  const path = weekly.notes[weekKey(monday)];
  const [png, setPng] = useState<string | undefined>(undefined);
  useEffect(() => {
    let live = true;
    setPng(undefined);
    if (path)
      (async () => {
        const p = await pagePreview(path, await mtimeOf(path));
        if (live && p) {
          setPng(p);
          repaint();
        }
      })();
    return () => {
      live = false;
    };
  }, [path, nonce]);
  const fy = y + 10; // the frame starts under the label
  return (
    <>
      <T g={g} x={x} y={y} font={font} size={10} color={ink} text="THIS WEEK" />
      <View style={[at(g, x, fy, w, h), {borderWidth: 2 * g.s, borderColor: ink, overflow: 'hidden', backgroundColor: '#ffffff'}]}>
        {png ? <Image source={{uri: 'file://' + png}} style={{width: '100%', height: '100%'}} resizeMode="cover" resizeMethod="resize" fadeDuration={0} /> : null}
      </View>
      {!path && (
        <>
          {['NO NOTE', 'TAP TO', 'MAKE'].map((t, i) => (
            <T g={g} key={t} x={x + w / 2} y={fy + h / 2 - 10 + i * 14} w={w} font={font} size={9} color={mid} align="center" text={t} />
          ))}
        </>
      )}
      <Pressable onPress={() => weekly.onWeek(monday)} style={at(g, x, y - 12, w, h + 22)} />
    </>
  );
}
