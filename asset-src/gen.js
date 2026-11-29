// SuperHubOne artwork generator. Runs in headless Chromium (see build-assets.sh), draws every picture the
// four drawn looks need plus the settings-gallery previews, and prints them as JSON {path: dataURL} into
// <pre id="out"> for build-assets.sh to write out. Positions come from spec.js; shapes from shapes.js.
const OUT = {};
const SC = {manta: 1920 / 600, nomad: 1404 / 600}; // artwork pixels per page unit
const LOOK_IDS = ['orbit', 'interface', 'lattice', 'ready'];

function canvas(w, h) {
  const cv = document.createElement('canvas');
  cv.width = Math.round(w);
  cv.height = Math.round(h);
  return [cv, cv.getContext('2d')];
}
function save(path, cv) {
  OUT[path] = cv.toDataURL('image/png');
}
const fnt = (family, size) => `${size}px "${family}"`;

// ---------------------------------------------------------------- fixed artwork, one per look and tablet
function ringTicks(c, cx, cy, r, ink) {
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2 - Math.PI / 2, len = i % 5 ? 4 : 9;
    line(c, cx + Math.cos(a) * r, cy + Math.sin(a) * r, cx + Math.cos(a) * (r - len), cy + Math.sin(a) * (r - len), ink, i % 5 ? 0.6 : 1.2);
  }
  c.lineWidth = 0.8; c.strokeStyle = ink; c.beginPath(); c.arc(cx, cy, r + 8, 0, 7); c.stroke();
}

const STATIC = {
  orbit(c, M) {
    const S = SPEC.orbit, ink = S.ink, D = M ? S.manta : S.nomad;
    c.fillStyle = S.bg; c.fillRect(0, 0, 600, 800);
    S.ctrls.forEach(([k, x, y]) => ctrl(c, k === 'fold' ? 'chev' : k, x, y, ink, 1.2));
    ringTicks(c, D.dial.cx, D.dial.cy, D.dial.r, ink);
    if (M) line(c, 290, 88, 575, 88, ink, 0.6); else line(c, 300, 180, 575, 180, ink, 0.6);
    S.buttons.manta.pos.forEach(([cx, cy]) => {
      const r = 36; c.strokeStyle = ink; c.lineWidth = 1; c.beginPath(); c.arc(cx, cy, r, 0, 7); c.stroke();
      for (let k = 0; k < 4; k++) { const a = (k * Math.PI) / 2; line(c, cx + Math.cos(a) * (r + 3), cy + Math.sin(a) * (r + 3), cx + Math.cos(a) * (r + 8), cy + Math.sin(a) * (r + 8), ink, 1); }
      c.lineWidth = 2.6; c.strokeStyle = ink; c.beginPath(); c.arc(cx, cy, r, -Math.PI * 0.78, -Math.PI * 0.56); c.stroke();
    });
  },
  interface(c, M) {
    const S = SPEC.interface, ink = S.ink;
    c.fillStyle = S.bg; c.fillRect(0, 0, 600, 800);
    c.fillStyle = '#cfd1d3'; for (let y = 10; y < 800; y += 20) for (let x = 10; x < 600; x += 20) c.fillRect(x - 0.6, y - 0.6, 1.2, 1.2);
    txt(c, 'SUPERHUBONE // HOME', 300, 33, fnt('Oxanium-SemiBold', 12), '#333', 'center', 4);
    S.ctrls.forEach(([k, x, y]) => ctrl(c, k === 'fold' ? 'chev' : k, x, y, ink, 1.3));
    poly(c, cham(20, 52, 560, 204, 20), true); c.fillStyle = '#f7f8f8'; c.fill(); c.strokeStyle = ink; c.lineWidth = 1.2; c.stroke();
    poly(c, cham(27, 59, 546, 190, 16), true); c.strokeStyle = '#8c8f93'; c.lineWidth = 0.6; c.stroke();
    if (M) line(c, 328, 78, 328, 232, '#8c8f93', 0.6);
    else {
      line(c, 380, 80, 380, 228, '#8c8f93', 0.6);
      txt(c, 'WEEK', 400, 100, fnt('IBMPlexMono-Medium', 11), '#555', 'left', 3);
      txt(c, 'POWER', 400, 182, fnt('IBMPlexMono-Medium', 11), '#555', 'left', 3);
    }
    S.buttons.manta.pos.forEach(([cx, cy], i) => {
      const w = 88, x = cx - w / 2, y = cy - w / 2;
      poly(c, cham(x, y, w, w, 14), true); c.fillStyle = '#f7f8f8'; c.fill(); c.lineWidth = 1.1; c.strokeStyle = ink; c.stroke();
      txt(c, String(i + 1).padStart(2, '0'), x + 9, y + 17, fnt('IBMPlexMono-Medium', 10), '#555');
    });
  },
  lattice(c, M) {
    const S = SPEC.lattice, ink = S.ink;
    c.fillStyle = S.bg; c.fillRect(0, 0, 600, 800);
    S.ctrls.forEach(([k, x, y]) => { poly(c, hexPts(x, y, 15), true); c.strokeStyle = ink; c.lineWidth = 1; c.stroke(); ctrl(c, k === 'fold' ? 'chev' : k, x, y, ink, 1.2); });
    const shape = pts => { poly(c, pts, true); c.fillStyle = '#ffffff'; c.fill(); c.strokeStyle = ink; c.lineWidth = 1.8; c.lineJoin = 'miter'; c.stroke(); };
    shape([60, 58, 540, 58, 578, 145, 540, 232, 60, 232, 22, 145]);
    S.buttons.manta.pos.forEach(([cx, cy]) => shape(hexPts(cx, cy, 58)));
  },
  ready(c, M) {
    const S = SPEC.ready, fg = S.ink, mid = S.mid, P = S.font;
    c.fillStyle = S.screen; c.fillRect(0, 0, 600, 800); // the whole display is the screen: no grey frame
    // the title line (**** <your title> ****) is drawn by the plugin, from the Ready title setting
    // (no READY. above the clock: the one at the bottom of the listing opens the Game of Life)
    S.ctrls.forEach(([k, x, y]) => ctrl(c, k === 'fold' ? 'chev' : k, x, y, fg, 2));
    // the calendar's weekday row, on both tablets (the battery is the listing's last line, not up here)
    txt(c, 'MO TU WE TH FR SA SU', 318, 152, fnt(P, 12), mid);
    // no button frames here: the plugin draws them, one row of five at a time (see readyLayout in drawn.tsx)
  },
};

function backgrounds() {
  for (const id of LOOK_IDS)
    for (const dev of ['manta', 'nomad']) {
      const s = SC[dev], [cv, c] = canvas(600 * s, 800 * s);
      c.scale(s, s);
      STATIC[id](c, dev === 'manta');
      save(`looks/${id}/bg-${dev}.png`, cv);
    }
}

// ---------------------------------------------------------------- the 48 icons in each look's style
function icons() {
  const names = Object.keys(G).sort();
  for (const n of names) {
    let [cv, c] = canvas(128, 128);
    glyph(c, n, 64, 64, 128, {lw: 1.3 * (128 / 34), col: SPEC.orbit.ink, nodes: 1.5 * (128 / 34)});
    save(`looks/orbit/icons/${n}.png`, cv);
    [cv, c] = canvas(128, 128);
    glyph(c, n, 64, 64, 128, {lw: 1.6 * (128 / 40), col: SPEC.interface.ink, chamfer: true, cap: 'square', join: 'miter'});
    save(`looks/interface/icons/${n}.png`, cv);
    [cv, c] = canvas(128, 128);
    glyph(c, n, 64, 64, 128, {lw: 1.9 * (128 / 36), col: SPEC.lattice.ink, hex: true, join: 'miter'});
    save(`looks/lattice/icons/${n}.png`, cv);
    [cv, c] = canvas(160, 160);
    pixel(c, n, 80, 80, 160, 20, SPEC.ready.ink, 1.0);
    save(`looks/ready/icons/${n}.png`, cv);
  }
}

// ---------------------------------------------------------------- small live parts
const K = 3.2; // part pixels per page unit (Manta sharpness)
function part(path, wU, hU, draw) {
  const [cv, c] = canvas(Math.ceil(wU * K), Math.ceil(hU * K));
  c.scale(K, K);
  draw(c);
  save(path, cv);
}
function parts() {
  // Orbit: the battery arc around the dial, one picture per 5 %
  for (const [set, r] of [['m', 94], ['n', 110]]) {
    const box = 2 * (r + 6), cx = box / 2, ink = SPEC.orbit.ink;
    for (let lv = 0; lv <= 100; lv += 5)
      part(`looks/orbit/arc-${set}-${String(lv).padStart(3, '0')}.png`, box, box, c => {
        const a0 = -Math.PI / 2, a1 = a0 + (lv / 100) * Math.PI * 2;
        if (lv > 0) { c.strokeStyle = ink; c.lineWidth = 3; c.beginPath(); c.arc(cx, cx, r, a0, a1); c.stroke(); }
        if (lv < 100) { c.setLineDash([2, 3]); c.strokeStyle = '#8a8a8a'; c.lineWidth = 1; c.beginPath(); c.arc(cx, cx, r, a1, a0 + Math.PI * 2); c.stroke(); c.setLineDash([]); }
        c.fillStyle = ink; c.beginPath(); c.arc(cx + Math.cos(a1) * r, cx + Math.sin(a1) * r, 4, 0, 7); c.fill();
      });
  }
  // Interface: battery segments, today's marker, recent-page frames
  const ink5 = SPEC.interface.ink;
  part('looks/interface/seg-on.png', 14, 17, c => { poly(c, cham(0.5, 0.5, 13, 16, 3), true); c.fillStyle = ink5; c.fill(); });
  part('looks/interface/seg-off.png', 14, 17, c => { poly(c, cham(0.5, 0.5, 13, 16, 3), true); c.strokeStyle = ink5; c.lineWidth = 1; c.stroke(); });
  part('looks/interface/today.png', 22, 21, c => { poly(c, cham(0.5, 0.5, 21, 20, 3), true); c.fillStyle = ink5; c.fill(); });
  const frameI = (w, h) => c => { poly(c, cham(0.5, 0.5, w, h, 10), true); c.fillStyle = '#fbfbfb'; c.fill(); c.strokeStyle = ink5; c.lineWidth = 1; c.stroke(); };
  part('looks/interface/frame.png', 97, 113, frameI(96, 112));
  // Lattice: battery hexagons, today's hexagon, recent-page frames, the heading bullet
  const ink6 = SPEC.lattice.ink;
  part('looks/lattice/hex-on.png', 16, 16, c => { poly(c, hexPts(8, 8, 7), true); c.fillStyle = ink6; c.fill(); });
  part('looks/lattice/hex-off.png', 16, 16, c => { poly(c, hexPts(8, 8, 7), true); c.strokeStyle = ink6; c.lineWidth = 1; c.stroke(); });
  part('looks/lattice/today.png', 28, 28, c => { poly(c, hexPts(14, 14, 12.2), true); c.strokeStyle = ink6; c.lineWidth = 1.6; c.stroke(); });
  part('looks/lattice/frame.png', 98, 152, c => { const x = 1, y = 1, w = 96, h = 150; poly(c, [x, y, x + w - 12, y, x + w, y + 12, x + w, y + h, x + 12, y + h, x, y + h - 12], true); c.fillStyle = '#fff'; c.fill(); c.strokeStyle = ink6; c.lineWidth = 1.3; c.stroke(); });
}

// ---------------------------------------------------------------- previews for the settings gallery
function previews() {
  const P = 720 / 600; // preview pixels per page unit
  const byN = {orbit: 4, interface: 5, lattice: '6o', ready: '7i'};
  for (const [id, n] of Object.entries(byN)) {
    const L = LOOKS.find(l => l.n === n);
    for (const dev of ['manta', 'nomad']) {
      const [cv, c] = canvas(720, 960);
      c.scale(P, P);
      L.draw(c, 600, 800, dev === 'manta');
      save(`previews/${id}-${dev}.png`, cv);
    }
  }
  for (const [id, fn] of [['pencil', pencilNomad], ['minimal', minimalNomad]]) {
    const [cv, c] = canvas(720, 960);
    c.scale(720 / 702, 960 / 936);
    fn(c);
    save(`previews/${id}-nomad.png`, cv);
  }
}

async function run() {
  await Promise.all([...document.fonts].map(f => f.load().catch(() => {})));
  await document.fonts.ready;
  await loadImgs();
  backgrounds();
  icons();
  parts();
  previews();
  OUT['spec.json'] = JSON.stringify(SPEC);
  document.getElementById('out').textContent = JSON.stringify(OUT);
}
run();
