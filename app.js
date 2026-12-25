'use strict';
/* =========================================================
   image — 브라우저 이미지 편집 / 그래픽 디자인 도구
   레퍼런스: Figma(레이어·속성 패널), Photoshop(이미지/캔버스 크기, 자르기, 보정),
            Illustrator(도형·선·정렬)
   ========================================================= */

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const uid = () => Math.random().toString(36).slice(2, 10);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const DEG = Math.PI / 180;
const r1 = v => Math.round(v * 10) / 10;
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/* ---------------- constants ---------------- */
const FONTS = [
  ['Pretendard', "'Pretendard', system-ui, sans-serif"],
  ['Inter', "'Inter', sans-serif"],
  ['Noto Serif KR', "'Noto Serif KR', serif"],
  ['Black Han Sans', "'Black Han Sans', sans-serif"],
  ['Playfair Display', "'Playfair Display', serif"],
  ['JetBrains Mono', "'JetBrains Mono', monospace"],
  ['Arial', 'Arial, sans-serif'],
  ['Georgia', 'Georgia, serif'],
];
const fontStack = n => (FONTS.find(f => f[0] === n) || FONTS[0])[1];
const WEIGHTS = [['300', 'Light'], ['400', 'Regular'], ['500', 'Medium'], ['600', 'SemiBold'], ['700', 'Bold'], ['900', 'Black']];


const BLENDS = [['source-over', '표준'], ['multiply', '곱하기'], ['screen', '스크린'], ['overlay', '오버레이'], ['darken', '어둡게'], ['lighten', '밝게'],
  ['color-dodge', '색상 닷지'], ['color-burn', '색상 번'], ['hard-light', '하드 라이트'], ['soft-light', '소프트 라이트'], ['difference', '차이'],
  ['exclusion', '제외'], ['hue', '색조'], ['saturation', '채도'], ['color', '색상'], ['luminosity', '광도']];

const TYPE_NAME = { frame: '프레임', rect: '사각형', ellipse: '원', line: '선', path: '브러시', text: '텍스트', image: '이미지' };

const TOOL_INFO = {
  select: ['이동 · 선택', '드래그: 이동 · Shift: 축 고정 · Alt+드래그: 복제 · 더블클릭: 텍스트 편집'],
  hand: ['손', '드래그로 화면 이동 · 어디서든 Space 누른 채 드래그'],
  crop: ['자르기', '드래그로 영역 지정 · 핸들로 조절 · Enter 적용 · Esc 취소'],
  frame: ['프레임', '드래그로 그리기 · 프레임 안에 그리거나 끌어다 놓은 것은 하위 레이어가 됨 · 감싼 레이어는 자동으로 하위로'],
  rect: ['사각형', '드래그로 그리기 · Shift: 정사각형 · Alt: 중심에서'],
  ellipse: ['원', '드래그로 그리기 · Shift: 정원 · Alt: 중심에서'],
  line: ['선', '드래그로 그리기 · Shift: 45° 단위'],
  brush: ['브러시', '드래그로 그리기 · [ ] 키로 크기 조절'],
  text: ['텍스트', '클릭해서 입력 · Esc 또는 바깥 클릭으로 완료'],
  eyedrop: ['스포이드', '클릭한 색을 선택한 레이어(없으면 기본 채우기)에 적용'],
};
const TOOL_KEYS = { f: 'frame', v: 'select', h: 'hand', c: 'crop', r: 'rect', o: 'ellipse', l: 'line', b: 'brush', t: 'text', i: 'eyedrop' };

const IC = {
  frame: '<svg viewBox="0 0 24 24"><path d="M7 3v18M17 3v18M3 7h18M3 17h18"/></svg>',
  rect: '<svg viewBox="0 0 24 24"><rect x="4" y="5" width="16" height="14" rx="1"/></svg>',
  ellipse: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/></svg>',
  line: '<svg viewBox="0 0 24 24"><path d="M5 19L19 5"/></svg>',
  path: '<svg viewBox="0 0 24 24"><path d="M4 17c3-6 6 4 9-2s4-7 7-6"/></svg>',
  text: '<svg viewBox="0 0 24 24"><path d="M5 6V4h14v2M12 4v16M9 20h6"/></svg>',
  image: '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/></svg>',
  eye: '<svg viewBox="0 0 24 24"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',
  eyeOff: '<svg viewBox="0 0 24 24"><path d="M3 3l18 18M10.6 5.1A10 10 0 0112 5c6.5 0 10 7 10 7a17 17 0 01-3.2 4.1M6.6 6.6A17 17 0 002 12s3.5 7 10 7a9.7 9.7 0 005.4-1.6"/></svg>',
  lock: '<svg viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/></svg>',
  unlock: '<svg viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 017.5-2"/></svg>',
  al: '<svg viewBox="0 0 24 24"><path d="M4 3v18M8 7h10v4H8zM8 13h6v4H8z"/></svg>',
  ac: '<svg viewBox="0 0 24 24"><path d="M12 3v18M6 7h12v4H6zM8 13h8v4H8z"/></svg>',
  ar: '<svg viewBox="0 0 24 24"><path d="M20 3v18M6 7h10v4H6zM10 13h6v4h-6z"/></svg>',
  at: '<svg viewBox="0 0 24 24"><path d="M3 4h18M7 8v10h4V8zM13 8v6h4V8z"/></svg>',
  am: '<svg viewBox="0 0 24 24"><path d="M3 12h18M7 6v12h4V6zM13 8v8h4V8z"/></svg>',
  ab: '<svg viewBox="0 0 24 24"><path d="M3 20h18M7 6v10h4V6zM13 10v6h4v-6z"/></svg>',
  dh: '<svg viewBox="0 0 24 24"><path d="M4 4v16M20 4v16M10 8h4v8h-4z"/></svg>',
  dv: '<svg viewBox="0 0 24 24"><path d="M4 4h16M4 20h16M8 10h8v4H8z"/></svg>',
  fx: '<svg viewBox="0 0 24 24"><path d="M12 3v18M9 6L3 18h6zM15 6l6 12h-6z"/></svg>',
  fy: '<svg viewBox="0 0 24 24"><path d="M3 12h18M6 9L18 3v6zM6 15l12 6v-6z"/></svg>',
  tl: '<svg viewBox="0 0 24 24"><path d="M4 6h16M4 10h10M4 14h16M4 18h10"/></svg>',
  tc: '<svg viewBox="0 0 24 24"><path d="M4 6h16M7 10h10M4 14h16M7 18h10"/></svg>',
  tr: '<svg viewBox="0 0 24 24"><path d="M4 6h16M10 10h10M4 14h16M10 18h10"/></svg>',
  up: '<svg viewBox="0 0 24 24"><path d="M12 19V5M6 11l6-6 6 6"/></svg>',
  down: '<svg viewBox="0 0 24 24"><path d="M12 5v14M6 13l6 6 6-6"/></svg>',
  dup: '<svg viewBox="0 0 24 24"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 00-2-2H6a2 2 0 00-2 2v8a2 2 0 002 2h2"/></svg>',
  trash: '<svg viewBox="0 0 24 24"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>',
  link: '<svg viewBox="0 0 24 24"><path d="M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1"/></svg>',
};

/* ---------------- state ---------------- */
const S = {
  doc: null, assets: {}, sel: [], tool: 'select',
  view: { zoom: 1, x: 0, y: 0 },
  fill: '#d9d9d9', stroke: '#111111', shapeStroke: 0, lineWidth: 4,
  brushColor: '#111111', brushSize: 12,
  textColor: '#111111', font: 'Pretendard', fontSize: 72,
  cropRatio: '0', snap: true, lockRatio: false,
  hist: [], hi: -1, clip: null, crop: null, drag: null, hover: null,
  space: false, guides: [], marquee: null, editing: null,
};
const images = new Map();

const getL = id => S.doc.layers.find(l => l.id === id);
const sel = () => S.sel.map(getL).filter(Boolean);

function makeDoc(name = '제목 없음', bg = '#ffffff', transparent = true) {
  return { name, background: bg, transparent, unit: 'px', dpi: 300, colorMode: 'rgb', v2: true, layers: [] };
}
/* 보이는 모든 레이어를 감싸는 영역 (없으면 null) */
function contentBox(ls = S.doc.layers.filter(l => l.visible)) { return ls.length ? unionBox(ls) : null; }
function defaultFilters() {
  return { brightness: 100, contrast: 100, saturate: 100, hue: 0, blur: 0, grayscale: 0, sepia: 0, invert: 0 };
}
function nextName(type) {
  const n = S.doc.layers.filter(l => l.type === type).length + 1;
  return `${TYPE_NAME[type]} ${n}`;
}
function baseLayer(type, x, y, w, h) {
  return {
    id: uid(), type, name: nextName(type), x, y, w, h, rotation: 0, opacity: 1, blend: 'source-over',
    visible: true, locked: false, flipX: false, flipY: false,
    fill: S.fill, fillOn: true, stroke: S.stroke, strokeOn: false, strokeWidth: 1, radius: 0,
    shadow: { on: false, color: '#000000', alpha: 0.35, x: 0, y: 8, blur: 24 },
  };
}

/* ---------------- geometry ---------------- */
const center = L => ({ x: L.x + L.w / 2, y: L.y + L.h / 2 });
const rot = (p, a) => { const c = Math.cos(a), s = Math.sin(a); return { x: p.x * c - p.y * s, y: p.x * s + p.y * c }; };
function toLocal(L, p) { const c = center(L); return rot({ x: p.x - c.x, y: p.y - c.y }, -L.rotation * DEG); }
function toWorld(L, lp) { const c = center(L), r = rot(lp, L.rotation * DEG); return { x: c.x + r.x, y: c.y + r.y }; }
function cornersOf(L) { return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => toWorld(L, { x: a * L.w / 2, y: b * L.h / 2 })); }
function aabb(L) {
  const cs = cornersOf(L), xs = cs.map(p => p.x), ys = cs.map(p => p.y);
  return { x: Math.min(...xs), y: Math.min(...ys), x2: Math.max(...xs), y2: Math.max(...ys) };
}
function unionBox(ls) {
  const b = { x: Infinity, y: Infinity, x2: -Infinity, y2: -Infinity };
  for (const L of ls) { const a = aabb(L); b.x = Math.min(b.x, a.x); b.y = Math.min(b.y, a.y); b.x2 = Math.max(b.x2, a.x2); b.y2 = Math.max(b.y2, a.y2); }
  return b;
}
function distSeg(p, a, b) {
  const dx = b.x - a.x, dy = b.y - a.y, l2 = dx * dx + dy * dy;
  let t = l2 ? ((p.x - a.x) * dx + (p.y - a.y) * dy) / l2 : 0; t = clamp(t, 0, 1);
  return Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy);
}
function hit(L, p) {
  if (!L.visible || L.locked) return false;
  // 하위가 있는 최상위 프레임은 이름 라벨로 선택 (빈 곳 드래그 = 그 안에서 영역 선택)
  if (L.type === 'frame' && !L.parent && hasKids(L)) return false;
  const lp = toLocal(L, p), tol = (COARSE ? 10 : 4) / S.view.zoom;
  if (L.flipX) lp.x = -lp.x;
  if (L.flipY) lp.y = -lp.y;
  const hw = L.w / 2, hh = L.h / 2;
  if (L.type === 'path' || L.type === 'line') {
    const pts = L.points.map(([nx, ny]) => ({ x: (nx - .5) * L.w, y: (ny - .5) * L.h }));
    const r = (L.strokeWidth || 1) / 2 + tol;
    if (pts.length === 1) return Math.hypot(lp.x - pts[0].x, lp.y - pts[0].y) <= r;
    for (let i = 1; i < pts.length; i++) if (distSeg(lp, pts[i - 1], pts[i]) <= r) return true;
    return false;
  }
  if (L.type === 'ellipse') return (lp.x * lp.x) / ((hw + tol) ** 2) + (lp.y * lp.y) / ((hh + tol) ** 2) <= 1;
  return Math.abs(lp.x) <= hw + tol && Math.abs(lp.y) <= hh + tol;
}
function topHit(p) {
  const o = paintOrder();
  for (let i = o.length - 1; i >= 0; i--) { const l = o[i]; if (hit(l, p) && clipsOk(l, p) && !chainLocked(l)) return l; }
  return null;
}

/* ---------------- 프레임 위계 (Figma식 부모 · 자식) ----------------
   레이어 배열은 평평하게 두고 각 레이어의 parent(프레임 id)로 위계를 표현.
   같은 부모 안에서의 순서 = 배열 순서. 좌표는 모두 캔버스 절대 좌표. */
function kidsMap() {
  const ids = new Set(S.doc.layers.map(l => l.id)), m = new Map();
  for (const l of S.doc.layers) {
    const k = l.parent && ids.has(l.parent) ? l.parent : null;
    if (!m.has(k)) m.set(k, []); m.get(k).push(l);
  }
  return m;
}
const parentOf = L => (L && L.parent ? getL(L.parent) || null : null);
const kidsOf = id => kidsMap().get(id || null) || [];
const hasKids = L => L.type === 'frame' && S.doc.layers.some(l => l.parent === L.id);
function descendants(L) {
  if (L.type !== 'frame') return [];
  const m = kidsMap(), out = [];
  const walk = id => { for (const c of m.get(id) || []) { out.push(c); if (c.type === 'frame') walk(c.id); } };
  walk(L.id); return out;
}
const subtree = L => [L, ...descendants(L)];
function isAncestor(a, L) { for (let p = parentOf(L), n = 0; p && n < 100; p = parentOf(p), n++) if (p === a) return true; return false; }
const topMost = ls => ls.filter(l => !ls.some(o => o !== l && isAncestor(o, l)));
const chainLocked = L => { for (let p = L; p; p = parentOf(p)) if (p.locked) return true; return false; };
const chainHidden = L => { for (let p = L; p; p = parentOf(p)) if (!p.visible) return true; return false; };
/* 그려지는 순서 (아래 → 위), 숨긴 프레임의 하위는 제외 */
function paintOrder() {
  const m = kidsMap(), out = [];
  const walk = id => { for (const l of m.get(id) || []) { out.push(l); if (l.type === 'frame' && l.visible) walk(l.id); } };
  walk(null); return out;
}
function insideFrame(F, p) { const lp = toLocal(F, p); return Math.abs(lp.x) <= F.w / 2 && Math.abs(lp.y) <= F.h / 2; }
function clipsOk(L, p) { for (let a = parentOf(L); a; a = parentOf(a)) if (a.clip !== false && !insideFrame(a, p)) return false; return true; }
/* p 아래에 있는 가장 안쪽 프레임 */
function deepestFrameAt(p, exclude) {
  const o = paintOrder();
  for (let i = o.length - 1; i >= 0; i--) {
    const l = o[i];
    if (l.type === 'frame' && l.visible && !(exclude && exclude.has(l.id)) && insideFrame(l, p) && clipsOk(l, p)) return l;
  }
  return null;
}
/* 부모 바꾸기: 새 부모 안에서 맨 위로 */
function setParent(L, F) {
  const id = F ? F.id : null;
  if (F && (F === L || isAncestor(L, F))) return false;
  if ((L.parent || null) === id) return false;
  L.parent = id;
  const a = S.doc.layers; a.splice(a.indexOf(L), 1); a.push(L);
  return true;
}
function clipFrame(c, L) {
  c.translate(L.x + L.w / 2, L.y + L.h / 2); c.rotate(L.rotation * DEG);
  c.beginPath(); c.roundRect(-L.w / 2, -L.h / 2, L.w, L.h, Math.min(L.radius || 0, L.w / 2, L.h / 2));
  c.rotate(-L.rotation * DEG); c.translate(-(L.x + L.w / 2), -(L.y + L.h / 2));
  c.clip();
}
function drawTree(c, list, k, m = kidsMap()) {
  for (const L of list) {
    if (!L.visible) continue;
    drawLayer(c, L, k);
    if (L.type !== 'frame') continue;
    const kids = m.get(L.id);
    if (!kids || !kids.length) continue;
    c.save(); if (L.clip !== false) clipFrame(c, L);
    drawTree(c, kids, k, m); c.restore();
  }
}
function boxUnion(bs) {
  const b = { x: Infinity, y: Infinity, x2: -Infinity, y2: -Infinity };
  for (const a of bs) { b.x = Math.min(b.x, a.x); b.y = Math.min(b.y, a.y); b.x2 = Math.max(b.x2, a.x2); b.y2 = Math.max(b.y2, a.y2); }
  return b;
}
/* 내보낼 때 차지하는 영역: 자르는 프레임은 프레임 크기, 아니면 하위까지 */
const exportBox = L => (L.type === 'frame' && L.clip !== false) ? aabb(L) : unionBox(subtree(L).filter(l => l.visible));

/* ---------------- text ---------------- */
const mctx = document.createElement('canvas').getContext('2d');
const fontStr = L => `${L.italic ? 'italic ' : ''}${L.fontWeight} ${L.fontSize}px ${fontStack(L.fontFamily)}`;
function setLS(c, v) { if ('letterSpacing' in c) c.letterSpacing = (v || 0) + 'px'; }
function fitText(L, keepAnchor = true) {
  mctx.font = fontStr(L); setLS(mctx, L.letterSpacing);
  const lines = (L.text || '').split('\n');
  let w = 0; for (const ln of lines) w = Math.max(w, mctx.measureText(ln || ' ').width);
  w = Math.max(Math.ceil(w), Math.ceil(L.fontSize * .3));
  const h = Math.ceil(lines.length * L.fontSize * L.lineHeight);
  if (keepAnchor) {
    if (L.align === 'center') L.x -= (w - L.w) / 2;
    else if (L.align === 'right') L.x -= (w - L.w);
  }
  L.w = w; L.h = h;
}

/* ---------------- drawing ---------------- */
const cv = $('#stage'), ctx = cv.getContext('2d');
let dpr = 1, VW = 0, VH = 0, raf = 0;
const draw = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; render(); }); };

if (!CanvasRenderingContext2D.prototype.roundRect) {
  CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) {
    r = Math.min(r || 0, w / 2, h / 2);
    this.moveTo(x + r, y); this.arcTo(x + w, y, x + w, y + h, r); this.arcTo(x + w, y + h, x, y + h, r);
    this.arcTo(x, y + h, x, y, r); this.arcTo(x, y, x + w, y, r); this.closePath();
  };
}
function hexToRgba(hex, a) {
  const n = parseInt((hex || '#000000').slice(1), 16);
  return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a})`;
}
function filterStr(f, k) {
  if (!f) return 'none';
  const parts = [];
  if (f.brightness !== 100) parts.push(`brightness(${f.brightness}%)`);
  if (f.contrast !== 100) parts.push(`contrast(${f.contrast}%)`);
  if (f.saturate !== 100) parts.push(`saturate(${f.saturate}%)`);
  if (f.hue) parts.push(`hue-rotate(${f.hue}deg)`);
  if (f.grayscale) parts.push(`grayscale(${f.grayscale}%)`);
  if (f.sepia) parts.push(`sepia(${f.sepia}%)`);
  if (f.invert) parts.push(`invert(${f.invert}%)`);
  if (f.blur) parts.push(`blur(${f.blur * k}px)`);
  return parts.length ? parts.join(' ') : 'none';
}
function tracePts(c, pts) {
  c.beginPath();
  c.moveTo(pts[0].x, pts[0].y);
  if (pts.length === 1) { c.lineTo(pts[0].x + .01, pts[0].y); return; }
  if (pts.length < 3) { for (let i = 1; i < pts.length; i++) c.lineTo(pts[i].x, pts[i].y); return; }
  for (let i = 1; i < pts.length - 1; i++) {
    const m = { x: (pts[i].x + pts[i + 1].x) / 2, y: (pts[i].y + pts[i + 1].y) / 2 };
    c.quadraticCurveTo(pts[i].x, pts[i].y, m.x, m.y);
  }
  const l = pts[pts.length - 1]; c.lineTo(l.x, l.y);
}
/* k = 문서 1단위당 실제 픽셀 수 (그림자·블러 크기 보정용) */
function drawLayer(c, L, k) {
  if (!L.visible || L.id === S.editing) return;
  c.save();
  c.globalAlpha = L.opacity;
  c.globalCompositeOperation = L.blend || 'source-over';
  c.translate(L.x + L.w / 2, L.y + L.h / 2);
  c.rotate(L.rotation * DEG);
  c.scale(L.flipX ? -1 : 1, L.flipY ? -1 : 1);
  if (L.shadow && L.shadow.on) {
    c.shadowColor = hexToRgba(L.shadow.color, L.shadow.alpha);
    c.shadowBlur = L.shadow.blur * k; c.shadowOffsetX = L.shadow.x * k; c.shadowOffsetY = L.shadow.y * k;
  }
  const x = -L.w / 2, y = -L.h / 2, w = L.w, h = L.h;
  const doFill = () => { if (L.fillOn) { c.fillStyle = L.fill; c.fill(); } };
  const doStroke = () => {
    if (L.strokeOn && L.strokeWidth > 0) {
      if (L.fillOn) c.shadowColor = 'transparent';
      c.strokeStyle = L.stroke; c.lineWidth = L.strokeWidth; c.stroke();
    }
  };
  switch (L.type) {
    case 'rect': case 'frame':
      c.beginPath(); c.roundRect(x, y, w, h, Math.min(L.radius || 0, w / 2, h / 2)); doFill(); doStroke(); break;
    case 'ellipse':
      c.beginPath(); c.ellipse(0, 0, w / 2, h / 2, 0, 0, Math.PI * 2); doFill(); doStroke(); break;
    case 'image': {
      const img = images.get(L.asset);
      if (img) {
        if (L.radius) {
          c.beginPath(); c.roundRect(x, y, w, h, Math.min(L.radius, w / 2, h / 2));
          if (L.shadow && L.shadow.on) { c.fillStyle = '#000'; c.fill(); c.shadowColor = 'transparent'; }
          c.clip();
        }
        c.filter = filterStr(L.filters, k);
        if (L.crop) c.drawImage(img, L.crop.sx, L.crop.sy, L.crop.sw, L.crop.sh, x, y, w, h);
        else c.drawImage(img, x, y, w, h);
        c.filter = 'none';
        if (L.strokeOn && L.strokeWidth > 0) {
          c.shadowColor = 'transparent'; c.beginPath(); c.roundRect(x, y, w, h, Math.min(L.radius || 0, w / 2, h / 2));
          c.strokeStyle = L.stroke; c.lineWidth = L.strokeWidth; c.stroke();
        }
      }
      break;
    }
    case 'text': {
      c.font = fontStr(L); setLS(c, L.letterSpacing);
      c.textBaseline = 'middle'; c.textAlign = L.align;
      const lh = L.fontSize * L.lineHeight;
      const tx = L.align === 'left' ? x : L.align === 'center' ? 0 : x + w;
      (L.text || '').split('\n').forEach((ln, i) => {
        const ty = y + i * lh + lh / 2;
        if (L.fillOn) { c.fillStyle = L.fill; c.fillText(ln, tx, ty); }
        if (L.strokeOn && L.strokeWidth > 0) { c.strokeStyle = L.stroke; c.lineWidth = L.strokeWidth; c.lineJoin = 'round'; c.strokeText(ln, tx, ty); }
      });
      break;
    }
    case 'path': case 'line': {
      const pts = L.points.map(([nx, ny]) => ({ x: x + nx * w, y: y + ny * h }));
      if (!pts.length) break;
      tracePts(c, pts);
      c.lineCap = L.cap || 'round'; c.lineJoin = 'round';
      c.strokeStyle = L.stroke; c.lineWidth = L.strokeWidth; c.stroke();
      break;
    }
  }
  c.restore();
}

let checkerPat = null;
function checker(c) {
  if (!checkerPat) {
    const p = document.createElement('canvas'); p.width = p.height = 16;
    const g = p.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 16, 16);
    g.fillStyle = '#e3e3e3'; g.fillRect(0, 0, 8, 8); g.fillRect(8, 8, 8, 8);
    checkerPat = c.createPattern(p, 'repeat');
  }
  return checkerPat;
}
const toScreen = p => ({ x: p.x * S.view.zoom + S.view.x, y: p.y * S.view.zoom + S.view.y });
const toDoc = p => ({ x: (p.x - S.view.x) / S.view.zoom, y: (p.y - S.view.y) / S.view.zoom });

function render() {
  const { zoom, x, y } = S.view, D = S.doc;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = THEME.well; ctx.fillRect(0, 0, cv.width, cv.height);
  // layers
  ctx.setTransform(dpr * zoom, 0, 0, dpr * zoom, dpr * x, dpr * y);
  const k = zoom * dpr;
  { const m = kidsMap(); drawTree(ctx, m.get(null) || [], k, m); }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  drawOverlays();
  if (S.editing) positionEditor();
}

const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
let BLUE = css('--acc') || '#ff3d2e';  // 선택·핸들 색 = music 신호 빨강
const THEME = {};
function refreshTheme() {
  const cs = getComputedStyle(document.documentElement), g = n => cs.getPropertyValue(n).trim();
  THEME.well = g('--well') || '#0c0d0e'; THEME.mute = g('--mute') || '#8e8f95'; THEME.guide = g('--t1') || '#4f8cff';
  BLUE = g('--acc') || '#ff3d2e';
  if (S.doc) draw();
}
refreshTheme();
const COARSE = matchMedia('(pointer: coarse)').matches;  // 터치 화면이면 핸들을 크게
const HS = COARSE ? 14 : 6;
const HANDLES = [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]];
function handlesFor(L) {
  const hs = L.type === 'text' ? HANDLES.filter(([a, b]) => a && b) : HANDLES;
  return hs.map(([hx, hy]) => ({ hx, hy, ...toScreen(toWorld(L, { x: hx * L.w / 2, y: hy * L.h / 2 })) }));
}
function rotHandle(L) {
  const top = toScreen(toWorld(L, { x: 0, y: -L.h / 2 }));
  const d = rot({ x: 0, y: L.flipY ? 1 : -1 }, L.rotation * DEG);
  if (L.flipY) { const b = toScreen(toWorld(L, { x: 0, y: L.h / 2 })); return { x: b.x + d.x * 22, y: b.y + d.y * 22, from: b }; }
  return { x: top.x + d.x * 22, y: top.y + d.y * 22, from: top };
}
function outline(L, color = BLUE, wdt = 1) {
  const cs = cornersOf(L).map(toScreen);
  ctx.beginPath(); cs.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); ctx.closePath();
  ctx.strokeStyle = color; ctx.lineWidth = wdt; ctx.stroke();
}
function square(p, s = COARSE ? 11 : 7) {
  ctx.fillStyle = '#fff'; ctx.strokeStyle = BLUE; ctx.lineWidth = 1;
  ctx.fillRect(p.x - s / 2, p.y - s / 2, s, s); ctx.strokeRect(p.x - s / 2 + .5, p.y - s / 2 + .5, s - 1, s - 1);
}
function drawOverlays() {
  const D = S.doc, z = S.view.zoom;

  // 인쇄 프레임: 이름 라벨 + 재단선
  S.frameLabels = [];
  for (const L of D.layers) {
    if (L.type !== 'frame' || !L.visible || L.parent) continue;  // 라벨은 최상위 프레임만 (Figma처럼)
    const a = toScreen({ x: L.x, y: L.y }), on = S.sel.includes(L.id) || S.hover === L.id;
    const tm = L.print ? frameTrimMM(L) : null, t = `${L.name}`;
    const t2 = tm ? `  ${trimZeros(tm.w, 2)} × ${trimZeros(tm.h, 2)} mm` : `  ${sizeLabel(L.w, L.h)}`;
    ctx.font = "600 11px 'IBM Plex Sans KR', sans-serif"; ctx.textAlign = 'left'; ctx.textBaseline = 'bottom';
    const w1 = ctx.measureText(t).width; ctx.font = "400 11px 'IBM Plex Sans KR', sans-serif"; const w2 = ctx.measureText(t2).width;
    ctx.font = "600 11px 'IBM Plex Sans KR', sans-serif"; ctx.fillStyle = on ? BLUE : THEME.mute; ctx.fillText(t, a.x, a.y - 8);
    ctx.font = "400 11px 'IBM Plex Sans KR', sans-serif"; ctx.fillStyle = THEME.mute; ctx.fillText(t2, a.x + w1, a.y - 8);
    S.frameLabels.push({ id: L.id, x: a.x, y: a.y - 24, w: w1 + w2, h: 17 });
    const bl = L.print ? (L.print.bleed || 0) * L.print.dpi / MM_PER_IN : 0;
    if (bl > 0 && !L.rotation) {
      const p1 = toScreen({ x: L.x + bl, y: L.y + bl }), p2 = toScreen({ x: L.x + L.w - bl, y: L.y + L.h - bl });
      ctx.save(); ctx.setLineDash([5, 4]); ctx.strokeStyle = THEME.guide; ctx.lineWidth = 1;
      ctx.strokeRect(Math.round(p1.x) + .5, Math.round(p1.y) + .5, Math.round(p2.x - p1.x), Math.round(p2.y - p1.y)); ctx.restore();
    }
  }
  // hover
  if (S.hover && !S.sel.includes(S.hover) && !S.drag) { const L = getL(S.hover); if (L) outline(L, BLUE, 1.5); }
  // selection
  const ls = sel();
  if (ls.length && S.tool !== 'crop') {
    ls.forEach(L => outline(L));
    if (ls.length > 1) {
      const b = unionBox(ls), a = toScreen({ x: b.x, y: b.y }), c = toScreen({ x: b.x2, y: b.y2 });
      ctx.strokeStyle = BLUE; ctx.lineWidth = 1; ctx.strokeRect(Math.round(a.x) + .5, Math.round(a.y) + .5, Math.round(c.x - a.x), Math.round(c.y - a.y));
      if (S.tool === 'select' && S.drag?.kind !== 'move' && ls.some(l => !l.locked)) {
        groupHandles().forEach(h => square(h));
        const t = sizeLabel(b.x2 - b.x, b.y2 - b.y), px = (a.x + c.x) / 2;
        ctx.font = "600 10px 'JetBrains Mono', monospace"; const tw = ctx.measureText(t).width + 10;
        ctx.fillStyle = BLUE; ctx.beginPath(); ctx.roundRect(px - tw / 2, c.y + 8, tw, 17, 3); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(t, px, c.y + 16.5);
      }
    } else if (!ls[0].locked && (S.tool === 'select') && S.drag?.kind !== 'move') {
      const L = ls[0], rh = rotHandle(L);
      if (L.type !== 'frame') {
        ctx.beginPath(); ctx.moveTo(rh.from.x, rh.from.y); ctx.lineTo(rh.x, rh.y); ctx.strokeStyle = BLUE; ctx.stroke();
        ctx.beginPath(); ctx.arc(rh.x, rh.y, 4.5, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill(); ctx.stroke();
      }
      handlesFor(L).forEach(h => square(h));
      // size label
      const b = aabb(L), p = toScreen({ x: (b.x + b.x2) / 2, y: b.y2 });
      const t = sizeLabel(L.w, L.h, lenDpi(L));
      ctx.font = "600 10px 'IBM Plex Sans KR', sans-serif"; const tw = ctx.measureText(t).width + 10;
      ctx.fillStyle = BLUE; ctx.beginPath(); ctx.roundRect(p.x - tw / 2, p.y + 8, tw, 17, 3); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(t, p.x, p.y + 16.5);
    }
  }
  // 옮겨 넣을 프레임 표시
  if (S.dropFrame) { const F = getL(S.dropFrame); if (F) outline(F, BLUE, 2); }
  // marquee
  if (S.marquee) {
    const m = S.marquee, a = toScreen({ x: m.x, y: m.y });
    ctx.fillStyle = 'rgba(255,61,46,.08)'; ctx.strokeStyle = BLUE;
    ctx.fillRect(a.x, a.y, m.w * z, m.h * z); ctx.strokeRect(a.x + .5, a.y + .5, m.w * z, m.h * z);
  }
  // guides
  ctx.strokeStyle = THEME.guide; ctx.lineWidth = 1;  // 스냅 가이드
  for (const g of S.guides) {
    ctx.beginPath();
    if (g.v) { const sx = Math.round(g.at * z + S.view.x) + .5; ctx.moveTo(sx, 0); ctx.lineTo(sx, VH); }
    else { const sy = Math.round(g.at * z + S.view.y) + .5; ctx.moveTo(0, sy); ctx.lineTo(VW, sy); }
    ctx.stroke();
  }
  // crop
  if (S.crop) {
    const r = S.crop, a = toScreen({ x: r.x, y: r.y }), w = r.w * z, h = r.h * z;
    ctx.fillStyle = 'rgba(0,0,0,.6)';
    ctx.beginPath(); ctx.rect(0, 0, VW, VH); ctx.rect(a.x, a.y, w, h); ctx.fill('evenodd');
    ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.beginPath();
    for (let i = 1; i < 3; i++) { ctx.moveTo(a.x + w * i / 3, a.y); ctx.lineTo(a.x + w * i / 3, a.y + h); ctx.moveTo(a.x, a.y + h * i / 3); ctx.lineTo(a.x + w, a.y + h * i / 3); }
    ctx.stroke();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.strokeRect(a.x, a.y, w, h);
    ctx.fillStyle = '#fff';
    { const q = COARSE ? 6 : 4; cropHandles().forEach(p => ctx.fillRect(p.x - q, p.y - q, q * 2, q * 2)); }
    ctx.font = "600 11px 'IBM Plex Sans KR', sans-serif"; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.fillText(`${Math.round(r.w)} × ${Math.round(r.h)}`, a.x + 6, a.y + h + 8);
  }
}

/* ---------------- history ---------------- */
const snapshot = () => JSON.stringify({ doc: S.doc, sel: S.sel });
function commit() {
  const s = snapshot();
  if (S.hist[S.hi] === s) { updateUI(); return; }
  S.hist = S.hist.slice(0, S.hi + 1); S.hist.push(s);
  if (S.hist.length > 150) S.hist.shift();
  S.hi = S.hist.length - 1;
  autosave(); updateUI();
}
function resetHistory() { S.hist = [snapshot()]; S.hi = 0; }
function restore(s) {
  const o = JSON.parse(s); S.doc = o.doc; S.sel = o.sel.filter(id => getL(id)); S.crop = null;
  autosave(); updateUI();
}
function undo() { if (S.editing) return; if (S.hi > 0) { S.hi--; restore(S.hist[S.hi]); } }
function redo() { if (S.hi < S.hist.length - 1) { S.hi++; restore(S.hist[S.hi]); } }

/* ---------------- autosave ---------------- */
let saveTimer = 0, warnedQuota = false;
const savedAssets = new Set();
function usedAssets() {
  const out = {};
  for (const L of S.doc.layers) if (L.asset && S.assets[L.asset]) out[L.asset] = S.assets[L.asset];
  return out;
}
/* IndexedDB: 문서(작은 JSON)와 이미지(큰 dataURL)를 따로 저장 — 이미지는 한 번만 씀 */
const IDB = (() => {
  let dbp = null;
  const open = () => dbp || (dbp = new Promise((res, rej) => {
    const r = indexedDB.open('image-editor', 1);
    r.onupgradeneeded = () => { r.result.createObjectStore('kv'); r.result.createObjectStore('assets'); };
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  }));
  const run = async (store, mode, fn) => {
    const db = await open();
    return new Promise((res, rej) => {
      const t = db.transaction(store, mode), req = fn(t.objectStore(store));
      t.oncomplete = () => res(req && req.result); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error);
    });
  };
  return {
    get: (st, k) => run(st, 'readonly', o => o.get(k)),
    put: (st, k, v) => run(st, 'readwrite', o => o.put(v, k)),
    keys: st => run(st, 'readonly', o => o.getAllKeys()),
    del: (st, k) => run(st, 'readwrite', o => o.delete(k)),
  };
})();
async function flushSave() {
  clearTimeout(saveTimer);
  try {
    for (const [id, src] of Object.entries(usedAssets())) if (!savedAssets.has(id)) { await IDB.put('assets', id, src); savedAssets.add(id); }
    await IDB.put('kv', 'doc', JSON.stringify(S.doc));
  } catch (e) {
    try { localStorage.setItem('image.autosave', JSON.stringify({ doc: S.doc, assets: usedAssets() })); }
    catch (_) {
      if (!warnedQuota) { warnedQuota = true; toast('저장 공간이 부족해 자동 저장이 안 됩니다 — 프로젝트 저장(Ctrl S)을 이용하세요'); }
    }
  }
}
function autosave() { clearTimeout(saveTimer); saveTimer = setTimeout(flushSave, 600); }
async function loadAutosave() {
  try {
    const txt = await IDB.get('kv', 'doc');
    if (txt) {
      const doc = JSON.parse(txt), assets = {};
      const ids = [...new Set(doc.layers.map(l => l.asset).filter(Boolean))];
      for (const id of ids) { const v = await IDB.get('assets', id); if (v) { assets[id] = v; savedAssets.add(id); } }
      // 더 이상 쓰지 않는 이미지 정리
      IDB.keys('assets').then(ks => ks.forEach(k => { if (!ids.includes(k)) IDB.del('assets', k); })).catch(() => { });
      return { doc, assets };
    }
  } catch (e) { }
  try { const s = localStorage.getItem('image.autosave'); if (s) { localStorage.removeItem('image.autosave'); return JSON.parse(s); } } catch (e) { }
  return null;
}
addEventListener('pagehide', () => { if (saveTimer) flushSave(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && saveTimer) flushSave(); });

/* ---------------- images ---------------- */
const loadImg = src => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
const readFile = f => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(f); });
async function ensureAsset(id) {
  if (images.has(id) || !S.assets[id]) return;
  try { images.set(id, await loadImg(S.assets[id])); draw(); renderLayers(); } catch (e) { }
}
async function addImageSrc(src, name, at, parentId = null) {
  let img;
  try { img = await loadImg(src); } catch (e) { toast('이미지를 열 수 없습니다'); return null; }
  const id = uid(); S.assets[id] = src; images.set(id, img);
  const nw = img.naturalWidth, nh = img.naturalHeight;
  const c = at || viewCenter();
  const L = Object.assign(baseLayer('image', Math.round(c.x - nw / 2), Math.round(c.y - nh / 2), nw, nh), {
    name: (name || '이미지').slice(0, 40), asset: id, nw, nh, filters: defaultFilters(), fillOn: false, parent: parentId,
  });
  S.doc.layers.push(L);
  return L;
}
const viewCenter = () => toDoc({ x: VW / 2, y: VH / 2 });
async function handleFiles(files, at) {
  files = [...files];
  for (const f of files) {
    if (/\.json$/i.test(f.name) || f.type === 'application/json') { loadProjectText(await f.text()); return; }
  }
  const imgs = files.filter(f => f.type.startsWith('image/'));
  if (!imgs.length) { toast('지원하지 않는 파일입니다'); return; }
  const added = [];
  // 놓은 자리의 프레임, 또는 선택한 프레임 하나가 있으면 그 안으로
  const one = sel().length === 1 && sel()[0].type === 'frame' ? sel()[0] : null;
  const pf = at ? deepestFrameAt(at) : one;
  if (!at && pf) at = center(pf);
  for (const f of imgs) {
    const L = await addImageSrc(await readFile(f), f.name.replace(/\.[^.]+$/, ''), at, pf ? pf.id : null);
    if (L) added.push(L);
  }
  if (!added.length) return;
  // 여러 장이면 겹치지 않게 가로로 나란히 (가운데 기준)
  if (added.length > 1) {
    const gap = 40, total = added.reduce((t, L) => t + L.w, 0) + gap * (added.length - 1);
    const c = at || viewCenter(); let x = Math.round(c.x - total / 2);
    for (const L of added) { L.x = x; L.y = Math.round(c.y - L.h / 2); x += L.w + gap; }
  }
  S.sel = added.map(L => L.id);
  if (S.tool !== 'select') setTool('select');
  commit();
  // 새로 넣은 이미지가 화면 밖으로 넘치면 전부 보이게
  const b = unionBox(added), a = toScreen({ x: b.x, y: b.y }), z = toScreen({ x: b.x2, y: b.y2 });
  if (a.x < 0 || a.y < 0 || z.x > VW || z.y > VH) zoomSel();
  toast(added.length > 1 ? `이미지 ${added.length}장을 가져왔습니다` : `${added[0].name} · ${added[0].nw} × ${added[0].nh}`);
}

/* ---------------- project io ---------------- */
function download(blob, name) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
function safeName(s) { return (s || 'image').replace(/[\\/:*?"<>|#&']/g, '').trim() || 'image'; }
function saveProject() {
  const data = JSON.stringify({ app: 'image', version: 1, doc: S.doc, assets: usedAssets() });
  download(new Blob([data], { type: 'application/json' }), safeName(S.doc.name) + '.image.json');
  toast('프로젝트를 저장했습니다');
}
function loadProjectText(text) {
  try {
    const o = JSON.parse(text);
    if (!o.doc || !Array.isArray(o.doc.layers)) throw 0;
    S.doc = normDoc(o.doc); S.assets = Object.assign(S.assets, o.assets || {}); S.sel = [];
    for (const id in o.assets || {}) { images.delete(id); ensureAsset(id); }
    resetHistory(); zoomFit(); autosave(); updateUI(); toast('프로젝트를 열었습니다');
  } catch (e) { toast('프로젝트 파일을 읽을 수 없습니다'); }
}

/* ---------------- export ---------------- */
function renderTo(scale, area, opts = {}) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(area.w * scale)); c.height = Math.max(1, Math.round(area.h * scale));
  const g = c.getContext('2d');
  if (opts.bg) { g.fillStyle = opts.bg; g.fillRect(0, 0, c.width, c.height); }
  g.setTransform(scale, 0, 0, scale, -area.x * scale, -area.y * scale);
  const m = kidsMap(), roots = opts.roots || m.get(null) || [];
  const ed = S.editing; S.editing = null;
  drawTree(g, roots, scale, m);
  S.editing = ed;
  return c;
}
const EX = { fmt: 'png', pdfcs: 'cmyk' };
function frameSpec(F, scale, paper) {
  const b = exportBox(F);
  return { scale, frame: F, dpi: F.print ? F.print.dpi : docDpi(), name: F.name,
    area: { x: b.x, y: b.y, w: b.x2 - b.x, h: b.y2 - b.y }, opts: { roots: [F], bg: paper ? '#ffffff' : null } };
}
function exportSpec() {
  const scope = $('input[name=exscope]:checked').value;
  const scale = +$('#ex-scale').value;
  const D = S.doc;
  const paper = EX.fmt === 'jpeg' || EX.fmt === 'pdf';  // JPG·PDF는 투명이 없으니 흰 바탕
  if (scope === 'sel' && S.sel.length) {
    const roots = topMost(sel());
    // 프레임이 내보내기 단위: 프레임 여러 개면 프레임마다 따로 (PDF는 쪽마다)
    if (roots.every(l => l.type === 'frame')) {
      const specs = roots.map(F => frameSpec(F, scale, paper));
      return Object.assign({}, specs[0], { multi: specs.length > 1 ? specs : null });
    }
    const b = boxUnion(roots.map(exportBox));
    return { scale, dpi: docDpi(), area: { x: b.x, y: b.y, w: b.x2 - b.x, h: b.y2 - b.y }, opts: { roots, bg: paper ? '#ffffff' : null } };
  }
  const roots = kidsOf(null).filter(l => l.visible);
  const bg = !D.transparent ? D.background : (paper ? '#ffffff' : null);
  const b = roots.length ? boxUnion(roots.map(exportBox)) : { x: 0, y: 0, x2: 1, y2: 1 };
  return { scale, dpi: docDpi(), area: { x: b.x, y: b.y, w: b.x2 - b.x, h: b.y2 - b.y }, opts: { roots, bg } };
}
function updateExport() {
  $$('#ex-fmt button').forEach(b => b.classList.toggle('on', b.dataset.fmt === EX.fmt));
  $('#ex-q-row').style.display = EX.fmt === 'png' || EX.fmt === 'pdf' ? 'none' : '';
  $('#ex-pdf-row').style.display = EX.fmt === 'pdf' ? '' : 'none';
  $('#ex-bg-row').style.display = EX.fmt === 'pdf' ? 'none' : '';
  $$('#ex-pdfcs button').forEach(b => b.classList.toggle('on', b.dataset.pdfcs === EX.pdfcs));
  $('#ex-q-out').textContent = Math.round($('#ex-q').value * 100);
  const sp = exportSpec(), w = Math.round(sp.area.w * sp.scale), h = Math.round(sp.area.h * sp.scale);
  if (sp.multi) {
    $('#ex-info').textContent = `프레임 ${sp.multi.length}개 → ${EX.fmt === 'pdf' ? `PDF 한 파일 ${sp.multi.length}쪽` : `파일 ${sp.multi.length}개`} · ` + sp.multi.map(x => `${x.name} ${Math.round(x.area.w * x.scale)}×${Math.round(x.area.h * x.scale)}`).join(', ');
  } else if (EX.fmt === 'pdf') {
    const mw = pxToMM(sp.area.w, sp.dpi), mh = pxToMM(sp.area.h, sp.dpi);
    $('#ex-info').textContent = `종이 ${trimZeros(mw, 2)} × ${trimZeros(mh, 2)} mm · ${trimZeros(sp.dpi * sp.scale, 1)} dpi · ${w} × ${h} px · ${EX.pdfcs === 'cmyk' ? 'CMYK' : 'RGB'}`
      + (sp.frame && sp.frame.print && sp.frame.print.bleed ? ` · 재단 여백 ${sp.frame.print.bleed}mm 포함` : '') + (w * h > 1.6e8 ? ' · 너무 커서 실패할 수 있어요' : '');
  } else
  $('#ex-info').textContent = `${w} × ${h} px · ${EX.fmt === 'jpeg' ? 'JPG' : EX.fmt.toUpperCase()}` + (isMM() ? ` · ${trimZeros(pxToMM(sp.area.w, sp.dpi), 2)} × ${trimZeros(pxToMM(sp.area.h, sp.dpi), 2)} mm @${sp.dpi}dpi` : '') + (w * h > 1.6e8 ? ' · 너무 커서 실패할 수 있어요' : '');
  const ps = Math.min(184 / sp.area.w, 184 / sp.area.h);
  const pc = renderTo(ps, sp.area, sp.opts), dst = $('#ex-prev');
  dst.width = pc.width; dst.height = pc.height; dst.getContext('2d').drawImage(pc, 0, 0);
}
function openExport() {
  if (S.editing) finishTextEdit();
  if (!contentBox()) { toast('내보낼 레이어가 없습니다'); return; }
  const has = S.sel.length > 0;
  $('#ex-scope-sel').disabled = !has;
  $('#ex-transparent').checked = !!S.doc.transparent; $('#ex-bg').value = S.doc.background || '#ffffff';
  if (!has) $('input[name=exscope][value=doc]').checked = true;
  const rs = topMost(sel());
  $('#ex-name').value = rs.length === 1 && rs[0].type === 'frame' ? rs[0].name : S.doc.name;
  if (has) $('#ex-scope-sel').checked = true;
  updateExport();
  $('#dlg-export').showModal();
}
async function doExport() {
  const sp = exportSpec(), specs = sp.multi || [sp], base = safeName($('#ex-name').value);
  if (EX.fmt === 'pdf') {
    const name = base + (EX.pdfcs === 'cmyk' ? '_CMYK' : '') + '.pdf';
    try {
      toast('PDF 만드는 중…');
      const pages = specs.map(x => ({
        canvas: renderTo(x.scale, x.area, x.opts), wPt: x.area.w / x.dpi * 72, hPt: x.area.h / x.dpi * 72,
        bleedPt: x.frame && x.frame.print ? (x.frame.print.bleed || 0) / MM_PER_IN * 72 : 0,
      }));
      download(await buildPDF(pages, EX.pdfcs, cmykColorMap()), name); toast(`${name} 저장됨` + (pages.length > 1 ? ` · ${pages.length}쪽` : ''));
    } catch (e) { console.error(e); toast('PDF 만들기 실패 — 배율을 줄여보세요'); }
    return;
  }
  const ext = EX.fmt === 'jpeg' ? 'jpg' : EX.fmt;
  for (let i = 0; i < specs.length; i++) {
    const x = specs[i], c = renderTo(x.scale, x.area, x.opts);
    const name = (specs.length > 1 ? `${base}_${safeName(x.name)}` : base) + (x.scale !== 1 ? `@${x.scale}x` : '') + '.' + ext;
    const b = await new Promise(r => c.toBlob(r, 'image/' + EX.fmt, +$('#ex-q').value));
    if (!b) { toast('내보내기 실패 — 배율을 줄여보세요'); return; }
    download(b, name);
    if (specs.length > 1) await new Promise(r => setTimeout(r, 350));  // 브라우저가 연속 다운로드를 막지 않게
  }
  toast(specs.length > 1 ? `파일 ${specs.length}개 저장됨` : '저장됨');
}

/* ---------------- 크기 조정 ---------------- */
const SZ = { link: true, box: null, targets: [] };
function openSize() {
  if (S.editing) finishTextEdit();
  const roots = S.sel.length ? topMost(sel()) : kidsOf(null).filter(l => l.visible);
  SZ.targets = [...new Set(roots.flatMap(subtree))];  // 프레임은 하위까지 함께
  if (!SZ.targets.length) { toast('크기를 바꿀 레이어가 없습니다'); return; }
  const b = unionBox(roots); SZ.box = { x: b.x, y: b.y, w: b.x2 - b.x, h: b.y2 - b.y };
  $('#sz-w').value = Math.round(SZ.box.w); $('#sz-h').value = Math.round(SZ.box.h); SZ.link = true;
  updateSizeDlg(); $('#dlg-size').showModal();
}
function updateSizeDlg() {
  $('#sz-link').classList.toggle('on', SZ.link);
  $('#sz-hint').textContent = S.sel.length
    ? `선택한 레이어 ${SZ.targets.length}개를 함께 늘리거나 줄입니다.`
    : '선택한 레이어가 없어서 캔버스의 모든 레이어를 함께 늘리거나 줄입니다.';
  $('#sz-info').textContent = `현재 ${Math.round(SZ.box.w)} × ${Math.round(SZ.box.h)} px → ${$('#sz-w').value || '?'} × ${$('#sz-h').value || '?'} px`;
}
function applySize() {
  const nw = Math.max(1, +$('#sz-w').value || 0), nh = Math.max(1, +$('#sz-h').value || 0), B = SZ.box;
  if (!B || !nw || !nh || (Math.round(nw) === Math.round(B.w) && Math.round(nh) === Math.round(B.h))) return;
  const sx = nw / B.w, sy = nh / B.h, sa = (sx + sy) / 2, styles = $('#sz-styles').checked;
  for (const L of SZ.targets) {
    const c = center(L), nc = { x: B.x + (c.x - B.x) * sx, y: B.y + (c.y - B.y) * sy };
    if (L.type === 'text') { L.fontSize *= sa; fitText(L, false); }
    else { L.w *= sx; L.h *= sy; }
    L.x = nc.x - L.w / 2; L.y = nc.y - L.h / 2;
    if (styles) {
      L.strokeWidth *= sa; L.radius *= sa;
      if (L.shadow) { L.shadow.x *= sa; L.shadow.y *= sa; L.shadow.blur *= sa; }
      if (L.filters) L.filters.blur *= sa;
    }
  }
  commit(); toast(`${Math.round(nw)} × ${Math.round(nh)} px`);
}

/* ---------------- crop (선택한 이미지 자르기) ---------------- */
const cropTarget = () => S.cropId ? getL(S.cropId) : null;
function cropRatio() { const v = S.cropRatio, L = cropTarget(); return v === 'orig' ? (L ? L.w / L.h : 0) : +v; }
function clampCrop(r) {
  const L = cropTarget(); if (!L) return r;
  const x = Math.max(L.x, r.x), y = Math.max(L.y, r.y);
  const x2 = Math.min(L.x + L.w, r.x + r.w), y2 = Math.min(L.y + L.h, r.y + r.h);
  return { x, y, w: Math.max(1, x2 - x), h: Math.max(1, y2 - y) };
}
function cropHandles() {
  const r = S.crop; if (!r) return [];
  return HANDLES.map(([hx, hy]) => ({ hx, hy, ...toScreen({ x: r.x + (hx + 1) / 2 * r.w, y: r.y + (hy + 1) / 2 * r.h }) }));
}
function startCrop() {
  const ls = sel(), L = ls.length === 1 ? ls[0] : null;
  if (!L || L.type !== 'image') { toast('자를 이미지를 하나 선택하세요'); return false; }
  if (Math.abs(L.rotation) > .01) { toast('회전된 이미지는 회전을 0°로 바꾼 뒤 자를 수 있어요'); return false; }
  if (L.locked) { toast('잠긴 레이어입니다'); return false; }
  S.cropId = L.id; S.crop = { x: L.x, y: L.y, w: L.w, h: L.h };
  return true;
}
function cropApply() {
  const L = cropTarget(); if (!S.crop || !L) return;
  const r = clampCrop(S.crop), src = L.crop || { sx: 0, sy: 0, sw: L.nw, sh: L.nh };
  const kx = src.sw / L.w, ky = src.sh / L.h;
  const u = L.flipX ? (L.x + L.w) - (r.x + r.w) : r.x - L.x;
  const v = L.flipY ? (L.y + L.h) - (r.y + r.h) : r.y - L.y;
  L.crop = { sx: src.sx + u * kx, sy: src.sy + v * ky, sw: r.w * kx, sh: r.h * ky };
  Object.assign(L, { x: r.x, y: r.y, w: r.w, h: r.h });
  S.crop = null; S.cropId = null;
  setTool('select'); commit(); toast(`잘라냄 · ${Math.round(L.crop.sw)} × ${Math.round(L.crop.sh)}px`);
}
function cropCancel() { S.crop = null; S.cropId = null; setTool('select'); }
function uncrop() {
  for (const L of sel().filter(l => l.type === 'image' && l.crop)) {
    const k = L.w / L.crop.sw, ky = L.h / L.crop.sh;
    L.x -= (L.flipX ? L.nw - L.crop.sx - L.crop.sw : L.crop.sx) * k;
    L.y -= (L.flipY ? L.nh - L.crop.sy - L.crop.sh : L.crop.sy) * ky;
    L.w = L.nw * k; L.h = L.nh * ky; delete L.crop;
  }
  commit();
}

/* ---------------- view ---------------- */
function resize() {
  const r = $('#viewport').getBoundingClientRect();
  dpr = window.devicePixelRatio || 1; VW = r.width; VH = r.height;
  cv.width = Math.max(1, Math.round(VW * dpr)); cv.height = Math.max(1, Math.round(VH * dpr));
  cv.style.width = VW + 'px'; cv.style.height = VH + 'px';
  render();
}
function zoomFit() {
  const b = contentBox();
  if (!b) { S.view.zoom = 1; S.view.x = VW / 2; S.view.y = VH / 2; updateStatus(); draw(); return; }
  const pad = VW < 600 ? 20 : 60, w = Math.max(1, b.x2 - b.x), h = Math.max(1, b.y2 - b.y);
  const z = clamp(Math.min((VW - pad * 2) / w, (VH - pad * 2) / h, 1), .01, 64);
  S.view.zoom = z; S.view.x = VW / 2 - (b.x + w / 2) * z; S.view.y = VH / 2 - (b.y + h / 2) * z;
  updateStatus(); draw();
}
function zoomAt(z, sp = { x: VW / 2, y: VH / 2 }) {
  z = clamp(z, .01, 64); const o = S.view.zoom;
  S.view.x = sp.x - (sp.x - S.view.x) * z / o; S.view.y = sp.y - (sp.y - S.view.y) * z / o; S.view.zoom = z;
  updateStatus(); draw();
}
const ZSTEPS = [.01, .02, .03, .05, .0625, .083, .125, .167, .25, .333, .5, .667, 1, 1.5, 2, 3, 4, 6, 8, 12, 16, 24, 32, 48, 64];
function zoomSel() {
  const ls = sel();
  if (!ls.length) { zoomFit(); return; }
  const b = unionBox(ls);
  const w = Math.max(1, b.x2 - b.x), h = Math.max(1, b.y2 - b.y), pad = VW < 600 ? 24 : 80;
  const z = clamp(Math.min((VW - pad * 2) / w, (VH - pad * 2) / h), .01, 16);
  S.view.zoom = z; S.view.x = VW / 2 - (b.x + w / 2) * z; S.view.y = VH / 2 - (b.y + h / 2) * z;
  updateStatus(); draw();
}
function togglePanel(which) {
  const el = $('#' + which), open = !el.classList.contains('open');
  closePanels(); el.classList.toggle('open', open);
  if (open && which === 'right') { propsKey = ''; renderProps(); }
  syncPanelBtns();
}
function closePanels() { $('#left').classList.remove('open'); $('#right').classList.remove('open'); syncPanelBtns(); }
function syncPanelBtns() {
  $('#tg-left').classList.toggle('on', $('#left').classList.contains('open'));
  $('#tg-right').classList.toggle('on', $('#right').classList.contains('open'));
}
const zoomIn = () => zoomAt(ZSTEPS.find(s => s > S.view.zoom * 1.001) || 64);
const zoomOut = () => zoomAt([...ZSTEPS].reverse().find(s => s < S.view.zoom / 1.001) || .01);

/* ---------------- layer operations ---------------- */
function cloneTree(L, off) {
  const list = subtree(L), map = new Map();
  const copies = list.map(o => { const c = JSON.parse(JSON.stringify(o)); c.id = uid(); map.set(o.id, c.id); c.x += off; c.y += off; return c; });
  copies.forEach((c, i) => { if (i) c.parent = map.get(list[i].parent) || c.parent; });
  return copies;
}
function dup(offset = 12) {
  const ls = topMost(sel()); if (!ls.length) return;
  const roots = [];
  for (const L of ls) {
    const cs = cloneTree(L, offset);
    if (!/ 복사$/.test(cs[0].name)) cs[0].name += ' 복사';
    S.doc.layers.splice(S.doc.layers.indexOf(L) + 1, 0, cs[0]); S.doc.layers.push(...cs.slice(1));
    roots.push(cs[0]);
  }
  S.sel = roots.map(c => c.id);
  if (offset !== 0) commit();
}
function del() {
  if (!S.sel.length) return;
  const gone = new Set();
  for (const L of topMost(sel())) if (!L.locked) subtree(L).forEach(l => gone.add(l.id));  // 프레임을 지우면 하위도 함께
  S.doc.layers = S.doc.layers.filter(l => !gone.has(l.id));
  S.sel = []; commit();
}
function copy() {
  const ls = topMost(sel()); if (!ls.length) return;
  S.clip = JSON.stringify(ls.map(subtree));
  toast(`레이어 ${ls.length}개 복사됨`);
}
function pasteLayers() {
  if (!S.clip) return false;
  const lists = JSON.parse(S.clip); if (!Array.isArray(lists[0])) return false;
  const one = sel().length === 1 && sel()[0].type === 'frame' ? sel()[0] : null;  // 프레임을 선택하고 붙여넣으면 그 안으로
  const roots = [];
  for (const list of lists) {
    const map = new Map();
    const cs = list.map(o => { const c = JSON.parse(JSON.stringify(o)); c.id = uid(); map.set(o.id, c.id); c.x += 16; c.y += 16; return c; });
    cs.forEach((c, i) => { if (i) c.parent = map.get(list[i].parent) || null; });
    cs[0].parent = one ? one.id : (list[0].parent && getL(list[0].parent) ? list[0].parent : null);
    S.doc.layers.push(...cs); roots.push(cs[0]);
  }
  S.sel = roots.map(l => l.id); commit(); return true;
}
async function pasteAction() {
  if (pasteLayers()) return;
  try {
    const items = await navigator.clipboard.read();
    for (const it of items) {
      const t = it.types.find(t => t.startsWith('image/'));
      if (t) { const b = await it.getType(t); await handleFiles([new File([b], '붙여넣은 이미지', { type: t })]); return; }
    }
    toast('클립보드에 이미지가 없습니다');
  } catch (e) { toast('Ctrl V 로 붙여넣어 주세요'); }
}
function selectAll() {
  const ctxId = S.sel.length ? (sel()[0].parent || null) : null;  // 같은 부모 안에서 모두 선택
  S.sel = kidsOf(ctxId).filter(l => l.visible && !l.locked).map(l => l.id); updateUI();
}
/* 같은 부모 안에서만 순서 바꾸기 */
function stepOrder(dir) {
  const a = S.doc.layers, ids = new Set(S.sel);
  let idx = a.map((l, i) => ids.has(l.id) ? i : -1).filter(i => i >= 0);
  if (!idx.length) return;
  if (dir > 0) idx.reverse();
  for (const i0 of idx) {
    const L = a[i0], i = a.indexOf(L), pid = L.parent || null;
    let j = i + dir;
    while (j >= 0 && j < a.length && (a[j].parent || null) !== pid) j += dir;
    if (j < 0 || j >= a.length || ids.has(a[j].id)) continue;
    a.splice(i, 1); a.splice(j, 0, L);
  }
  commit();
}
const forward = () => stepOrder(1), backward = () => stepOrder(-1);
function front() {
  const a = S.doc.layers, ls = a.filter(l => S.sel.includes(l.id)); if (!ls.length) return;
  for (const L of ls) { a.splice(a.indexOf(L), 1); a.push(L); }
  commit();
}
function back() {
  const a = S.doc.layers, ls = a.filter(l => S.sel.includes(l.id)).reverse(); if (!ls.length) return;
  for (const L of ls) { a.splice(a.indexOf(L), 1); const f = a.findIndex(l => (l.parent || null) === (L.parent || null)); a.splice(f < 0 ? 0 : f, 0, L); }
  commit();
}
/* 프레임으로 묶기 (Ctrl Alt G) / 프레임 해제 (Ctrl Shift G) */
function frameSelection() {
  const roots = topMost(sel()).filter(l => !l.locked); if (!roots.length) return;
  const b = unionBox(roots), a = S.doc.layers;
  const F = Object.assign(baseLayer('frame', b.x, b.y, b.x2 - b.x, b.y2 - b.y), { fill: '#ffffff', fillOn: false, clip: true, parent: roots[0].parent || null });
  a.splice(Math.min(...roots.map(r => a.indexOf(r))), 0, F);
  roots.forEach(r => r.parent = F.id);
  S.sel = [F.id]; commit(); toast(`${F.name} 만듦 · 하위 ${roots.length}개`);
}
function unframe() {
  const fs = sel().filter(l => l.type === 'frame' && !l.locked); if (!fs.length) return;
  const a = S.doc.layers, out = [];
  for (const F of fs) {
    const kids = a.filter(l => l.parent === F.id);
    kids.forEach(k => { k.parent = F.parent || null; a.splice(a.indexOf(k), 1); });
    a.splice(a.indexOf(F), 1, ...kids); out.push(...kids);
  }
  S.sel = out.map(l => l.id); commit();
}
function selectChildren() { const F = sel()[0]; if (!F || F.type !== 'frame') return; const ks = kidsOf(F.id); if (ks.length) { S.sel = ks.map(l => l.id); updateUI(); } }
function selectParent() { const P = parentOf(sel()[0]); if (P) { S.sel = [P.id]; updateUI(); } }
function flip(axis) { const ls = sel(); if (!ls.length) return; ls.forEach(L => L[axis] = !L[axis]); commit(); }
function align(m) {
  const ls = sel().filter(l => !l.locked);
  const P = ls.length === 1 ? parentOf(ls[0]) : null;  // 하나만 선택하면 부모 프레임 기준
  if (ls.length < 2 && !P) { toast('정렬하려면 두 개 이상 선택하거나, 프레임 안의 레이어를 선택하세요'); return; }
  const ref = P ? aabb(P) : unionBox(ls);
  for (const L of ls) {
    const b = aabb(L); let dx = 0, dy = 0;
    if (m === 'l') dx = ref.x - b.x; if (m === 'c') dx = (ref.x + ref.x2) / 2 - (b.x + b.x2) / 2; if (m === 'r') dx = ref.x2 - b.x2;
    if (m === 't') dy = ref.y - b.y; if (m === 'm') dy = (ref.y + ref.y2) / 2 - (b.y + b.y2) / 2; if (m === 'b') dy = ref.y2 - b.y2;
    L.x += dx; L.y += dy;
  }
  commit();
}
function distribute(axis) {
  const ls = sel().filter(l => !l.locked); if (ls.length < 3) return;
  const k = axis === 'h' ? ['x', 'x2'] : ['y', 'y2'];
  const items = ls.map(L => ({ L, b: aabb(L) })).sort((a, b) => a.b[k[0]] - b.b[k[0]]);
  const total = items.reduce((s, it) => s + it.b[k[1]] - it.b[k[0]], 0);
  const span = items[items.length - 1].b[k[1]] - items[0].b[k[0]], gap = (span - total) / (items.length - 1);
  let pos = items[0].b[k[0]];
  for (const it of items) { const d = pos - it.b[k[0]]; if (axis === 'h') it.L.x += d; else it.L.y += d; pos += it.b[k[1]] - it.b[k[0]] + gap; }
  commit();
}
function imageFit() {
  for (const L of sel().filter(l => l.type === 'image')) {
    const c = center(L), w = L.crop ? L.crop.sw : L.nw, h = L.crop ? L.crop.sh : L.nh;
    L.w = w; L.h = h; L.x = c.x - w / 2; L.y = c.y - h / 2;
  }
  commit();
}
function resetFilters() { sel().forEach(L => { if (L.filters) L.filters = defaultFilters(); }); commit(); }

/* ---------------- tools ---------------- */
function setTool(t) {
  if (S.editing) finishTextEdit();
  if (t === 'crop' && S.tool !== 'crop' && !startCrop()) return;
  if (S.tool === 'crop' && t !== 'crop') { S.crop = null; S.cropId = null; }
  S.tool = t;
  $$('#tools [data-tool]').forEach(b => b.classList.toggle('on', b.dataset.tool === t));
  setCursor(); renderOptions(); updateStatus(); draw();
}
function setCursor(c) {
  if (!c) c = S.space || S.tool === 'hand' ? 'grab' : { text: 'text', select: 'default' }[S.tool] || 'crosshair';
  cv.style.cursor = c;
}
function resizeCursor(hx, hy, rotDeg) {
  const a = (Math.atan2(hy, hx) / DEG + rotDeg + 360) % 180;
  const i = Math.round(a / 45) % 4;
  return ['ew-resize', 'nwse-resize', 'ns-resize', 'nesw-resize'][i];
}
function setPathFromPts(L, pts) {
  let x = Infinity, y = Infinity, x2 = -Infinity, y2 = -Infinity;
  for (const p of pts) { x = Math.min(x, p.x); y = Math.min(y, p.y); x2 = Math.max(x2, p.x); y2 = Math.max(y2, p.y); }
  let w = x2 - x, h = y2 - y;
  if (w < 1) { x -= (1 - w) / 2; w = 1; }
  if (h < 1) { y -= (1 - h) / 2; h = 1; }
  L.x = x; L.y = y; L.w = w; L.h = h;
  L.points = pts.map(p => [Math.round((p.x - x) / w * 1e4) / 1e4, Math.round((p.y - y) / h * 1e4) / 1e4]);
}
function snapMove(box, dx, dy) {
  S.guides = [];
  if (!S.snap) return [dx, dy];
  const thr = 6 / S.view.zoom, D = S.doc;
  const xs = [], ys = [];
  for (const L of D.layers) {
    if (!L.visible || (S.moveIds ? S.moveIds.has(L.id) : S.sel.includes(L.id))) continue;
    const b = aabb(L); xs.push(b.x, (b.x + b.x2) / 2, b.x2); ys.push(b.y, (b.y + b.y2) / 2, b.y2);
  }
  const best = (targets, ms) => {
    let r = null;
    for (const t of targets) for (const m of ms) { const d = t - m; if (Math.abs(d) < thr && (!r || Math.abs(d) < Math.abs(r.d))) r = { d, t }; }
    return r;
  };
  const bx = best(xs, [box.x + dx, (box.x + box.x2) / 2 + dx, box.x2 + dx]);
  const by = best(ys, [box.y + dy, (box.y + box.y2) / 2 + dy, box.y2 + dy]);
  if (bx) { dx += bx.d; S.guides.push({ v: true, at: bx.t }); }
  if (by) { dy += by.d; S.guides.push({ v: false, at: by.t }); }
  return [dx, dy];
}
function handleAt(L, sp) {
  const noRot = L.type === 'frame';  // 인쇄 프레임은 회전하지 않음
  const rh = rotHandle(L);
  if (!noRot && Math.hypot(sp.x - rh.x, sp.y - rh.y) < HS + 3) return 'rot';
  for (const h of handlesFor(L)) if (Math.abs(sp.x - h.x) < HS && Math.abs(sp.y - h.y) < HS) return [h.hx, h.hy];
  // 모서리 바깥쪽 가까이 = 회전 (Figma 방식)
  for (const h of handlesFor(L)) {
    if (!h.hx || !h.hy) continue;
    const d = Math.hypot(sp.x - h.x, sp.y - h.y);
    if (!noRot && d >= HS && d < HS + 12 && !hit(L, toDoc(sp))) return 'rot';
  }
  return null;
}
/* ---- 여러 레이어 동시 크기 조절 ---- */
function groupHandles() {
  const ls = sel(); if (ls.length < 2) return [];
  const b = unionBox(ls);
  return HANDLES.map(([hx, hy]) => ({ hx, hy, ...toScreen({ x: b.x + (hx + 1) / 2 * (b.x2 - b.x), y: b.y + (hy + 1) / 2 * (b.y2 - b.y) }) }));
}
function groupHandleAt(sp) {
  const h = groupHandles().find(h => Math.abs(sp.x - h.x) < HS && Math.abs(sp.y - h.y) < HS);
  return h ? [h.hx, h.hy] : null;
}
function doGroupResize(d, p, e) {
  const B = d.box, [hx, hy] = d.h, bw = B.x2 - B.x, bh = B.y2 - B.y;
  // 이미지·텍스트만 있으면 기본으로 비율 유지 (Shift로 해제), 도형이 섞이면 Shift로 비율 유지
  const keep = d.prop ? !e.shiftKey : e.shiftKey, fromC = e.altKey;
  const ax = fromC ? (B.x + B.x2) / 2 : hx < 0 ? B.x2 : B.x, ay = fromC ? (B.y + B.y2) / 2 : hy < 0 ? B.y2 : B.y;
  const m = fromC ? 2 : 1;
  let sx = hx ? Math.max(1, (p.x - ax) * hx * m) / bw : 1, sy = hy ? Math.max(1, (p.y - ay) * hy * m) / bh : 1;
  if (keep) { const s = hx && hy ? Math.max(sx, sy) : hx ? sx : sy; sx = sy = s; }
  // 새 상자의 왼쪽 위: 반대쪽 모서리(또는 Alt면 가운데)를 고정
  const cx = (B.x + B.x2) / 2, cy = (B.y + B.y2) / 2, nw = bw * sx, nh = bh * sy;
  const nb = {
    x: fromC || !hx ? cx - nw / 2 : hx > 0 ? B.x : B.x2 - nw,
    y: fromC || !hy ? cy - nh / 2 : hy > 0 ? B.y : B.y2 - nh,
  };
  for (const o of d.orig) {
    const L = getL(o.id); if (!L) continue;
    const c = { x: o.x + o.w / 2, y: o.y + o.h / 2 };
    const nc = { x: nb.x + (c.x - B.x) * sx, y: nb.y + (c.y - B.y) * sy };
    if (o.type === 'text') { L.fontSize = Math.max(1, o.fontSize * Math.min(sx, sy)); fitText(L, false); }
    else { L.w = Math.max(1, o.w * sx); L.h = Math.max(1, o.h * sy); }
    L.x = nc.x - L.w / 2; L.y = nc.y - L.h / 2;
  }
}
function doResize(d, p, e) {
  const o = d.orig, L = getL(d.id); if (!L) return;
  const [hx, hy] = d.h, th = o.rotation * DEG;
  const c = { x: o.x + o.w / 2, y: o.y + o.h / 2 };
  const lp = rot({ x: p.x - c.x, y: p.y - c.y }, -th);
  const keep = (o.type === 'image' || o.type === 'text') ? !e.shiftKey : e.shiftKey;
  const fromCenter = e.altKey;
  const ax = fromCenter ? 0 : -hx * o.w / 2, ay = fromCenter ? 0 : -hy * o.h / 2;
  const mul = fromCenter ? 2 : 1;
  let w = o.w, h = o.h;
  if (hx) w = Math.max(1, (lp.x - ax) * hx * mul);
  if (hy) h = Math.max(1, (lp.y - ay) * hy * mul);
  if (keep || o.type === 'text') {
    if (hx && hy) { const s = Math.max(w / o.w, h / o.h); w = o.w * s; h = o.h * s; }
    else if (hx) h = o.h * w / o.w; else w = o.w * h / o.h;
  }
  const cx = hx && !fromCenter ? ax + hx * w / 2 : 0, cy = hy && !fromCenter ? ay + hy * h / 2 : 0;
  const wc = rot({ x: cx, y: cy }, th), nc = { x: c.x + wc.x, y: c.y + wc.y };
  if (o.type === 'text') { L.fontSize = Math.max(1, o.fontSize * h / o.h); fitText(L, false); w = L.w; h = L.h; }
  L.w = w; L.h = h; L.x = nc.x - w / 2; L.y = nc.y - h / 2;
}

/* ---------------- pointer ---------------- */
const screenPt = e => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };

/* 터치: 두 손가락 = 확대·이동, 길게 누르기 = 메뉴 */
const touches = new Map();
let pinch = null, lpTimer = 0, lastCtx = 0;
function cancelDrag() {
  const d = S.drag; if (!d) return;
  S.drag = null; S.marquee = null; S.guides = [];
  if (d.kind === 'pan') return;
  if (d.kind.startsWith('crop')) { if (d.o) S.crop = d.o; return; }
  restore(S.hist[S.hi]);
}
cv.addEventListener('pointerdown', e => {
  if (innerWidth <= 720) closePanels();
  if (e.pointerType !== 'touch') return;
  const sp = screenPt(e);
  touches.set(e.pointerId, { start: sp, cur: sp });
  clearTimeout(lpTimer);
  if (touches.size === 1) {
    lpTimer = setTimeout(() => {
      if (touches.size !== 1 || S.editing || !['select', 'hand'].includes(S.tool)) return;
      if (S.drag && S.drag.moved) return;
      cancelDrag();
      cv.dispatchEvent(new MouseEvent('contextmenu', { clientX: e.clientX, clientY: e.clientY, bubbles: true, cancelable: true }));
    }, 550);
  }
  if (touches.size >= 2) {
    e.stopImmediatePropagation();
    if (touches.size === 2) {
      cancelDrag();
      const [a, b] = [...touches.values()].map(t => t.cur);
      pinch = { d0: Math.hypot(a.x - b.x, a.y - b.y) || 1, m0: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, z0: S.view.zoom, vx: S.view.x, vy: S.view.y };
      draw();
    }
  }
});
window.addEventListener('pointermove', e => {
  const t = touches.get(e.pointerId); if (!t) return;
  t.cur = screenPt(e);
  if (Math.hypot(t.cur.x - t.start.x, t.cur.y - t.start.y) > 8) clearTimeout(lpTimer);
  if (!pinch) return;
  e.stopImmediatePropagation();
  if (touches.size < 2) return;
  const [a, b] = [...touches.values()].map(t => t.cur);
  const d = Math.hypot(a.x - b.x, a.y - b.y), m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  const z = clamp(pinch.z0 * d / pinch.d0, .01, 64);
  const dp = { x: (pinch.m0.x - pinch.vx) / pinch.z0, y: (pinch.m0.y - pinch.vy) / pinch.z0 };
  S.view.zoom = z; S.view.x = m.x - dp.x * z; S.view.y = m.y - dp.y * z;
  updateStatus(); draw();
});
const endTouch = e => {
  if (!touches.has(e.pointerId)) return;
  touches.delete(e.pointerId); clearTimeout(lpTimer);
  if (pinch) { e.stopImmediatePropagation(); if (!touches.size) pinch = null; }
};
window.addEventListener('pointerup', endTouch);
window.addEventListener('pointercancel', e => { endTouch(e); if (S.drag) { cancelDrag(); draw(); } });

cv.addEventListener('pointerdown', e => {
  hideCtx(); closeMenus();
  if (document.activeElement && document.activeElement !== document.body && document.activeElement !== $('#texteditor')) document.activeElement.blur();
  if (S.editing) { e.preventDefault(); finishTextEdit(); return; }
  const sp = screenPt(e), p = toDoc(sp);
  if (e.button === 2) return;
  cv.setPointerCapture(e.pointerId);
  if (e.button === 1 || S.space || S.tool === 'hand') {
    S.drag = { kind: 'pan', sx: sp.x, sy: sp.y, vx: S.view.x, vy: S.view.y }; setCursor('grabbing'); return;
  }
  e.preventDefault();
  const D = S.doc;
  switch (S.tool) {
    case 'select': {
      if (S.sel.length === 1) {
        const L = sel()[0];
        if (!L.locked) {
          const h = handleAt(L, sp);
          if (h === 'rot') { const c = center(L); S.drag = { kind: 'rotate', id: L.id, c, a0: Math.atan2(p.y - c.y, p.x - c.x), r0: L.rotation }; return; }
          if (h) { S.drag = { kind: 'resize', id: L.id, h, orig: JSON.parse(JSON.stringify(L)) }; return; }
        }
      } else if (S.sel.length > 1) {
        const h = groupHandleAt(sp);
        if (h) {
          const ls = sel().filter(l => !l.locked);
          if (ls.length) {
            S.drag = { kind: 'gresize', h, box: unionBox(sel()), orig: JSON.parse(JSON.stringify(ls)),
              prop: ls.every(l => l.type === 'image' || l.type === 'text') };
            return;
          }
        }
      }
      let L = topHit(p);
      const lab = (S.frameLabels || []).find(r => sp.x >= r.x && sp.x <= r.x + r.w && sp.y >= r.y && sp.y <= r.y + r.h);
      if (!L && lab) L = getL(lab.id);
      // 이미 선택한 프레임 안쪽 빈 곳을 끌면 프레임 이동
      if (!L) L = sel().find(l => l.type === 'frame' && !l.locked && insideFrame(l, p)) || null;
      if (L && L.locked) L = null;
      if (L) {
        let clickId = null;
        if (e.shiftKey) {
          if (S.sel.includes(L.id)) S.sel = S.sel.filter(i => i !== L.id); else S.sel.push(L.id);
        } else if (!S.sel.includes(L.id)) S.sel = [L.id];
        else clickId = L.id;
        if (e.altKey && S.sel.length) dup(0);
        // 프레임을 옮기면 하위 레이어도 함께
        const items = topMost(sel()).filter(l => !chainLocked(l));
        const moving = [...new Set(items.flatMap(subtree))];
        S.moveIds = new Set(moving.map(l => l.id));
        S.drag = { kind: 'move', start: p, items: items.map(l => l.id), orig: moving.map(l => ({ id: l.id, x: l.x, y: l.y })), moved: false, clickId, dupd: e.altKey };
        S.drag.box = unionBox(sel());
      } else {
        if (!e.shiftKey) S.sel = [];
        // 프레임 안 빈 곳에서 시작하면 그 프레임의 하위만 선택
        const cf = deepestFrameAt(p);
        S.drag = { kind: 'marquee', start: p, base: [...S.sel], ctx: cf ? cf.id : null }; S.marquee = { x: p.x, y: p.y, w: 0, h: 0 };
      }
      updateUI(); break;
    }
    case 'rect': case 'ellipse': case 'frame': {
      const L = baseLayer(S.tool, p.x, p.y, 1, 1);
      if (S.tool === 'frame') Object.assign(L, { fill: '#ffffff', fillOn: true, clip: true });
      else { L.strokeOn = S.shapeStroke > 0; L.strokeWidth = S.shapeStroke || 1; }
      const pf = deepestFrameAt(p); if (pf) L.parent = pf.id;
      D.layers.push(L); S.sel = [L.id]; S.drag = { kind: 'create', id: L.id, start: p }; break;
    }
    case 'line': {
      const L = Object.assign(baseLayer('line', p.x, p.y, 1, 1), { fillOn: false, strokeOn: true, stroke: S.stroke, strokeWidth: S.lineWidth, points: [[0, 0], [1, 1]], parent: deepestFrameAt(p)?.id || null });
      D.layers.push(L); S.sel = [L.id]; S.drag = { kind: 'line', id: L.id, start: p }; setPathFromPts(L, [p, p]); break;
    }
    case 'brush': {
      const L = Object.assign(baseLayer('path', p.x, p.y, 1, 1), { fillOn: false, strokeOn: true, stroke: S.brushColor, strokeWidth: S.brushSize, points: [[.5, .5]], parent: deepestFrameAt(p)?.id || null });
      D.layers.push(L); S.sel = [L.id]; S.drag = { kind: 'brush', id: L.id, pts: [p] }; setPathFromPts(L, [p]); break;
    }
    case 'text': {
      const ex = topHit(p);
      if (ex && ex.type === 'text') { startTextEdit(ex); return; }
      const L = Object.assign(baseLayer('text', p.x, p.y, 10, 10), {
        text: '', fontFamily: S.font, fontSize: S.fontSize, fontWeight: '600', italic: false, align: 'left',
        lineHeight: 1.2, letterSpacing: 0, fill: S.textColor, autoName: true, parent: deepestFrameAt(p)?.id || null,
      });
      fitText(L, false); L.y = p.y - L.h / 2;
      D.layers.push(L); S.sel = [L.id]; startTextEdit(L, true); return;
    }
    case 'eyedrop': pickColor(sp); return;
    case 'crop': {
      const r = S.crop;
      if (r) {
        const hnd = cropHandles().find(h => Math.abs(sp.x - h.x) < HS + 2 && Math.abs(sp.y - h.y) < HS + 2);
        if (hnd) { S.drag = { kind: 'cropResize', h: [hnd.hx, hnd.hy], o: { ...r } }; return; }
        if (p.x > r.x && p.x < r.x + r.w && p.y > r.y && p.y < r.y + r.h) { S.drag = { kind: 'cropMove', start: p, o: { ...r } }; return; }
      }
      S.drag = { kind: 'cropNew', start: p }; S.crop = { x: p.x, y: p.y, w: 0, h: 0 }; break;
    }
  }
  draw();
});

window.addEventListener('pointermove', e => {
  if (!S.doc) return;
  const sp = screenPt(e), p = toDoc(sp), d = S.drag;
  if (e.target === cv || d) $('#st-pos').textContent = `${Math.round(p.x)}, ${Math.round(p.y)}`;
  if (!d) {
    if (e.target !== cv) return;
    if (S.space || S.tool === 'hand') { setCursor(); return; }
    if (S.tool === 'select') {
      let cur = 'default';
      if (S.sel.length === 1 && !sel()[0].locked) {
        const L = sel()[0], h = handleAt(L, sp);
        if (h === 'rot') cur = 'grab'; else if (h) cur = resizeCursor(h[0], h[1], L.rotation);
      } else if (S.sel.length > 1) {
        const h = groupHandleAt(sp); if (h) cur = resizeCursor(h[0], h[1], 0);
      }
      const hv = topHit(p), lb = (S.frameLabels || []).find(r => sp.x >= r.x && sp.x <= r.x + r.w && sp.y >= r.y && sp.y <= r.y + r.h);
      const id = hv ? hv.id : lb ? lb.id : null;
      if (id !== S.hover) { S.hover = id; draw(); }
      setCursor(cur);
    } else if (S.tool === 'crop' && S.crop) {
      const hnd = cropHandles().find(h => Math.abs(sp.x - h.x) < HS + 2 && Math.abs(sp.y - h.y) < HS + 2);
      const r = S.crop;
      setCursor(hnd ? resizeCursor(hnd.hx, hnd.hy, 0) : (p.x > r.x && p.x < r.x + r.w && p.y > r.y && p.y < r.y + r.h) ? 'move' : 'crosshair');
    }
    return;
  }
  const L = d.id ? getL(d.id) : null;
  switch (d.kind) {
    case 'pan': S.view.x = d.vx + sp.x - d.sx; S.view.y = d.vy + sp.y - d.sy; break;
    case 'move': {
      let dx = p.x - d.start.x, dy = p.y - d.start.y;
      if (!d.moved && Math.hypot(dx, dy) * S.view.zoom < 3) return;
      if (e.shiftKey) { if (Math.abs(dx) > Math.abs(dy)) dy = 0; else dx = 0; }
      [dx, dy] = snapMove(d.box, dx, dy);
      if (!S.guides.some(g => g.v)) dx = Math.round(d.box.x + dx) - d.box.x;
      if (!S.guides.some(g => !g.v)) dy = Math.round(d.box.y + dy) - d.box.y;
      for (const o of d.orig) { const l = getL(o.id); if (l) { l.x = o.x + dx; l.y = o.y + dy; } }
      d.moved = true;
      { const f = deepestFrameAt(p, S.moveIds), cur = getL(d.items[0]); const fid = f ? f.id : null;
        S.dropFrame = fid && (!cur || (cur.parent || null) !== fid) ? fid : null; }
      break;
    }
    case 'resize': doResize(d, p, e); break;
    case 'gresize': doGroupResize(d, p, e); break;
    case 'rotate': {
      let a = d.r0 + (Math.atan2(p.y - d.c.y, p.x - d.c.x) - d.a0) / DEG;
      if (e.shiftKey) a = Math.round(a / 15) * 15;
      a = ((a + 180) % 360 + 360) % 360 - 180;
      L.rotation = a; break;
    }
    case 'create': {
      let w = p.x - d.start.x, h = p.y - d.start.y;
      if (e.shiftKey) { const m = Math.max(Math.abs(w), Math.abs(h)); w = Math.sign(w || 1) * m; h = Math.sign(h || 1) * m; }
      if (e.altKey) { L.x = d.start.x - Math.abs(w); L.y = d.start.y - Math.abs(h); L.w = Math.abs(w) * 2; L.h = Math.abs(h) * 2; }
      else { L.x = Math.min(d.start.x, d.start.x + w); L.y = Math.min(d.start.y, d.start.y + h); L.w = Math.abs(w); L.h = Math.abs(h); }
      L.x = Math.round(L.x); L.y = Math.round(L.y); L.w = Math.round(L.w); L.h = Math.round(L.h);
      L.w = Math.max(1, L.w); L.h = Math.max(1, L.h); break;
    }
    case 'line': {
      let q = p;
      if (e.shiftKey) {
        const dx = p.x - d.start.x, dy = p.y - d.start.y, len = Math.hypot(dx, dy);
        const a = Math.round(Math.atan2(dy, dx) / (45 * DEG)) * 45 * DEG;
        q = { x: d.start.x + Math.cos(a) * len, y: d.start.y + Math.sin(a) * len };
      }
      setPathFromPts(L, [d.start, q]); break;
    }
    case 'brush': {
      const last = d.pts[d.pts.length - 1];
      if (Math.hypot(p.x - last.x, p.y - last.y) * S.view.zoom > 1.5) { d.pts.push(p); setPathFromPts(L, d.pts); }
      break;
    }
    case 'marquee': {
      const m = { x: Math.min(d.start.x, p.x), y: Math.min(d.start.y, p.y), w: Math.abs(p.x - d.start.x), h: Math.abs(p.y - d.start.y) };
      S.marquee = m;
      const hits = S.doc.layers.filter(l => {
        if (!l.visible || l.locked || (l.parent || null) !== d.ctx) return false;
        const b = aabb(l);
        if (l.type === 'frame' && !l.parent) return b.x >= m.x && b.y >= m.y && b.x2 <= m.x + m.w && b.y2 <= m.y + m.h;  // 최상위 프레임은 완전히 감쌀 때만
        return b.x < m.x + m.w && b.x2 > m.x && b.y < m.y + m.h && b.y2 > m.y;
      }).map(l => l.id);
      S.sel = [...new Set([...d.base, ...hits])];
      break;
    }
    case 'cropNew': {
      let w = p.x - d.start.x, h = p.y - d.start.y; const r = cropRatio();
      if (r) h = Math.sign(h || 1) * Math.abs(w) / r;
      S.crop = clampCrop({ x: Math.min(d.start.x, d.start.x + w), y: Math.min(d.start.y, d.start.y + h), w: Math.abs(w), h: Math.abs(h) }); break;
    }
    case 'cropMove': {
      const L = cropTarget(), o = d.o;
      let x = o.x + p.x - d.start.x, y = o.y + p.y - d.start.y;
      if (L) { x = clamp(x, L.x, L.x + L.w - o.w); y = clamp(y, L.y, L.y + L.h - o.h); }
      S.crop = { ...o, x, y }; break;
    }
    case 'cropResize': {
      const o = d.o, [hx, hy] = d.h, r = cropRatio();
      let l = o.x, t = o.y, rr = o.x + o.w, b = o.y + o.h;
      if (hx < 0) l = Math.min(p.x, rr - 1); if (hx > 0) rr = Math.max(p.x, l + 1);
      if (hy < 0) t = Math.min(p.y, b - 1); if (hy > 0) b = Math.max(p.y, t + 1);
      if (r) {
        if (hx) { const nh = (rr - l) / r; if (hy < 0) t = b - nh; else if (hy > 0) b = t + nh; else { const cy = (t + b) / 2; t = cy - nh / 2; b = cy + nh / 2; } }
        else { const nw = (b - t) * r, cx = (l + rr) / 2; l = cx - nw / 2; rr = cx + nw / 2; }
      }
      S.crop = clampCrop({ x: l, y: t, w: rr - l, h: b - t }); break;
    }
  }
  scheduleSync(); draw();
});

window.addEventListener('pointerup', e => {
  const d = S.drag; if (!d) return;
  S.drag = null; S.guides = []; S.moveIds = null; S.dropFrame = null;
  const L = d.id ? getL(d.id) : null;
  switch (d.kind) {
    case 'pan': setCursor(); break;
    case 'move':
      S.dropFrame = null;
      if (d.moved) {
        // 놓은 자리의 가장 안쪽 프레임으로 들어가거나, 밖이면 최상위로 나옴
        const f = deepestFrameAt(toDoc(screenPt(e)), new Set(d.orig.map(o => o.id)));
        let n = 0; for (const id of d.items) { const it = getL(id); if (it && setParent(it, f)) n++; }
        if (n) toast(f ? `${f.name} 안으로 넣음` : '프레임 밖으로 꺼냄');
      }
      if (d.moved || d.dupd) commit();
      else if (d.clickId && !e.shiftKey) { S.sel = [d.clickId]; updateUI(); }
      break;
    case 'resize': case 'rotate': case 'gresize': commit(); break;
    case 'create':
      if (L.w < 3 && L.h < 3) { L.w = L.h = 100; L.x = d.start.x - 50; L.y = d.start.y - 50; }
      if (L.type === 'frame') {
        // 새 프레임이 완전히 감싼 레이어는 그 프레임의 하위로 (Figma처럼)
        const fb = aabb(L);
        for (const l of kidsOf(L.parent)) {
          if (l === L || l.locked) continue;
          const b = aabb(l);
          if (b.x >= fb.x && b.y >= fb.y && b.x2 <= fb.x2 && b.y2 <= fb.y2) l.parent = L.id;
        }
      }
      setTool('select'); commit(); break;
    case 'line':
      if (L.w < 3 && L.h < 3) { S.doc.layers = S.doc.layers.filter(l => l !== L); S.sel = []; }
      setTool('select'); commit(); break;
    case 'brush': commit(); break;
    case 'marquee': S.marquee = null; updateUI(); break;
    case 'cropNew': if (!S.crop || S.crop.w < 2 || S.crop.h < 2) { const L = cropTarget(); if (L) S.crop = { x: L.x, y: L.y, w: L.w, h: L.h }; } break;
  }
  draw();
});

cv.addEventListener('dblclick', e => {
  if (S.tool !== 'select') return;
  const L = topHit(toDoc(screenPt(e)));
  if (L && L.type === 'text') startTextEdit(L);
});

cv.addEventListener('wheel', e => {
  e.preventDefault();
  const sp = screenPt(e), m = e.deltaMode === 1 ? 16 : 1;
  if (e.ctrlKey || e.metaKey) zoomAt(S.view.zoom * Math.exp(-e.deltaY * m * .01), sp);
  else {
    if (e.shiftKey && !e.deltaX) S.view.x -= e.deltaY * m;
    else { S.view.x -= e.deltaX * m; S.view.y -= e.deltaY * m; }
    draw();
  }
}, { passive: false });

function pickColor(sp) {
  render();
  const px = ctx.getImageData(Math.floor(sp.x * dpr), Math.floor(sp.y * dpr), 1, 1).data;
  const hex = '#' + [px[0], px[1], px[2]].map(v => v.toString(16).padStart(2, '0')).join('');
  const ls = sel();
  if (ls.length) {
    ls.forEach(L => { if (L.type === 'path' || L.type === 'line') L.stroke = hex; else if (L.type !== 'image') { L.fill = hex; L.fillOn = true; } });
    commit();
  } else { S.fill = hex; S.textColor = hex; S.brushColor = hex; syncOptions(); }
  toast(`색상 ${hex.toUpperCase()}` + (S.doc.colorMode === 'cmyk' ? ` · ${fmtCmyk(rgbToCmyk(...hexToRgb(hex)))}` : ''));
}

/* ---------------- text editing ---------------- */
const ta = $('#texteditor');
function positionEditor() {
  const L = getL(S.editing); if (!L) return;
  const z = S.view.zoom, p = toScreen({ x: L.x, y: L.y });
  Object.assign(ta.style, {
    left: p.x + 'px', top: p.y + 'px', width: (L.w + L.fontSize) * z + 'px', height: L.h * z + 'px',
    font: `${L.italic ? 'italic ' : ''}${L.fontWeight} ${L.fontSize * z}px ${fontStack(L.fontFamily)}`,
    lineHeight: L.lineHeight, letterSpacing: (L.letterSpacing || 0) * z + 'px', color: L.fill, textAlign: L.align,
    transform: `rotate(${L.rotation}deg)`, transformOrigin: `${L.w * z / 2}px ${L.h * z / 2}px`,
  });
  if (L.align === 'center') ta.style.left = p.x - L.fontSize * z / 2 + 'px';
  if (L.align === 'right') ta.style.left = p.x - L.fontSize * z + 'px';
}
function startTextEdit(L, isNew) {
  S.editing = L.id; S.sel = [L.id]; ta.value = L.text || '';
  ta.style.display = 'block'; positionEditor(); updateUI();
  ta.focus(); if (!isNew) ta.select();
  setTimeout(() => { if (S.editing && document.activeElement !== ta) ta.focus(); }, 0);
}
function finishTextEdit() {
  if (!S.editing) return;
  const L = getL(S.editing); S.editing = null; ta.style.display = 'none'; ta.blur();
  if (L) {
    if (!(L.text || '').trim()) { S.doc.layers = S.doc.layers.filter(l => l !== L); S.sel = []; }
    else if (L.autoName) L.name = L.text.split('\n')[0].slice(0, 30);
  }
  if (S.tool === 'text') setTool('select');
  commit();
}
ta.addEventListener('input', () => { const L = getL(S.editing); if (!L) return; L.text = ta.value; fitText(L); positionEditor(); scheduleSync(); draw(); });
ta.addEventListener('keydown', e => {
  e.stopPropagation();
  if (e.key === 'Escape' || (e.key === 'Enter' && (e.ctrlKey || e.metaKey))) { e.preventDefault(); finishTextEdit(); }
});
ta.addEventListener('blur', () => setTimeout(() => { if (S.editing && document.activeElement !== ta) finishTextEdit(); }, 0));

/* ---------------- keyboard ---------------- */
let nudgeT = 0;
const typing = t => t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable);
window.addEventListener('keydown', e => {
  if (typing(e.target) || $('dialog[open]')) return;
  const mod = e.ctrlKey || e.metaKey, k = e.key.toLowerCase();
  if (e.code === 'Space') { if (!S.space) { S.space = true; setCursor(); } e.preventDefault(); return; }
  if (mod) {
    const map = {
      z: () => e.shiftKey ? redo() : undo(), y: redo, d: () => dup(), a: selectAll, s: saveProject, e: openExport,
      c: copy, x: () => { copy(); del(); },
      i: () => e.altKey && openSize(), o: () => $('#file-open').click(), k: () => e.shiftKey && $('#file-place').click(),
      0: zoomFit, 1: () => zoomAt(1), '=': zoomIn, '+': zoomIn, '-': zoomOut,
      ']': () => e.shiftKey ? front() : forward(), '[': () => e.shiftKey ? back() : backward(),
      g: () => e.altKey ? frameSelection() : e.shiftKey ? unframe() : null,
      '}': front, '{': back,
    };
    if (map[k]) { e.preventDefault(); map[k](); }
    return;
  }
  if (e.altKey) return;
  if (e.shiftKey && k === 'h') { flip('flipX'); return; }
  if (e.shiftKey && k === 'v') { flip('flipY'); return; }
  if (e.shiftKey && e.code === 'Digit2') { zoomSel(); return; }
  if (e.shiftKey && e.code === 'Digit1') { zoomFit(); return; }
  if (e.shiftKey && k === 'f') { openPrint(); return; }
  if (TOOL_KEYS[k]) { setTool(TOOL_KEYS[k]); return; }
  if (S.tool === 'brush' && (k === '[' || k === ']')) { S.brushSize = clamp(S.brushSize + (k === ']' ? 2 : -2), 1, 400); syncOptions(); return; }
  switch (e.key) {
    case 'Delete': case 'Backspace': e.preventDefault(); del(); break;
    case 'Escape':
      if (S.drag) { cancelDrag(); draw(); break; }
      if (S.tool === 'crop') cropCancel(); else if (S.sel.length) { S.sel = []; updateUI(); } else setTool('select');
      break;
    case 'Enter':
      if (S.tool === 'crop') cropApply();
      else if (e.shiftKey) selectParent();
      else if (S.sel.length === 1 && sel()[0].type === 'frame') selectChildren();
      else if (S.sel.length === 1 && sel()[0].type === 'text') startTextEdit(sel()[0]);
      break;
    case 'ArrowLeft': case 'ArrowRight': case 'ArrowUp': case 'ArrowDown': {
      if (!S.sel.length) return; e.preventDefault();
      const n = e.shiftKey ? 10 : 1;
      const dx = e.key === 'ArrowLeft' ? -n : e.key === 'ArrowRight' ? n : 0, dy = e.key === 'ArrowUp' ? -n : e.key === 'ArrowDown' ? n : 0;
      sel().forEach(L => { if (!L.locked) { L.x += dx; L.y += dy; } });
      clearTimeout(nudgeT); nudgeT = setTimeout(commit, 350); scheduleSync(); draw(); break;
    }
  }
});
window.addEventListener('keyup', e => { if (e.code === 'Space') { S.space = false; setCursor(); } });
window.addEventListener('blur', () => { S.space = false; });

/* ---------------- paste / drop ---------------- */
document.addEventListener('paste', e => {
  if (typing(e.target) || $('dialog[open]')) return;
  const files = [...(e.clipboardData?.files || [])].filter(f => f.type.startsWith('image/'));
  if (files.length) { e.preventDefault(); handleFiles(files); return; }
  const html = e.clipboardData?.getData('text/plain');
  if (S.clip) { e.preventDefault(); pasteLayers(); return; }
  if (html && /^data:image\//.test(html.trim())) { addImageSrc(html.trim(), '붙여넣은 이미지'); }
});
let dragDepth = 0;
const vp = $('#viewport');
vp.addEventListener('dragenter', e => { if (e.dataTransfer?.types?.includes('Files')) { e.preventDefault(); dragDepth++; $('#dropzone').classList.add('on'); } });
vp.addEventListener('dragover', e => { if (e.dataTransfer?.types?.includes('Files')) e.preventDefault(); });
vp.addEventListener('dragleave', () => { if (--dragDepth <= 0) { dragDepth = 0; $('#dropzone').classList.remove('on'); } });
vp.addEventListener('drop', e => {
  if (!e.dataTransfer?.files?.length) return;
  e.preventDefault(); dragDepth = 0; $('#dropzone').classList.remove('on');
  handleFiles(e.dataTransfer.files, toDoc(screenPt(e)));
});
$('#file-open').addEventListener('change', async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  if (/\.json$/i.test(f.name)) { loadProjectText(await f.text()); return; }
  if (!f.type.startsWith('image/')) { toast('지원하지 않는 파일입니다'); return; }
  await handleFiles([f]);
});
$('#file-place').addEventListener('change', async e => { const fs = [...e.target.files]; e.target.value = ''; if (fs.length) handleFiles(fs); });

/* ---------------- context menu ---------------- */
const ctxEl = $('#ctxmenu');
function hideCtx() { ctxEl.classList.remove('on'); }
cv.addEventListener('contextmenu', e => {
  e.preventDefault();
  if (Date.now() - lastCtx < 700) return;
  lastCtx = Date.now();
  if (S.editing) finishTextEdit();
  const sp = screenPt(e), L = topHit(toDoc(sp));
  if (L && !S.sel.includes(L.id)) { S.sel = [L.id]; updateUI(); }
  const has = S.sel.length > 0, img = sel().some(l => l.type === 'image');
  const it = (a, t, k = '', on = true) => `<button data-action="${a}" ${on ? '' : 'disabled'}>${t}${k ? `<kbd>${k}</kbd>` : ''}</button>`;
  ctxEl.innerHTML = has
    ? it('copy', '복사', 'Ctrl C') + it('paste', '붙여넣기', 'Ctrl V') + it('dup', '복제', 'Ctrl D') + it('del', '삭제', 'Del') + '<hr>'
    + it('front', '맨 앞으로', 'Ctrl ⇧ ]') + it('forward', '앞으로', 'Ctrl ]') + it('backward', '뒤로', 'Ctrl [') + it('back', '맨 뒤로', 'Ctrl ⇧ [') + '<hr>'
    + it('flipX', '좌우 반전', '⇧ H') + it('flipY', '상하 반전', '⇧ V')
    + (img ? '<hr>' + it('cropTool', '자르기', 'C', S.sel.length === 1) + it('imgNatural', '원본 크기로') + (sel().some(l => l.crop) ? it('uncrop', '자르기 해제') : '') : '')
    + '<hr>' + it('frameSelection', '프레임으로 묶기', 'Ctrl Alt G')
    + (sel().some(l => l.type === 'frame') ? it('selectChildren', '하위 선택', 'Enter') + it('unframe', '프레임 해제', 'Ctrl ⇧ G') + it('exportSel', '프레임 내보내기') : '')
    + (parentOf(sel()[0]) ? it('selectParent', '부모 프레임 선택', '⇧ Enter') : '')
    + (sel().some(l => l.type === 'frame' && l.print) ? '<hr>' + it('exportFramePDF', 'PDF로 내보내기 (인쇄용)') + it('frameRotate', '가로 ↔ 세로') : '')
    + '<hr>' + it('imageSize', '크기 조정…', 'Ctrl Alt I') + it('zoomSel', '선택 영역 확대', '⇧ 2')
    : it('paste', '붙여넣기', 'Ctrl V') + it('place', '이미지 가져오기…') + it('selectAll', '모두 선택', 'Ctrl A') + '<hr>'
    + it('imageSize', '크기 조정…') + it('zoomFit', '전체 보기', '⇧ 1');
  ctxEl.classList.add('on');
  const r = vp.getBoundingClientRect(), mw = 240, mh = ctxEl.offsetHeight;
  ctxEl.style.left = Math.min(sp.x, r.width - mw) + 'px'; ctxEl.style.top = Math.min(sp.y, r.height - mh - 6) + 'px';
});

/* ---------------- actions ---------------- */
const A = {
  newDoc: openNew, open: () => $('#file-open').click(), place: () => $('#file-place').click(),
  save: saveProject, export: openExport, undo, redo, copy, paste: pasteAction, dup: () => dup(), del, selectAll,
  front, forward, backward, back, flipX: () => flip('flipX'), flipY: () => flip('flipY'),
  imageSize: openSize, cropTool: () => setTool('crop'), cropApply, cropCancel, uncrop,
  zoomFit, zoom100: () => zoomAt(1), zoomIn, zoomOut,
  frameSelection, unframe, selectChildren, selectParent,
  printTemplate: openPrint, converter: () => openConverter(), frameRotate, toggleUnit: () => { S.doc.unit = isMM() ? 'px' : 'mm'; commit(); toast(isMM() ? `단위: mm (${docDpi()} dpi 기준)` : '단위: px'); },
  exportFramePDF: () => { openExport(); if (S.sel.length) { $('#ex-scope-sel').checked = true; EX.fmt = 'pdf'; updateExport(); } },
  zoomSel, toggleLeft: () => togglePanel('left'), toggleRight: () => togglePanel('right'), closePanels,
  toggleLock: () => { const ls = sel(); if (!ls.length) return; const v = !ls[0].locked; ls.forEach(l => l.locked = v); commit(); toast(v ? '잠금' : '잠금 해제'); },
  toggleVis: () => { const ls = sel(); if (!ls.length) return; const v = !ls[0].visible; ls.forEach(l => l.visible = v); commit(); },
  toggleSnap: () => { S.snap = !S.snap; syncOptions(); toast(S.snap ? '스냅 켜짐' : '스냅 꺼짐'); },
  imgNatural: imageFit, resetFilters,
  al: () => align('l'), ac: () => align('c'), ar: () => align('r'), at: () => align('t'), am: () => align('m'), ab: () => align('b'),
  dh: () => distribute('h'), dv: () => distribute('v'),
  lockRatio: () => { S.lockRatio = !S.lockRatio; $$('[data-action=lockRatio]').forEach(b => b.classList.toggle('on', S.lockRatio)); },
  exportSel: () => { openExport(); if (S.sel.length) { $('#ex-scope-sel').checked = true; updateExport(); } },
};
document.addEventListener('click', e => {
  const b = e.target.closest('[data-action]');
  if (b) { closeMenus(); hideCtx(); A[b.dataset.action]?.(b); return; }
  const mb = e.target.closest('.mbtn');
  if (mb) { const m = mb.parentElement, was = m.classList.contains('open'); closeMenus(); if (!was) m.classList.add('open'); return; }
  if (!e.target.closest('.dropdown') && Date.now() - lastCtx > 700) { closeMenus(); hideCtx(); }
});
$$('.mbtn').forEach(b => b.addEventListener('mouseenter', () => {
  if ($('.menu.open') && !b.parentElement.classList.contains('open')) { closeMenus(); b.parentElement.classList.add('open'); }
}));
/* 모바일: 메뉴 다섯 개를 ☰ 하나로 */
$('#mmenu-dd').innerHTML = $$('.menus .menu:not(.mmenu)').map(m =>
  `<div class="dd-head">${m.querySelector('.mbtn').textContent}</div>` + m.querySelector('.dropdown').innerHTML).join('');
function closeMenus() { $$('.menu.open').forEach(m => m.classList.remove('open')); }
$$('#tools [data-tool]').forEach(b => b.addEventListener('click', () => setTool(b.dataset.tool)));

/* ---------------- new document ---------------- */
function openNew() {
  if (S.editing) finishTextEdit();
  if (S.doc.layers.length && !confirm('현재 작업을 닫고 새 문서를 만들까요?\n(저장하지 않은 내용은 사라집니다)')) return;
  S.doc = makeDoc(); S.sel = []; S.crop = null; S.cropId = null;
  resetHistory(); setTool('select'); zoomFit(); autosave(); updateUI();
}

/* size dialog events */
$('#dlg-size').addEventListener('click', e => {
  const t = e.target.closest('button'); if (!t) return;
  if (t.id === 'sz-link') { SZ.link = !SZ.link; updateSizeDlg(); }
  if (t.dataset.pct) { const p = +t.dataset.pct / 100; $('#sz-w').value = Math.round(SZ.box.w * p); $('#sz-h').value = Math.round(SZ.box.h * p); updateSizeDlg(); }
});
$('#sz-w').addEventListener('input', () => { if (SZ.link) $('#sz-h').value = Math.max(1, Math.round(+$('#sz-w').value * SZ.box.h / SZ.box.w)); updateSizeDlg(); });
$('#sz-h').addEventListener('input', () => { if (SZ.link) $('#sz-w').value = Math.max(1, Math.round(+$('#sz-h').value * SZ.box.w / SZ.box.h)); updateSizeDlg(); });
$('#sz-ok').addEventListener('click', applySize);

/* export dialog events */
$('#ex-fmt').addEventListener('click', e => { const b = e.target.closest('[data-fmt]'); if (b) { EX.fmt = b.dataset.fmt; updateExport(); } });
$('#dlg-export').addEventListener('change', updateExport);
$('#ex-q').addEventListener('input', () => $('#ex-q-out').textContent = Math.round($('#ex-q').value * 100));
$('#ex-ok').addEventListener('click', doExport);
$('#ex-pdfcs').addEventListener('click', e => { const b = e.target.closest('[data-pdfcs]'); if (b) { EX.pdfcs = b.dataset.pdfcs; updateExport(); } });
$('#ex-transparent').addEventListener('change', e => { S.doc.transparent = e.target.checked; autosave(); updateExport(); });
$('#ex-bg').addEventListener('input', e => { S.doc.background = e.target.value; S.doc.transparent = false; $('#ex-transparent').checked = false; autosave(); updateExport(); });

/* ---------------- options bar ---------------- */
function renderOptions() {
  const t = S.tool, [name, hint] = TOOL_INFO[t];
  let h = `<span class="ob-tool">${name}</span>`;
  if (t === 'select') h += `<label class="chk"><input type="checkbox" data-opt="snap"> 스냅</label>`;
  if (t === 'rect' || t === 'ellipse') h += `<label>채우기 <input type="color" data-opt="fill"></label><label>선 <input type="color" data-opt="stroke"></label><label>선 두께 <input type="number" min="0" max="500" data-opt="shapeStroke"></label>`;
  if (t === 'line') h += `<label>색 <input type="color" data-opt="stroke"></label><label>두께 <input type="number" min="1" max="500" data-opt="lineWidth"></label>`;
  if (t === 'brush') h += `<label>색 <input type="color" data-opt="brushColor"></label><label>크기 <input type="range" min="1" max="200" data-opt="brushSize"><output data-optout="brushSize"></output></label>`;
  if (t === 'text') h += `<label>글꼴 <select data-opt="font">${FONTS.map(f => `<option>${f[0]}</option>`).join('')}</select></label><label>크기 <input type="number" min="1" data-opt="fontSize"></label><label>색 <input type="color" data-opt="textColor"></label>`;
  if (t === 'frame') h += `<label>크기 <select data-framepreset><option value="">직접 그리기</option>${SCREEN_PRESETS.map(([n, w, hh], i) => `<option value="${i}">${n} · ${w}×${hh}</option>`).join('')}</select></label><button class="sm" data-action="printTemplate">인쇄물 템플릿…</button>`;
  if (t === 'crop') h += `<label>비율 <select data-opt="cropRatio"><option value="0">자유</option><option value="orig">원본 비율</option><option value="1">1:1</option><option value="0.8">4:5</option><option value="1.3333">4:3</option><option value="1.7778">16:9</option><option value="0.5625">9:16</option></select></label><button class="sm primary" data-action="cropApply">적용 ↵</button><button class="sm" data-action="cropCancel">취소</button>`;
  h += `<span class="ob-hint">${hint}</span>`;
  $('#optionsbar').innerHTML = h; syncOptions();
}
function syncOptions() {
  $$('#optionsbar [data-opt]').forEach(i => { const v = S[i.dataset.opt]; if (i.type === 'checkbox') i.checked = !!v; else i.value = v; });
  $$('#optionsbar [data-optout]').forEach(o => o.textContent = S[o.dataset.optout]);
}
const SCREEN_PRESETS = [['Instagram 정사각', 1080, 1080], ['Instagram 세로', 1080, 1350], ['스토리 · 릴스', 1080, 1920], ['YouTube 썸네일', 1280, 720],
  ['FHD', 1920, 1080], ['iPhone 16', 393, 852], ['Android', 412, 917], ['데스크톱', 1440, 1024], ['OG 이미지', 1200, 630]];
$('#optionsbar').addEventListener('change', e => {
  const s2 = e.target.closest('[data-framepreset]'); if (!s2 || s2.value === '') return;
  const [n, w, h] = SCREEN_PRESETS[+s2.value], b = contentBox();
  const x = b ? Math.round(b.x2 + 200) : Math.round(viewCenter().x - w / 2), y = b ? Math.round(b.y) : Math.round(viewCenter().y - h / 2);
  const F = Object.assign(baseLayer('frame', x, y, w, h), { name: n, fill: '#ffffff', fillOn: true, clip: true });
  S.doc.layers.push(F); S.sel = [F.id]; setTool('select'); commit(); zoomSel();
});
$('#optionsbar').addEventListener('input', e => {
  const i = e.target, k = i.dataset.opt; if (!k) return;
  S[k] = i.type === 'checkbox' ? i.checked : (i.type === 'number' || i.type === 'range') ? (parseFloat(i.value) || 0) : i.value;
  if (k === 'cropRatio' && S.crop && cropRatio()) {
    const r = cropRatio(), c = S.crop, cx = c.x + c.w / 2, cy = c.y + c.h / 2;
    let w = c.w, h = w / r; if (h > c.h) { h = c.h; w = h * r; }
    S.crop = { x: cx - w / 2, y: cy - h / 2, w, h };
  }
  syncOptions(); draw();
});

/* ---------------- properties panel ---------------- */
const getVal = (o, p) => p.split('.').reduce((a, k) => a == null ? a : a[k], o);
function setVal(o, p, v) { const ks = p.split('.'), last = ks.pop(); const t = ks.reduce((a, k) => a[k], o); if (t) t[last] = v; }
const TEXT_PROPS = new Set(['fontSize', 'fontFamily', 'fontWeight', 'italic', 'lineHeight', 'letterSpacing', 'text', 'align']);

const F = {
  num: (lab, prop, o = {}) => `<label class="f"><span class="scrub" title="좌우로 드래그해서 조절">${lab}</span><input type="number" data-prop="${prop}" step="${o.len && isMM() ? .1 : (o.step ?? 1)}"${o.len ? ' data-len' : ''}${o.min != null ? ` min="${o.min}"` : ''}${o.max != null ? ` max="${o.max}"` : ''}${o.scale ? ` data-scale="${o.scale}"` : ''}></label>`,
  range: (lab, prop, min, max, step = 1, unit = '', scale = '') => `<label class="r"><span>${lab}</span><input type="range" data-prop="${prop}" min="${min}" max="${max}" step="${step}"${scale ? ` data-scale="${scale}"` : ''}><output data-out="${prop}" data-unit="${unit}"${scale ? ` data-scale="${scale}"` : ''}></output></label>`,
  color: prop => `<span class="clr"><input type="color" data-prop="${prop}"><input type="text" class="hex" data-prop="${prop}" data-hex maxlength="7" spellcheck="false"></span>`
    + (S.doc.colorMode === 'cmyk' ? `<div class="cmyk" data-cmyk="${prop}">${['C', 'M', 'Y', 'K'].map((c, i) => `<label class="f"><span>${c}</span><input type="number" min="0" max="100" step="1" data-cmykch="${i}"></label>`).join('')}</div>` : ''),
  check: (prop, lab = '') => `<label class="chk"><input type="checkbox" data-prop="${prop}">${lab}</label>`,
  select: (prop, opts) => `<select data-prop="${prop}" style="width:100%">${opts.map(([v, l]) => `<option value="${v}">${esc(l)}</option>`).join('')}</select>`,
  seg: (prop, opts) => `<div class="seg">${opts.map(([v, l, t]) => `<button type="button" data-setprop="${prop}" data-val="${v}" title="${t || ''}">${l}</button>`).join('')}</div>`,
};
let propsKey = '';
function renderProps() {
  const ls = sel(), L = ls[0], D = S.doc;
  const key = (ls.length ? ls.map(l => l.id + l.type + (l.locked ? 'L' : '') + (l.visible ? '' : 'H') + (l.crop ? 'C' : '') + (l.parent || '') + (l.type === 'frame' ? kidsOf(l.id).length : '')).join() : 'doc' + S.doc.layers.length) + (S.doc.unit || 'px') + (S.doc.colorMode || 'rgb');
  if (key === propsKey && $('#props').children.length) { syncProps(); return; }
  propsKey = key;
  let h = '';
  if (!ls.length) {
    const cb = contentBox(), n = S.doc.layers.length;
    h += `<div class="sec-title"><span class="nm">캔버스</span><span class="tag">${n ? n + '개 레이어' : '비어 있음'}</span></div>
    <div class="sec"><h4>이름</h4><input type="text" data-prop="doc.name" style="width:100%"></div>
    <div class="sec"><h4>이미지 추가</h4><p class="muted">여러 장을 한꺼번에 끌어다 놓거나 Ctrl V 로 붙여넣을 수 있어요. 캔버스는 끝이 없어서 어디에 두어도 보입니다.</p>
      <button class="btn full" data-action="place">이미지 가져오기…</button></div>
    ${cb ? `<div class="sec"><h4>전체 영역</h4><p class="muted" style="margin:0 0 8px" id="cbsize"></p>
      <div class="btnrow"><button class="btn" data-action="zoomFit">전체 보기</button><button class="btn" data-action="imageSize">크기 조정…</button></div></div>` : ''}
    <div class="sec"><h4>인쇄 · 단위</h4>
      <div class="row"><span class="lbl">단위</span>${F.seg('doc.unit', [['px', 'px'], ['mm', 'mm']])}<label class="f" style="width:96px"><span>dpi</span><input type="number" min="1" max="2400" step="1" data-prop="doc.dpi"></label></div>
      <div class="row"><span class="lbl">색상 값</span>${F.seg('doc.colorMode', [['rgb', 'RGB'], ['cmyk', 'CMYK']])}</div>
      <div class="btnrow" style="margin-top:8px"><button class="btn" data-action="printTemplate">인쇄물 템플릿…</button><button class="btn" data-action="converter">변환기…</button></div>
    </div>
    <div class="sec"><h4>내보낼 때 배경 ${F.check('doc.transparent', '투명')}</h4>${F.color('doc.background')}</div>
    <div class="sec"><h4>내보내기</h4><button class="btn full" data-action="export">PNG · JPG · WEBP 내보내기</button></div>`;
  } else {
    const types = new Set(ls.map(l => l.type)), one = ls.length === 1;
    const has = t => types.has(t), only = (...t) => [...types].every(x => t.includes(x));
    const P = one ? parentOf(L) : null;
    h += `<div class="sec-title"><span class="nm">${one ? esc(L.name) : `${ls.length}개 레이어`}</span><span class="tag">${one ? TYPE_NAME[L.type] : ''}</span>
      ${P ? `<button class="parent-link" data-action="selectParent" title="부모 프레임 선택 (Shift Enter)">↖ ${esc(P.name)}</button>` : ''}
      <div class="qa">
        <button data-action="forward" title="앞으로 (Ctrl ])">${IC.up}</button><button data-action="backward" title="뒤로 (Ctrl [)">${IC.down}</button>
        <button data-action="toggleVis" title="보이기/숨기기">${L.visible ? IC.eye : IC.eyeOff}</button>
        <button data-action="toggleLock" title="잠금">${L.locked ? IC.lock : IC.unlock}</button>
        <button data-action="dup" title="복제 (Ctrl D)">${IC.dup}</button><button data-action="del" class="danger" title="삭제 (Del)">${IC.trash}</button>
      </div></div>`;
    if (ls.length >= 2) h += `<div class="sec"><div class="iconbtns">
      <button data-action="al" title="왼쪽 정렬">${IC.al}</button><button data-action="ac" title="가로 가운데">${IC.ac}</button><button data-action="ar" title="오른쪽 정렬">${IC.ar}</button>
      <button data-action="at" title="위쪽 정렬">${IC.at}</button><button data-action="am" title="세로 가운데">${IC.am}</button><button data-action="ab" title="아래쪽 정렬">${IC.ab}</button>
      ${ls.length >= 3 ? `<button data-action="dh" title="가로 간격 균등">${IC.dh}</button><button data-action="dv" title="세로 간격 균등">${IC.dv}</button>` : ''}
    </div></div>`;
    if (one) {
      h += `<div class="sec"><h4>위치 · 크기 <span class="unit-tag">${isMM() ? `mm · ${lenDpi(L)}dpi` : 'px'}</span></h4>
        <div class="grid2">${F.num('X', 'x', { len: 1 })}${F.num('Y', 'y', { len: 1 })}</div>
        ${L.type !== 'text' ? `<div class="row" style="gap:6px">${F.num('W', 'w', { min: 0, len: 1 })}<button class="linkbtn ${S.lockRatio ? 'on' : ''}" data-action="lockRatio" title="비율 고정">${IC.link}</button>${F.num('H', 'h', { min: 0, len: 1 })}</div>` : ''}
        <div class="row" style="gap:6px">${L.type === 'frame' ? '' : F.num('↻', 'rotation', { step: 1 })}
          <div class="iconbtns"><button data-action="flipX" title="좌우 반전">${IC.fx}</button><button data-action="flipY" title="상하 반전">${IC.fy}</button></div></div>
      </div>`;
    } else {
      h += `<div class="sec"><h4>변형</h4><div class="iconbtns" style="justify-content:flex-start"><button data-action="flipX" title="좌우 반전">${IC.fx}</button><button data-action="flipY" title="상하 반전">${IC.fy}</button></div></div>`;
    }
    if (one && L.type === 'frame') {
      const nk = kidsOf(L.id).length;
      h += `<div class="sec"><h4>프레임</h4>
        <div class="row">${F.check('clip', '내용 자르기')}<span class="muted" style="margin-left:auto">하위 ${nk}개</span></div>
        <div class="btnrow">${nk ? `<button class="btn" data-action="selectChildren">하위 선택</button>` : ''}<button class="btn" data-action="unframe">프레임 해제</button><button class="btn" data-action="exportSel">내보내기</button></div>
      </div>`;
    }
    if (one && L.type === 'frame' && L.print) {
      h += `<div class="sec"><h4>인쇄 규격</h4>
        <div class="frsize" id="fr-size"></div>
        <div class="grid2" style="margin-top:8px">
          <label class="f"><span>해상도</span><select data-frame="dpi">${[72, 96, 150, 200, 300, 350, 400, 600].map(v => `<option value="${v}">${v} dpi</option>`).join('')}${[72, 96, 150, 200, 300, 350, 400, 600].includes(L.print.dpi) ? '' : `<option value="${L.print.dpi}">${L.print.dpi} dpi</option>`}</select></label>
          <label class="f"><span>재단 여백</span><input type="number" min="0" max="50" step="0.5" data-frame="bleed"></label>
        </div>
        <p class="muted" id="fr-px" style="margin:8px 0"></p>
        <div class="btnrow"><button class="btn" data-action="frameRotate">가로 ↔ 세로</button><button class="btn" data-action="exportFramePDF">PDF 내보내기</button><button class="btn" data-action="exportSel">PNG · JPG</button></div>
      </div>`;
    }
    h += `<div class="sec"><h4>레이어</h4>${F.range('불투명도', 'opacity', 0, 100, 1, '%', 100)}
      <div class="row"><span class="lbl">혼합</span>${F.select('blend', BLENDS)}</div></div>`;
    if (has('text')) {
      h += `<div class="sec"><h4>텍스트</h4>
        <div class="row">${F.select('fontFamily', FONTS.map(f => [f[0], f[0]]))}</div>
        <div class="grid2">${F.select('fontWeight', WEIGHTS)}${F.num('크기', 'fontSize', { min: 1 })}</div>
        <div class="grid2" style="margin-top:6px">${F.num('행간', 'lineHeight', { step: .05, min: .5 })}${F.num('자간', 'letterSpacing', { step: .5 })}</div>
        <div class="row">${F.seg('align', [['left', IC.tl, '왼쪽'], ['center', IC.tc, '가운데'], ['right', IC.tr, '오른쪽']])}${F.seg('italic', [['true', '<i>I</i>', '기울임']])}</div>
        ${one ? `<textarea class="textcontent" data-prop="text" rows="2"></textarea>` : ''}
      </div>`;
    }
    if (only('rect', 'ellipse', 'text', 'frame')) h += `<div class="sec"><h4>${only('frame') ? '종이 색' : '채우기'} ${F.check('fillOn')}</h4>${F.color('fill')}</div>`;
    if (only('rect', 'ellipse', 'text', 'image')) {
      h += `<div class="sec"><h4>선 ${F.check('strokeOn')}</h4><div class="row">${F.color('stroke')}<div style="width:80px">${F.num('두께', 'strokeWidth', { min: 0, step: .5 })}</div></div></div>`;
    }
    if (only('path', 'line')) h += `<div class="sec"><h4>선</h4><div class="row">${F.color('stroke')}<div style="width:80px">${F.num('두께', 'strokeWidth', { min: .5, step: .5 })}</div></div>
      <div class="row"><span class="lbl">끝 모양</span>${F.seg('cap', [['round', '둥글게'], ['butt', '평평'], ['square', '사각']])}</div></div>`;
    if (only('rect', 'image', 'frame')) h += `<div class="sec"><h4>모서리</h4>${F.range('반경', 'radius', 0, 500, 1, 'px')}</div>`;
    if (only('image')) {
      h += `<div class="sec"><h4>이미지</h4>
        <div class="btnrow">${one ? `<button class="btn" data-action="cropTool">자르기</button>` : ''}${ls.some(l => l.crop) ? `<button class="btn" data-action="uncrop">자르기 해제</button>` : ''}<button class="btn" data-action="imgNatural">원본 크기</button></div>
        ${one ? `<p class="muted" style="margin:8px 0 0">원본 ${L.nw} × ${L.nh}px${L.crop ? ` · 잘린 영역 ${Math.round(L.crop.sw)} × ${Math.round(L.crop.sh)}` : ''} · 현재 <span id="imgpct"></span></p>` : ''}
      </div>
      <div class="sec"><h4>보정 <button class="btn" data-action="resetFilters" style="padding:2px 8px;font-weight:400">초기화</button></h4>
        ${F.range('밝기', 'filters.brightness', 0, 200, 1, '%')}${F.range('대비', 'filters.contrast', 0, 200, 1, '%')}
        ${F.range('채도', 'filters.saturate', 0, 200, 1, '%')}${F.range('색조', 'filters.hue', -180, 180, 1, '°')}
        ${F.range('흐림', 'filters.blur', 0, 50, .5, 'px')}${F.range('흑백', 'filters.grayscale', 0, 100, 1, '%')}
        ${F.range('세피아', 'filters.sepia', 0, 100, 1, '%')}${F.range('반전', 'filters.invert', 0, 100, 1, '%')}
      </div>`;
    }
    h += `<div class="sec"><h4>그림자 ${F.check('shadow.on')}</h4>
      <div class="row">${F.color('shadow.color')}</div>
      ${F.range('투명도', 'shadow.alpha', 0, 100, 1, '%', 100)}
      <div class="grid3">${F.num('X', 'shadow.x')}${F.num('Y', 'shadow.y')}${F.num('흐림', 'shadow.blur', { min: 0 })}</div></div>`;
    h += `<div class="sec"><button class="btn full" data-action="exportSel">선택 영역 내보내기</button></div>`;
  }
  $('#props').innerHTML = h;
  syncProps();
}
let syncRaf = 0;
const scheduleSync = () => { if (!syncRaf) syncRaf = requestAnimationFrame(() => { syncRaf = 0; syncProps(); }); };
function syncProps() {
  const L = sel()[0];
  const cbs = $('#cbsize'), cb = cbs && contentBox(); if (cb) cbs.textContent = `${Math.round(cb.x2 - cb.x)} × ${Math.round(cb.y2 - cb.y)}px`;
  const ip = $('#imgpct'); if (ip && L && L.nw) ip.textContent = Math.round(L.w / (L.crop ? L.crop.sw : L.nw) * 100) + '%';
  $$('#props [data-prop]').forEach(inp => {
    const path = inp.dataset.prop, isDoc = path.startsWith('doc.');
    const obj = isDoc ? S.doc : L; if (!obj) return;
    if (inp === document.activeElement && inp.type !== 'range' && inp.type !== 'checkbox' && inp.type !== 'color') return;
    let v = getVal(obj, isDoc ? path.slice(4) : path);
    if (path === 'cap' && v == null) v = 'round';
    if (inp.dataset.scale) v = v * +inp.dataset.scale;
    if (inp.type === 'checkbox') inp.checked = !!v;
    else if (inp.type === 'number') {
      if (v != null && inp.dataset.len != null && isMM()) v = pxToMM(v, lenDpi(obj));
      inp.value = v == null ? '' : Math.round(v * 100) / 100;
    }
    else if (inp.type === 'color') inp.value = v || '#000000';
    else if (inp.dataset.hex != null) inp.value = (v || '').toUpperCase();
    else inp.value = v ?? '';
  });
  $$('#props output[data-out]').forEach(o => {
    const path = o.dataset.out; if (!L) return;
    let v = getVal(L, path); if (o.dataset.scale) v *= +o.dataset.scale;
    o.textContent = (Math.round(v * 10) / 10) + (o.dataset.unit || '');
  });
  $$('#props .cmyk').forEach(row => {
    const path = row.dataset.cmyk, isDoc = path.startsWith('doc.'), obj = isDoc ? S.doc : L; if (!obj) return;
    const p2 = isDoc ? path.slice(4) : path, v = getCmyk(obj, p2, getVal(obj, p2) || '#000000');
    row.querySelectorAll('input').forEach((i, k) => { if (i !== document.activeElement) i.value = trimZeros(v[k], 1); });
  });
  if (L && L.type === 'frame' && L.print && $('#fr-size')) {
    const tm = frameTrimMM(L), d = L.print.dpi, pn = presetName(tm.w, tm.h);
    $('#fr-size').innerHTML = `<b>${esc(pn || '사용자 지정')}</b> ${trimZeros(tm.w, 2)} × ${trimZeros(tm.h, 2)} mm`;
    $('#fr-px').textContent = `출력 ${Math.round(L.w)} × ${Math.round(L.h)} px · ${d} dpi` + (L.print.bleed ? ` · 재단 여백 포함 ${trimZeros(tm.w + 2 * L.print.bleed, 2)} × ${trimZeros(tm.h + 2 * L.print.bleed, 2)} mm` : '');
    const ds = $('[data-frame=dpi]'), bs = $('[data-frame=bleed]');
    if (ds && ds !== document.activeElement) ds.value = String(d);
    if (bs && bs !== document.activeElement) bs.value = L.print.bleed || 0;
  }
  $$('#props [data-setprop]').forEach(b => {
    const dp = b.dataset.setprop.startsWith('doc.'), o = dp ? S.doc : L;
    if (!o) return; let v = getVal(o, dp ? b.dataset.setprop.slice(4) : b.dataset.setprop);
    if (dp && v == null) v = { 'doc.unit': 'px', 'doc.colorMode': 'rgb' }[b.dataset.setprop]; if (b.dataset.setprop === 'cap' && v == null) v = 'round';
    b.classList.toggle('on', String(v) === b.dataset.val);
  });
}
function readVal(t) {
  if (t.type === 'checkbox') return t.checked;
  if (t.type === 'number' || t.type === 'range') {
    const v = parseFloat(t.value); if (!isFinite(v)) return null;
    if (t.dataset.len != null && isMM()) return mmToPx(v, lenDpi(sel()[0]));
    return v / (+t.dataset.scale || 1);
  }
  if (t.dataset.hex != null) { let v = t.value.trim(); if (!v.startsWith('#')) v = '#' + v; return /^#[0-9a-f]{6}$/i.test(v) ? v.toLowerCase() : null; }
  return t.value;
}
function applyProp(path, v) {
  if (v == null) return;
  if (path.startsWith('doc.')) {
    const k = path.slice(4);
    if (k === 'dpi') { v = clamp(Math.round(v), 1, 2400); }
    S.doc[k] = v; updateStatus(); draw();
    if (k === 'unit' || k === 'colorMode') { propsKey = ''; renderProps(); }
    return;
  }
  for (const L of sel()) {
    if (path === 'w' || path === 'h') {
      v = Math.max(1, v);
      if (S.lockRatio) { if (path === 'w') L.h = L.h * v / L.w; else L.w = L.w * v / L.h; }
      L[path] = v; continue;
    }
    if (path === 'rotation') { L.rotation = ((v + 180) % 360 + 360) % 360 - 180; continue; }
    if (L.type !== 'text' && TEXT_PROPS.has(path)) continue;
    if (L.type !== 'image' && path.startsWith('filters.')) continue;
    setVal(L, path, v);
    if (L.type === 'text' && TEXT_PROPS.has(path)) fitText(L);
  }
  draw();
}
const props = $('#props');
props.addEventListener('input', e => {
  const t = e.target;
  if (t.dataset.cmykch != null) {
    const row = t.closest('.cmyk'), path = row.dataset.cmyk;
    const vals = [...row.querySelectorAll('input')].map(i => clamp(parseFloat(i.value) || 0, 0, 100));
    const hex = cmykToHex(vals), isDoc = path.startsWith('doc.');
    applyProp(path, hex);
    for (const o of isDoc ? [S.doc] : sel()) setCmyk(o, isDoc ? path.slice(4) : path, vals);
    const box = row.previousElementSibling; if (box) { box.querySelector('input[type=color]').value = hex; box.querySelector('.hex').value = hex.toUpperCase(); }
    return;
  }
  if (t.dataset.frame) {
    const L = sel()[0]; if (!L || L.type !== 'frame') return;
    const v = parseFloat(t.value); if (!isFinite(v)) return;
    setFramePrint(L, t.dataset.frame === 'dpi' ? { dpi: clamp(Math.round(v), 1, 2400) } : { bleed: clamp(v, 0, 50) });
    scheduleSync(); draw(); return;
  }
  const path = t.dataset.prop; if (!path) return;
  applyProp(path, readVal(t));
  if (t.type === 'range') { const o = t.parentElement.querySelector('output'); if (o) o.textContent = Math.round(parseFloat(t.value) * 10) / 10 + (o.dataset.unit || ''); }
  if (t.type === 'color') { const hx = t.parentElement.querySelector('.hex'); if (hx) hx.value = t.value.toUpperCase(); }
  if (t.dataset.hex != null) { const c = t.parentElement.querySelector('input[type=color]'); const v = readVal(t); if (c && v) c.value = v; }
  if (path === 'text' || path === 'doc.name') renderLayers();
});
props.addEventListener('change', e => {
  const t = e.target;
  if (t.dataset.prop || t.dataset.cmykch != null || t.dataset.frame) commit();
});
props.addEventListener('click', e => {
  const b = e.target.closest('[data-setprop]'); if (!b) return;
  const path = b.dataset.setprop;
  let v = b.dataset.val;
  if (path === 'italic') v = !sel()[0]?.italic;
  applyProp(path, v); commit();
});
/* 라벨 드래그로 숫자 조절 (Figma 스크럽) */
props.addEventListener('pointerdown', e => {
  const s = e.target.closest('.scrub'); if (!s) return;
  const inp = s.parentElement.querySelector('input'); if (!inp) return;
  e.preventDefault();
  const x0 = e.clientX, v0 = parseFloat(inp.value) || 0, step = parseFloat(inp.step) || 1;
  let moved = false;
  const mv = ev => {
    const dx = ev.clientX - x0; if (Math.abs(dx) > 1) moved = true;
    let v = v0 + Math.round(dx / 2) * step * (ev.shiftKey ? 10 : 1);
    if (inp.min !== '') v = Math.max(+inp.min, v); if (inp.max !== '') v = Math.min(+inp.max, v);
    inp.value = Math.round(v * 100) / 100; inp.dispatchEvent(new Event('input', { bubbles: true }));
  };
  const up = () => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); if (moved) inp.dispatchEvent(new Event('change', { bubbles: true })); else inp.focus(); };
  window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up);
});
props.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.tagName === 'INPUT') e.target.blur(); });

/* ---------------- layers panel ---------------- */
const thumbs = new Map();
function thumbFor(id) {
  if (thumbs.has(id)) return thumbs.get(id);
  const img = images.get(id); if (!img) return '';
  const c = document.createElement('canvas'); c.width = c.height = 40;
  const s = Math.max(40 / img.naturalWidth, 40 / img.naturalHeight), w = img.naturalWidth * s, h = img.naturalHeight * s;
  c.getContext('2d').drawImage(img, (40 - w) / 2, (40 - h) / 2, w, h);
  const u = c.toDataURL('image/jpeg', .7); thumbs.set(id, u); return u;
}
function renderLayers() {
  const ul = $('#layers');
  $('#layercount').textContent = S.doc.layers.length || '';
  if (!S.doc.layers.length) { ul.innerHTML = '<li class="empty">레이어가 없습니다.<br>왼쪽 도구로 그리거나 이미지를 가져오세요.</li>'; return; }
  if (ul.querySelector('input')) return;
  // 선택한 레이어의 부모 프레임은 펼침
  for (const L of sel()) for (let p = parentOf(L); p; p = parentOf(p)) p.collapsed = false;
  const m = kidsMap(), rows = [];
  const walk = (id, d) => {
    for (const L of (m.get(id) || []).slice().reverse()) {
      const nk = L.type === 'frame' ? (m.get(L.id) || []).length : 0;
      rows.push({ L, d, nk });
      if (nk && !L.collapsed) walk(L.id, d + 1);
    }
  };
  walk(null, 0);
  ul.innerHTML = rows.map(({ L, d, nk }) => {
    const tu = L.type === 'image' ? thumbFor(L.asset) : '';
    const thumb = tu ? `<img class="thumb" src="${tu}" alt="">` : `<span class="ic">${IC[L.type]}</span>`;
    const caret = nk ? `<button class="caret ${L.collapsed ? '' : 'open'}" data-lact="fold" title="${L.collapsed ? '펼치기' : '접기'}">▸</button>` : '<span class="caret-sp"></span>';
    return `<li data-id="${L.id}" draggable="true" style="padding-left:${4 + d * 16}px" class="${S.sel.includes(L.id) ? 'sel' : ''} ${L.visible && !chainHidden(L) ? '' : 'hidden'} ${L.type === 'frame' ? 'is-frame' : ''} ${d ? 'is-child' : ''}">
      ${caret}${thumb}<span class="nm">${esc(L.name)}</span>
      <button class="la ${L.locked ? 'active' : ''}" data-lact="lock" title="잠금">${L.locked ? IC.lock : IC.unlock}</button>
      <button class="la ${L.visible ? '' : 'active'}" data-lact="vis" title="보이기/숨기기">${L.visible ? IC.eye : IC.eyeOff}</button></li>`;
  }).join('');
}
const lul = $('#layers');
lul.addEventListener('click', e => {
  const li = e.target.closest('li[data-id]'); if (!li) return;
  const L = getL(li.dataset.id); if (!L) return;
  const act = e.target.closest('[data-lact]');
  if (act) {
    if (act.dataset.lact === 'fold') { L.collapsed = !L.collapsed; autosave(); renderLayers(); return; }
    if (act.dataset.lact === 'vis') L.visible = !L.visible; else L.locked = !L.locked; commit(); return;
  }
  if (e.target.tagName === 'INPUT') return;
  if (S.editing) finishTextEdit();
  if (e.shiftKey || e.metaKey || e.ctrlKey) { S.sel = S.sel.includes(L.id) ? S.sel.filter(i => i !== L.id) : [...S.sel, L.id]; }
  else S.sel = [L.id];
  if (S.tool !== 'select') setTool('select');
  updateUI();
});
lul.addEventListener('dblclick', e => {
  const nm = e.target.closest('.nm'); if (!nm) return;
  const L = getL(nm.parentElement.dataset.id); if (!L) return;
  nm.innerHTML = `<input value="${esc(L.name)}">`; const i = nm.querySelector('input'); i.focus(); i.select();
  const done = ok => { if (ok && i.value.trim()) { L.name = i.value.trim(); L.autoName = false; } i.remove(); commit(); renderLayers(); propsKey = ''; renderProps(); };
  i.addEventListener('keydown', ev => { ev.stopPropagation(); if (ev.key === 'Enter') done(true); if (ev.key === 'Escape') done(false); });
  i.addEventListener('blur', () => i.isConnected && done(true));
});
lul.addEventListener('mouseover', e => { const li = e.target.closest('li[data-id]'); const id = li ? li.dataset.id : null; if (id !== S.hover) { S.hover = id; draw(); } });
lul.addEventListener('mouseleave', () => { S.hover = null; draw(); });
/* 드래그로 순서 · 위계 바꾸기: 위/아래 = 같은 부모에서 순서, 프레임 가운데 = 그 프레임 안으로 */
let dragId = null;
const clearDrop = () => $$('#layers li').forEach(x => x.classList.remove('drop-above', 'drop-below', 'drop-inside'));
lul.addEventListener('dragstart', e => { const li = e.target.closest('li[data-id]'); if (!li) return; dragId = li.dataset.id; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', dragId); });
lul.addEventListener('dragover', e => {
  if (!dragId) return; const li = e.target.closest('li[data-id]'); if (!li) return; e.preventDefault();
  clearDrop();
  const t = getL(li.dataset.id), r = li.getBoundingClientRect(), rel = (e.clientY - r.top) / r.height;
  li.classList.add(t && t.type === 'frame' && rel > .25 && rel < .75 ? 'drop-inside' : rel < .5 ? 'drop-above' : 'drop-below');
});
lul.addEventListener('drop', e => {
  if (!dragId) return; e.preventDefault();
  const li = e.target.closest('li[data-id]');
  const zone = li ? (li.classList.contains('drop-inside') ? 'in' : li.classList.contains('drop-above') ? 'above' : 'below') : null;
  clearDrop();
  const m = getL(dragId), t = li && getL(li.dataset.id); dragId = null;
  if (!m || !t || t === m || isAncestor(m, t)) return;  // 자기 하위로는 못 넣음
  const a = S.doc.layers;
  if (zone === 'in') { m.parent = t.id; t.collapsed = false; a.splice(a.indexOf(m), 1); a.push(m); }
  else {
    m.parent = t.parent || null; a.splice(a.indexOf(m), 1);
    const ti = a.indexOf(t); a.splice(zone === 'above' ? ti + 1 : ti, 0, m);  // 목록 위쪽 = 더 앞
  }
  S.sel = [m.id]; commit();
});
lul.addEventListener('dragend', () => { dragId = null; clearDrop(); });

/* ---------------- misc ui ---------------- */
let toastT = 0;
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2200); }
function updateStatus() {
  const D = S.doc;
  $('#st-zoom').textContent = Math.round(S.view.zoom * 100) + '%';
  const sb = S.sel.length ? unionBox(sel()) : null;
  $('#st-size').textContent = sb ? sizeLabel(sb.x2 - sb.x, sb.y2 - sb.y) + (isMM() ? '' : 'px') : `레이어 ${D.layers.length}개`;
  $('#docsize').textContent = `레이어 ${D.layers.length}`;
  $('#st-unit').textContent = isMM() ? `mm · ${docDpi()}dpi` : 'px';
  const n = S.sel.length;
  $('#st-tool').textContent = TOOL_INFO[S.tool][0] + (n ? ` · ${n === 1 ? (getL(S.sel[0])?.name || '') : n + '개 선택'}` : '');
  if (document.activeElement !== $('#docname')) $('#docname').value = D.name;
}
function updateUI() {
  renderLayers(); renderProps(); updateStatus();
  $('#btn-undo').disabled = S.hi <= 0; $('#btn-redo').disabled = S.hi >= S.hist.length - 1;
  draw();
}
$('#docname').addEventListener('input', e => { S.doc.name = e.target.value; draw(); });
$('#docname').addEventListener('change', () => { if (!S.doc.name.trim()) S.doc.name = '제목 없음'; commit(); });
$('#docname').addEventListener('keydown', e => { if (e.key === 'Enter') e.target.blur(); });

/* =========================================================
   인쇄 · 단위 · 색상
   - px ↔ mm : mm = px × 25.4 ÷ dpi (내부는 항상 px 실수값, 반올림은 화면 표시와 최종 픽셀 출력에서만)
   - RGB ↔ CMYK : 표준 변환식 (K = 1 − max(R,G,B), C = (1 − R − K) ÷ (1 − K) …)
     직접 입력한 CMYK 값은 레이어에 그대로 보관해서 다시 열어도, PDF로 내보내도 그 값이 유지됨
   - 인쇄 프레임 : ISO 216(A·B), JIS B, ANSI, ISO 7810 등 규격 치수(mm)를 그대로 사용
   ========================================================= */
const MM_PER_IN = 25.4;
const docDpi = () => S.doc.dpi || 300;
const pxToMM = (px, dpi = docDpi()) => px * MM_PER_IN / dpi;
const mmToPx = (mm, dpi = docDpi()) => mm * dpi / MM_PER_IN;
const isMM = () => S.doc.unit === 'mm';
const lenDpi = L => (L && L.type === 'frame' && L.print) ? L.print.dpi : docDpi();
function trimZeros(v, d) {
  const r = Math.round(v * 10 ** d) / 10 ** d;
  return (Object.is(r, -0) ? 0 : r).toFixed(d).replace(/\.?0+$/, '');
}
function sizeLabel(w, h, dpi = docDpi()) {
  return isMM() ? `${trimZeros(pxToMM(w, dpi), 2)} × ${trimZeros(pxToMM(h, dpi), 2)} mm` : `${Math.round(w)} × ${Math.round(h)}`;
}
function normDoc(d) {
  if (!d.unit) d.unit = 'px';
  if (!d.dpi) d.dpi = 300;
  if (!d.colorMode) d.colorMode = 'rgb';
  if (!d.v2) {
    // 예전 문서: 프레임이 완전히 감싸고 있던 레이어를 그 프레임의 하위로
    d.v2 = true;
    for (const F of d.layers.filter(l => l.type === 'frame')) {
      if (F.clip === undefined) F.clip = true;
      if (F.parent) continue;
      const fb = aabb(F), fi = d.layers.indexOf(F);
      d.layers.forEach((l, i) => {
        if (i <= fi || l.parent || l.type === 'frame') return;
        const b = aabb(l); if (b.x >= fb.x - .5 && b.y >= fb.y - .5 && b.x2 <= fb.x2 + .5 && b.y2 <= fb.y2 + .5) l.parent = F.id;
      });
    }
  }
  return d;
}

/* ---- color ---- */
const hexToRgb = h => { const n = parseInt((h || '#000000').slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const rgbToHex = (r, g, b) => '#' + [r, g, b].map(v => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0')).join('');
function rgbToCmyk(r, g, b) {
  const mx = Math.max(r, g, b);
  if (mx === 0) return [0, 0, 0, 100];
  return [(mx - r) / mx * 100, (mx - g) / mx * 100, (mx - b) / mx * 100, (1 - mx / 255) * 100];
}
function cmykToRgb(c, m, y, k) {
  const K = 1 - k / 100;
  return [255 * (1 - c / 100) * K, 255 * (1 - m / 100) * K, 255 * (1 - y / 100) * K];
}
const cmykToHex = v => rgbToHex(...cmykToRgb(...v));
const fmtCmyk = v => `C${trimZeros(v[0], 1)} M${trimZeros(v[1], 1)} Y${trimZeros(v[2], 1)} K${trimZeros(v[3], 1)}`;
/* 직접 입력한 CMYK가 지금 색과 같으면 그 값을, 아니면 계산값을 */
function getCmyk(obj, path, hex) {
  const s = obj.cmyk && obj.cmyk[path];
  if (s && cmykToHex(s) === (hex || '').toLowerCase()) return s;
  return rgbToCmyk(...hexToRgb(hex));
}
function setCmyk(obj, path, vals) { obj.cmyk = obj.cmyk || {}; obj.cmyk[path] = vals.map(v => clamp(v, 0, 100)); }
/* PDF용: 화면 색(RGB) → 사용자가 지정한 CMYK */
function cmykColorMap() {
  const m = new Map();
  for (const L of S.doc.layers) for (const [p, v] of Object.entries(L.cmyk || {})) {
    const hex = getVal(L, p);
    if (hex && cmykToHex(v) === hex.toLowerCase()) { const [r, g, b] = hexToRgb(hex); m.set(r << 16 | g << 8 | b, v); }
  }
  return m;
}

/* ---- print presets (mm, 세로 기준) ---- */
const PRINT_PRESETS = [
  ['ISO A', [['A0', 841, 1189], ['A1', 594, 841], ['A2', 420, 594], ['A3', 297, 420], ['A4', 210, 297], ['A5', 148, 210], ['A6', 105, 148], ['A7', 74, 105]]],
  ['ISO B', [['B3', 353, 500], ['B4', 250, 353], ['B5', 176, 250], ['B6', 125, 176]]],
  ['JIS B · 국내 B판', [['JIS B3', 364, 515], ['JIS B4', 257, 364], ['JIS B5', 182, 257], ['JIS B6', 128, 182]]],
  ['미국', [['Letter', 215.9, 279.4], ['Legal', 215.9, 355.6], ['Tabloid', 279.4, 431.8]]],
  ['명함 · 카드', [['명함 (국내)', 90, 50], ['명함 (미국)', 88.9, 50.8], ['카드 (ISO ID-1)', 85.6, 53.98]]],
  ['엽서 · 사진', [['엽서', 100, 148], ['사진 4×6 in', 101.6, 152.4], ['사진 5×7 in', 127, 177.8], ['사진 8×10 in', 203.2, 254]]],
  ['봉투', [['DL', 110, 220], ['C6', 114, 162], ['C5', 162, 229], ['C4', 229, 324]]],
];
function presetName(w, h) {
  const eq = (a, b) => Math.abs(a - b) < .005;
  for (const [, list] of PRINT_PRESETS) for (const [n, pw, ph] of list) {
    if (eq(w, pw) && eq(h, ph)) return n + (pw > ph ? '' : pw === ph ? '' : ' 세로');
    if (eq(w, ph) && eq(h, pw)) return n + (pw > ph ? ' 세로' : ' 가로');
  }
  return null;
}
function frameTrimMM(L) {
  const d = L.print.dpi, b = L.print.bleed || 0;
  return { w: pxToMM(L.w, d) - 2 * b, h: pxToMM(L.h, d) - 2 * b };
}
/* 해상도·재단 여백을 바꿔도 완성 크기(mm)와 자리는 그대로 */
function setFramePrint(L, ch) {
  const tm = frameTrimMM(L), old = { dpi: L.print.dpi, bleed: L.print.bleed || 0 };
  const nx = { ...old, ...ch };
  const oldBl = mmToPx(old.bleed, old.dpi);
  const tx = L.x + oldBl, ty = L.y + oldBl;  // 재단선 왼쪽 위 (문서 px)
  const scale = nx.dpi / old.dpi;
  L.print.dpi = nx.dpi; L.print.bleed = nx.bleed;
  const nb = mmToPx(nx.bleed, nx.dpi);
  L.w = mmToPx(tm.w + 2 * nx.bleed, nx.dpi); L.h = mmToPx(tm.h + 2 * nx.bleed, nx.dpi);
  // 해상도가 바뀌면 같은 mm라도 px가 달라지므로 재단선 위치는 그대로 두고 크기만 바꿈
  L.x = tx - nb; L.y = ty - nb;
  if (scale !== 1 && ch.dpi) S.doc.dpi = nx.dpi;
}
function frameRotate() {
  for (const L of sel().filter(l => l.type === 'frame')) {
    const c = center(L); [L.w, L.h] = [L.h, L.w]; L.x = c.x - L.w / 2; L.y = c.y - L.h / 2;
  }
  commit();
}
function addFrame(name, wmm, hmm, dpi, bleed) {
  const w = mmToPx(wmm + 2 * bleed, dpi), h = mmToPx(hmm + 2 * bleed, dpi);
  const b = contentBox();
  let x, y;
  if (b) { x = Math.round(b.x2 + 200); y = Math.round(b.y); }
  else { const c = viewCenter(); x = Math.round(c.x - w / 2); y = Math.round(c.y - h / 2); }
  const L = Object.assign(baseLayer('frame', x, y, w, h), {
    name, fill: '#ffffff', fillOn: true, strokeOn: false, clip: true, print: { dpi, bleed },
  });
  S.doc.layers.unshift(L);  // 프레임은 맨 아래 (그 위에 이미지·글자를 올림)
  S.doc.dpi = dpi;
  S.sel = [L.id];
  if (S.tool !== 'select') setTool('select');
  commit(); zoomSel();
  toast(`${name} · ${trimZeros(wmm, 2)} × ${trimZeros(hmm, 2)} mm · ${Math.round(w)} × ${Math.round(h)} px`);
}

/* ---- 인쇄물 템플릿 대화상자 ---- */
const PR = { name: 'A4', w: 210, h: 297, land: false, dpi: 300, bleed: 0 };
function prSize() {
  const a = Math.min(PR.w, PR.h), b = Math.max(PR.w, PR.h);
  return PR.land ? { w: b, h: a } : { w: a, h: b };
}
function openPrint() {
  if (S.editing) finishTextEdit();
  PR.dpi = docDpi();
  $('#pr-presets').innerHTML = PRINT_PRESETS.map(([g, list]) => `<div class="pr-group"><div class="pr-gname">${g}</div><div class="pr-items">${list.map(([n, w, h]) =>
    `<button type="button" data-pn="${esc(n)}" data-pw="${w}" data-ph="${h}"><b>${esc(n)}</b><small>${trimZeros(w, 2)} × ${trimZeros(h, 2)}</small></button>`).join('')}</div></div>`).join('');
  updatePrint(); $('#dlg-print').showModal();
}
function updatePrint() {
  const sz = prSize();
  $$('#pr-presets button').forEach(b => b.classList.toggle('on', b.dataset.pn === PR.name));
  $$('[data-prland]').forEach(b => b.classList.toggle('on', (b.dataset.prland === '1') === PR.land));
  if (document.activeElement !== $('#pr-w')) $('#pr-w').value = trimZeros(sz.w, 2);
  if (document.activeElement !== $('#pr-h')) $('#pr-h').value = trimZeros(sz.h, 2);
  if (document.activeElement !== $('#pr-dpi')) $('#pr-dpi').value = PR.dpi;
  if (document.activeElement !== $('#pr-bleed')) $('#pr-bleed').value = PR.bleed;
  const fw = sz.w + 2 * PR.bleed, fh = sz.h + 2 * PR.bleed;
  $('#pr-info').innerHTML = `<b>${esc(PR.name || '사용자 지정')}</b> 완성 ${trimZeros(sz.w, 2)} × ${trimZeros(sz.h, 2)} mm`
    + (PR.bleed ? ` · 재단 여백 포함 ${trimZeros(fw, 2)} × ${trimZeros(fh, 2)} mm` : '')
    + `<br>${PR.dpi} dpi → <b>${Math.round(mmToPx(fw, PR.dpi))} × ${Math.round(mmToPx(fh, PR.dpi))} px</b>`;
}
$('#pr-presets').addEventListener('click', e => {
  const b = e.target.closest('button[data-pn]'); if (!b) return;
  PR.name = b.dataset.pn; PR.w = +b.dataset.pw; PR.h = +b.dataset.ph; PR.land = PR.w > PR.h;
  updatePrint();
});
$('#dlg-print').addEventListener('click', e => { const b = e.target.closest('[data-prland]'); if (b) { PR.land = b.dataset.prland === '1'; updatePrint(); } });
['#pr-w', '#pr-h'].forEach(id => $(id).addEventListener('input', () => {
  const w = parseFloat($('#pr-w').value), h = parseFloat($('#pr-h').value);
  if (!(w > 0 && h > 0)) return;
  PR.w = w; PR.h = h; PR.land = w > h; PR.name = presetName(w, h)?.replace(/ (세로|가로)$/, '') || null;
  if (PR.name) { const ex = PRINT_PRESETS.flatMap(g => g[1]).find(p => p[0] === PR.name); if (ex) { PR.w = ex[1]; PR.h = ex[2]; } }
  updatePrint();
}));
$('#pr-dpi').addEventListener('input', e => { const v = Math.round(+e.target.value); if (v >= 1 && v <= 2400) { PR.dpi = v; updatePrint(); } });
$('#pr-bleed').addEventListener('input', e => { const v = +e.target.value; if (v >= 0 && v <= 50) { PR.bleed = v; updatePrint(); } });
$('#pr-ok').addEventListener('click', () => {
  const sz = prSize();
  const label = (PR.name || `${trimZeros(sz.w, 2)}×${trimZeros(sz.h, 2)}mm`) + (PR.name && sz.w !== sz.h ? (PR.land ? ' 가로' : ' 세로') : '');
  addFrame(label, sz.w, sz.h, PR.dpi, PR.bleed);
});

/* ---- PDF (CMYK / RGB) ---- */
async function zlibDeflate(u8) {
  const st = new Blob([u8]).stream().pipeThrough(new CompressionStream('deflate'));
  return new Uint8Array(await new Response(st).arrayBuffer());
}
function toPdfRaw(canvas, cmyk, colorMap) {
  const W = canvas.width, H = canvas.height;
  const px = canvas.getContext('2d').getImageData(0, 0, W, H).data, n = W * H;
  const raw = new Uint8Array(n * (cmyk ? 4 : 3));
  for (let i = 0, j = 0; i < n * 4; i += 4) {
    const a = px[i + 3] / 255;  // 남은 투명 부분은 흰 종이 위에 합성
    const r = Math.round(px[i] * a + 255 * (1 - a)), g = Math.round(px[i + 1] * a + 255 * (1 - a)), b = Math.round(px[i + 2] * a + 255 * (1 - a));
    if (!cmyk) { raw[j++] = r; raw[j++] = g; raw[j++] = b; continue; }
    const m = colorMap.size ? colorMap.get(r << 16 | g << 8 | b) : null;
    if (m) { raw[j++] = Math.round(m[0] * 255 / 100); raw[j++] = Math.round(m[1] * 255 / 100); raw[j++] = Math.round(m[2] * 255 / 100); raw[j++] = Math.round(m[3] * 255 / 100); continue; }
    const mx = r > g ? (r > b ? r : b) : (g > b ? g : b);
    if (mx === 0) { raw[j++] = 0; raw[j++] = 0; raw[j++] = 0; raw[j++] = 255; continue; }
    raw[j++] = Math.round((mx - r) * 255 / mx); raw[j++] = Math.round((mx - g) * 255 / mx); raw[j++] = Math.round((mx - b) * 255 / mx); raw[j++] = 255 - mx;
  }
  return raw;
}
/* pages: [{ canvas, wPt, hPt, bleedPt }] → 한 파일, 프레임마다 한 쪽 */
async function buildPDF(pages, cs, colorMap) {
  const cmyk = cs === 'cmyk', enc = new TextEncoder(), parts = [], offs = [];
  let len = 0;
  const push = x => { const u = typeof x === 'string' ? enc.encode(x) : x; parts.push(u); len += u.length; };
  const f = v => String(Math.round(v * 10000) / 10000);
  const obj = (id, body) => { offs[id] = len; push(`${id} 0 obj\n${body}\nendobj\n`); };
  const n = pages.length, info = 3 + n * 3;
  push('%PDF-1.4\n%\u00e2\u00e3\u00cf\u00d3\n');
  obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
  obj(2, `<< /Type /Pages /Kids [${pages.map((_, i) => `${3 + i * 3} 0 R`).join(' ')}] /Count ${n} >>`);
  for (let i = 0; i < n; i++) {
    const { canvas, wPt, hPt, bleedPt } = pages[i], po = 3 + i * 3, io = po + 1, co = po + 2;
    const media = `[0 0 ${f(wPt)} ${f(hPt)}]`;
    const boxes = bleedPt > 0 ? `/BleedBox ${media} /TrimBox [${f(bleedPt)} ${f(bleedPt)} ${f(wPt - bleedPt)} ${f(hPt - bleedPt)}]` : `/TrimBox ${media}`;
    obj(po, `<< /Type /Page /Parent 2 0 R /MediaBox ${media} ${boxes} /Resources << /XObject << /Im0 ${io} 0 R >> >> /Contents ${co} 0 R >>`);
    const img = await zlibDeflate(toPdfRaw(canvas, cmyk, colorMap));
    offs[io] = len;
    push(`${io} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${canvas.width} /Height ${canvas.height} /ColorSpace /${cmyk ? 'DeviceCMYK' : 'DeviceRGB'} /BitsPerComponent 8 /Filter /FlateDecode /Length ${img.length} >>\nstream\n`);
    push(img); push('\nendstream\nendobj\n');
    const content = `q ${f(wPt)} 0 0 ${f(hPt)} 0 0 cm /Im0 Do Q`;
    obj(co, `<< /Length ${content.length} >>\nstream\n${content}\nendstream`);
  }
  obj(info, '<< /Producer (image editor) >>');
  const xref = len;
  let x = `xref\n0 ${info + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= info; i++) x += String(offs[i]).padStart(10, '0') + ' 00000 n \n';
  push(x + `trailer\n<< /Size ${info + 1} /Root 1 0 R /Info ${info} 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  return new Blob(parts, { type: 'application/pdf' });
}

/* ---- 변환기 (색상 · 단위) ---- */
const CV = { rgb: [17, 17, 17], cmyk: null, inch: 1, dpi: 300 };
function openConverter(tab = 'color') {
  if (S.editing) finishTextEdit();
  const L = sel()[0];
  const path = L ? (L.type === 'path' || L.type === 'line' ? 'stroke' : 'fill') : null;
  const hex = L && L.type !== 'image' ? getVal(L, path) : (S.doc.background || '#ffffff');
  CV.rgb = hexToRgb(hex); CV.cmyk = L && L.type !== 'image' ? getCmyk(L, path, hex) : rgbToCmyk(...CV.rgb);
  CV.dpi = docDpi();
  if (L) CV.inch = (L.w) / CV.dpi; // 선택한 레이어의 너비로 시작
  cvTab(tab); syncConverter(); $('#dlg-conv').showModal();
}
function cvTab(t) {
  $$('[data-cvtab]').forEach(b => b.classList.toggle('on', b.dataset.cvtab === t));
  $$('[data-cvpane]').forEach(p => p.hidden = p.dataset.cvpane !== t);
}
function syncConverter(skip) {
  const hex = CV.cmyk && cmykToHex(CV.cmyk) === rgbToHex(...CV.rgb) ? rgbToHex(...CV.rgb) : rgbToHex(...CV.rgb);
  $('#cv-sw').style.background = hex;
  const setv = (id, v) => { const el = $(id); if (el !== skip) el.value = v; };
  setv('#cv-hex', hex.toUpperCase());
  ['r', 'g', 'b'].forEach((c, i) => setv('#cv-' + c, Math.round(CV.rgb[i])));
  ['c', 'm', 'y', 'k'].forEach((c, i) => setv('#cv-' + c, trimZeros(CV.cmyk[i], 2)));
  const back = cmykToRgb(...CV.cmyk).map(Math.round);
  $('#cv-note').textContent = `CMYK ${fmtCmyk(CV.cmyk)} → RGB ${back.join(', ')} · HEX ${rgbToHex(...back).toUpperCase()}`;
  // 단위
  const u = { px: CV.inch * CV.dpi, mm: CV.inch * MM_PER_IN, cm: CV.inch * 2.54, in: CV.inch, pt: CV.inch * 72 };
  const dig = { px: 2, mm: 3, cm: 4, in: 4, pt: 3 };
  $$('[data-cu]').forEach(el => { if (el !== skip) el.value = trimZeros(u[el.dataset.cu], dig[el.dataset.cu]); });
  if ($('#cu-dpi') !== skip) $('#cu-dpi').value = CV.dpi;
}
$('#dlg-conv').addEventListener('click', e => {
  const t = e.target.closest('[data-cvtab]'); if (t) cvTab(t.dataset.cvtab);
  const ap = e.target.closest('[data-cvapply]');
  if (ap) {
    const ls = sel().filter(l => l.type !== 'image'); if (!ls.length) { toast('색을 적용할 레이어를 선택하세요'); return; }
    const hex = rgbToHex(...CV.rgb);
    for (const L of ls) {
      const p = ap.dataset.cvapply === 'stroke' || L.type === 'path' || L.type === 'line' ? 'stroke' : 'fill';
      L[p] = hex; if (p === 'fill') L.fillOn = true; else L.strokeOn = true;
      setCmyk(L, p, CV.cmyk);
    }
    commit(); toast(`적용 · ${hex.toUpperCase()} · ${fmtCmyk(CV.cmyk)}`);
  }
});
$('#dlg-conv').addEventListener('input', e => {
  const t = e.target, id = t.id;
  if (id === 'cv-hex') {
    let v = t.value.trim(); if (!v.startsWith('#')) v = '#' + v;
    if (!/^#[0-9a-f]{6}$/i.test(v)) return;
    CV.rgb = hexToRgb(v); CV.cmyk = rgbToCmyk(...CV.rgb);
  } else if (/^cv-[rgb]$/.test(id)) {
    CV.rgb = ['r', 'g', 'b'].map(c => clamp(Math.round(+$('#cv-' + c).value || 0), 0, 255)); CV.cmyk = rgbToCmyk(...CV.rgb);
  } else if (/^cv-[cmyk]$/.test(id)) {
    CV.cmyk = ['c', 'm', 'y', 'k'].map(c => clamp(parseFloat($('#cv-' + c).value) || 0, 0, 100)); CV.rgb = cmykToRgb(...CV.cmyk).map(Math.round);
  } else if (id === 'cu-dpi') {
    const v = Math.round(+t.value); if (!(v >= 1 && v <= 2400)) return; CV.dpi = v;  // 실제 길이(mm)는 그대로, px만 다시 계산
  } else if (t.dataset.cu) {
    const v = parseFloat(t.value); if (!isFinite(v)) return;
    CV.inch = { px: v / CV.dpi, mm: v / MM_PER_IN, cm: v / 2.54, in: v, pt: v / 72 }[t.dataset.cu];
  } else return;
  syncConverter(t);
});

/* ---------------- init ---------------- */
async function init() {
  const saved = await loadAutosave();
  if (saved && saved.doc && Array.isArray(saved.doc.layers)) { S.doc = normDoc(saved.doc); S.assets = saved.assets || {}; }
  else S.doc = makeDoc();
  for (const id in S.assets) ensureAsset(id);
  resetHistory();
  new ResizeObserver(() => {
    const first = !VW, ow = VW, oh = VH; resize();
    if (first) zoomFit();
    else { S.view.x += (VW - ow) / 2; S.view.y += (VH - oh) / 2; draw(); }  // 화면 크기가 바뀌어도 보던 곳 유지 (태블릿 회전 등)
  }).observe($('#viewport'));
  resize(); zoomFit(); setTool('select'); updateUI();
  if (document.fonts) {
    FONTS.forEach(f => document.fonts.load(`600 16px "${f[0]}"`, '가A').catch(() => { }));
    document.fonts.addEventListener('loadingdone', () => { S.doc.layers.forEach(l => l.type === 'text' && fitText(l)); draw(); });
  }
}
init();

matchMedia('(prefers-color-scheme: dark)').addEventListener('change', refreshTheme);
new MutationObserver(refreshTheme).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
