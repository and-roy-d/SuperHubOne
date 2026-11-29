/**
 * Renders Ready's home screen (Manta size) with sample data and writes its layout to
 * tools/preview/out/layout.json; tools/preview/paint.py turns that into docs/img/ready-current.png.
 * Run:  PREVIEW=1 npx jest tools/preview && python3 tools/preview/paint.py
 * (Skipped in a normal test run.)
 */
const run = process.env.PREVIEW ? test : test.skip;
const path = require('path');
const fs = require('fs');

jest.mock('sn-plugin-lib', () => ({
  PluginManager: {getPluginDirPath: async () => '/c/'},
  PluginFileAPI: {getNoteTotalPageNum: async () => 1, generateNotePng: async () => true},
  PluginCommAPI: {},
  NativeUIUtils: {},
}));

const OUT = path.join(__dirname, 'out');
const now = Date.now();
const RECENT = [
  ['/storage/emulated/0/Note/Work/Weekly notes/20261123_Week48.note', 40],
  ['/storage/emulated/0/Note/Work/Lab Notebook/20261118_094216-CooldownB16.note', 180],
  ['/storage/emulated/0/Note/Work/Myriad meeting/20260604_100225.note', 60 * 26],
  ['/storage/emulated/0/Note/Work/Lab Notebook/Tomo-notes.note', 60 * 50],
  ['/storage/emulated/0/Note/Work/RIXS meeting/20260416_120554.note', 60 * 24 * 4],
];

run('render Ready', async () => {
  const React = require('react');
  const TR = require('react-test-renderer');
  const {act} = TR;
  const RN = require('react-native');
  RN.NativeModules.DashboardNative = {
    listDir: async () => [],
    readTextFile: async () => '',
    writeFile: async () => {},
    getBattery: async () => ({level: 72, charging: false}),
    getStorage: async () => ({}),
    fileExists: async () => true,
    pruneMatching: async () => {},
    getFileInfo: async p => ({mtime: now - 60000 * (RECENT.find(r => r[0] === p)?.[1] ?? 1)}),
    readRecent: async () => RECENT.map(r => r[0]),
  };
  const home = require('../../src/home');
  jest.spyOn(home, 'useRecentThumbs').mockImplementation(() => RECENT.map(([p, min]) => ({path: p, mtime: now - min * 60000})));
  const {DrawnHome} = require('../../src/looks/drawn');
  const {pxEncode} = require('../../src/pixicon');
  const items = [
    {kind: 'folder', label: 'Files', glyph: '+', icon: 'files', path: '/x'},
    {kind: 'folder', label: 'Lab Notebook', glyph: '+', icon: 'brain', path: '/x'},
    {kind: 'app', label: 'To-do', glyph: '+', icon: 'todo', component: 'x'},
    {kind: 'app', label: 'Calendar', glyph: '+', icon: 'calendar', component: 'x'},
    {kind: 'create', label: 'New note', glyph: '+', icon: 'newnote', folder: '/x'},
  ];
  void pxEncode;
  let r;
  await act(async () => {
    r = TR.create(
      React.createElement(DrawnHome, {
        look: 'ready', nomad: false, items, hour24: true, recent: true, nonce: 1, rows: 1,
        onBlock: () => {}, onNewNote: () => {}, onLife: () => {}, onList: () => {},
        title: '**** AVIRUP ROY ****',
        weekly: {notes: process.env.PREVIEW_NO_NOTE ? {'2026-11-02': '/a', '2026-11-16': '/b'} : {'2026-11-02': '/a', '2026-11-16': '/b', '2026-11-23': RECENT[0][0]}, onWeek: () => {}},
      }),
    );
  });
  const v = r.root.findAll(n => n.props && n.props.onLayout)[0];
  await act(async () => v.props.onLayout({nativeEvent: {layout: {width: 1404, height: 1872}}}));
  await act(async () => new Promise(res => setTimeout(res, 150)));

  const flat = st => RN.StyleSheet.flatten(st) || {};
  const out = [];
  const walk = (node, pbox) => {
    if (!node || typeof node === 'string') return;
    if (Array.isArray(node)) return node.forEach(n => walk(n, pbox));
    let s = {...flat(node.props.style)};
    if (s.left === undefined && pbox) {
      const num = (v, d) => (typeof v === 'number' ? v : d); // '100%' and the like: the parent's size
      const w = num(s.width, pbox.width), h = num(s.height, pbox.height);
      s = {...s, left: pbox.left + (pbox.width - w) / 2, top: pbox.top + (pbox.height - h) / 2, width: w, height: h};
      if (node.type === 'Text') s = {...s, left: pbox.left, top: pbox.top, width: pbox.width};
    }
    if (node.type === 'Text') {
      const txt = [];
      const col = n => (typeof n === 'string' ? txt.push(n) : n && n.children && n.children.forEach(col));
      (node.children || []).forEach(col);
      out.push({t: 'text', s, text: txt.join('')});
      return;
    }
    const src = node.props.source && (node.props.source.testUri || node.props.source.uri);
    out.push({t: node.type, s, src});
    (node.children || []).forEach(n => walk(n, s.left !== undefined ? s : pbox));
  };
  walk(r.toJSON());
  fs.mkdirSync(OUT, {recursive: true});
  fs.writeFileSync(path.join(OUT, 'layout.json'), JSON.stringify({date: new Date().toISOString(), items: out}));
  r.unmount();
}, 30000);
