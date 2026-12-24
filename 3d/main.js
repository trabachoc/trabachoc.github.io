const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const root = document.documentElement;
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const mix = (a, b, k) => a + (b - a) * k;
const smooth = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };

/* ---------- Số hộp, giá, nút đặt hàng ---------- */
const PRICES = [95000, 175000, 239000, 319000, 399000, 478000, 559000, 639000, 717000];
const vnd = n => n.toLocaleString('de-DE') + 'đ';
let qty = 3, hop = 0;
function setQty(n) {
  qty = clamp(n, 1, 9);
  const sum = PRICES[qty - 1], less = qty * PRICES[0] - sum;
  $('#price').textContent = vnd(sum);
  $('#save').textContent = less ? `Tiết kiệm ${vnd(less)}` : 'Mua thử';
  $('#qty').textContent = qty + ' hộp';
  $('#badge').textContent = qty;
  $('#less').disabled = qty === 1; $('#more').disabled = qty === 9;
  $('#cta').textContent = `Mua ${qty} hộp`;
  $('.bag').setAttribute('aria-label', `Đặt ${qty} hộp`);
  // đơn được ghi ở trang bán trà; ?hop= chọn sẵn đúng số hộp bên đó
  $$('[data-order]').forEach(a => { a.href = `https://trabachoc.github.io/?hop=${qty}#dat-hang`; });
  $$('.chips button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.qty === qty));
}
const pick = n => { setQty(n); hop = 1; };
$('#less').addEventListener('click', () => pick(qty - 1));
$('#more').addEventListener('click', () => pick(qty + 1));
$$('.chips button').forEach(b => b.addEventListener('click', () => pick(+b.dataset.qty)));
setQty(3);

/* ---------- Chữ hiện dần ---------- */
let reveal = null, stacked = null;
function watchCopy() {
  // màn hình dọc: chữ nằm trên, hộp nằm dưới, nên chữ chỉ hiện khi màn đó đã lên gần đúng chỗ
  const now = innerWidth <= 900;
  if (now === stacked) return;
  stacked = now; reveal?.disconnect();
  reveal = new IntersectionObserver(list => list.forEach(e => e.target.classList.toggle('on', e.isIntersecting)), { rootMargin: now ? '-8% 0px -71% 0px' : '-14% 0px -40% 0px' });
  $$('.copy').forEach(el => reveal.observe(el));
}
watchCopy();
addEventListener('resize', watchCopy);

/* ---------- Ruy băng và sóng, vẽ theo bề ngang màn hình ---------- */
const stages = $$('.stage').map(el => ({ el, kind: el.dataset.pose, sec: el.closest('section') }));
const LINE = 'Sáng nấu một ấm, cả nhà cùng uống  •  Trà Ngũ Vị Thảo Bác Học  •  ';
let vw = 0, vh = 0, runLen = 0, runAt = 0, ribbonTop = 0;
function layout() {
  vw = root.clientWidth; vh = innerHeight;
  const thick = clamp(vw * .085, 62, 118), hang = clamp(vw * .06, 34, 92);
  const curve = (svg, ids, y, flip) => {
    const h = hang * 2 + thick;
    svg.style.top = y - h / 2 + 'px'; svg.style.height = h + 'px';
    const m = h / 2, a = flip ? -hang : hang, o = thick;
    const d = `M${-o} ${m + a * .5}C${vw * .25} ${m - a * 1.3} ${vw * .4} ${m - a * .9} ${vw * .55} ${m + a * .15}S${vw * .9} ${m + a * 1.2} ${vw + o * 2} ${m - a * .8}`;
    ids.forEach((id, i) => { const p = $(id); p.setAttribute('d', d); p.style.strokeWidth = thick + 'px'; if (!i) p.style.translate = '0 12px'; });
  };
  const secs = $$('section'), top = i => secs[i].offsetTop;
  ribbonTop = top(1);
  curve($('#ribbon'), ['#rib-shade', '#rib'], ribbonTop + hang * .5, false);
  curve($('#wave'), ['#wav-shade', '#wav'], top(3), true);
  const text = $('#rib-text'), run = $('#rib-run');
  text.style.fontSize = thick * .5 + 'px';
  run.textContent = LINE.replace(/ /g, '\u00a0');
  runLen = run.getComputedTextLength() || 1;
  run.textContent = LINE.replace(/ /g, '\u00a0').repeat(Math.ceil((vw * 1.5 + thick * 4) / runLen) + 1);
  run.setAttribute('startOffset', -runAt % runLen);

  // hộp trà đứng ở đâu là do khung .stage của từng màn quyết định, nên không bao giờ đè lên chữ
  const y0 = scrollY;
  stages.forEach(s => {
    const b = s.el.getBoundingClientRect();
    s.at = s.sec.offsetTop; s.cx = b.left + b.width / 2; s.cy = b.top + y0 + b.height / 2 - s.at; s.w = b.width; s.h = b.height;
  });
  const h = stages[0], ring = $('#orbit'), rw = Math.min(h.w * (vw > 900 ? 1.12 : 1), h.h * .98, 620);
  Object.assign(ring.style, { left: h.cx + 'px', top: h.cy + h.h / 2 + 'px', width: rw + 'px', height: rw * .2 + 'px' });
  $('#grab').style.bottom = -rw * .1 + 'px';
}
layout();
document.fonts?.ready.then(layout);
addEventListener('load', layout);
new ResizeObserver(layout).observe(document.body);

/* ---------- Chữ chạy trên ruy băng ---------- */
const run = $('#rib-run');
function marquee(dt) {
  if (Math.abs(ribbonTop - scrollY - vh / 2) > vh) return;
  runAt = (runAt + dt * vw * .035 + dt * 24) % runLen;
  run.setAttribute('startOffset', -runAt);
}

/* ---------- Hộp trà 3D ---------- */
// fit: chiều cao và bề ngang (theo đơn vị hộp) cần nằm trọn trong khung
const POSES = {
  hero:  { fitH: 1.1,  fitW: .66, dy: -.02, roll: 0,    pitch: .1,  open: 0 },
  open:  { fitH: 1.5,  fitW: .8,  dy: -.2, roll: -.07, pitch: .34, open: 1 },
  small: { fitH: 1.45, fitW: .86, dy: 0,    roll: .1,   pitch: .1,  open: 0 },
  tilt:  { fitH: 1.14, fitW: .92, dy: 0,    roll: -.24, pitch: .2,  open: 0 }
};
const START = -.42;
let peek = 0;                       // 1 khi khách bấm hình thứ hai để mở nắp ở màn đầu
let yaw = START, nudge = 0, spinV = 0, drag = null;

async function start3d() {
  const T = await import('./vendor/three-0.186.min.js');
  const { makeBox } = await import('./box.js');
  const canvas = $('#gl');
  const gl = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  gl.toneMapping = T.ACESFilmicToneMapping; gl.toneMappingExposure = .82;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(24, 1, .1, 50);
  const pm = new T.PMREMGenerator(gl);
  scene.environment = pm.fromScene(new T.RoomEnvironment(), .04).texture;
  const key = new T.DirectionalLight(0xfff8ea, 2.5); key.position.set(-1.6, 2.2, 3.4);
  const rim = new T.DirectionalLight(0xbfe0ff, 2.2); rim.position.set(2.6, 1.4, -2.4);
  scene.add(key, rim);

  let ready = false, born = 0;
  const { box, setOpen } = makeBox(gl, () => { ready = true; });
  const pose = new T.Group(), spin = new T.Group();
  pose.add(spin); spin.add(box); scene.add(pose); pose.visible = false;

  let ratio = Math.min(devicePixelRatio || 1, 2), sw = 0, sh = 0;
  const size = () => {
    sw = canvas.clientWidth; sh = canvas.clientHeight;
    gl.setPixelRatio(ratio); gl.setSize(sw, sh, false);
    cam.aspect = sw / sh; cam.updateProjectionMatrix();
    // đặt máy quay sao cho 1 đơn vị 3D ở mặt z = 0 bằng đúng chiều cao màn hình
    cam.position.z = .5 / Math.tan(cam.fov * Math.PI / 360);
  };
  size(); addEventListener('resize', size);

  const target = y => {
    let i = 0;
    while (i < stages.length - 1 && y >= stages[i + 1].at) i++;
    const a = stages[i], b = stages[i + 1] || a;
    const k = b === a ? 0 : smooth(((y - a.at) / (b.at - a.at) - .12) / .76);
    const one = s => {
      const p = POSES[s.kind], lift = s.kind === 'hero' ? peek : 0;
      const fitH = mix(p.fitH, 1.6, lift), size = Math.min(s.h / fitH, s.w / mix(p.fitW, .8, lift));
      // màn 4 có thể cao hơn màn hình một chút (điện thoại nhỏ): cho hộp trôi theo phần dư
      const over = s === stages[stages.length - 1] ? Math.max(0, y - s.at) : 0;
      return { x: s.cx, y: s.cy - over, s: size, dy: mix(p.dy, -.2, lift), roll: p.roll, pitch: mix(p.pitch, .34, lift), open: Math.max(p.open, lift) };
    };
    const A = one(a), B = one(b), o = {};
    for (const n in A) o[n] = mix(A[n], B[n], k);
    if (stacked && b !== a) {
      // giữa hai màn hộp lên giữa màn hình, rồi lui xuống dưới trước khi chữ của màn mới hiện ra
      const left = b.at - y, p = 1 - left / (b.at - a.at), mid = sh * .54;
      o.y = p < .4 ? mix(A.y, mid, smooth(p / .4)) : mix(mid, B.y + left, smooth((p - .66) / .18));
    }
    return o;
  };

  let cur = null, last = performance.now(), slow = 0, seen = 0, bob = 0, faded = 1;
  function frame(now) {
    requestAnimationFrame(frame);
    const raw = (now - last) / 1000, dt = Math.min(raw, .05); last = now;
    if (!calm.matches) marquee(dt);
    const away = 1 - smooth((scrollY / vh - .06) / .24);      // giá mờ đi trước khi hộp trượt qua
    if (away !== faded) { faded = away; $('.mid').style.opacity = $('.chips').style.opacity = stages[0].el.style.opacity = away; }
    if (!ready || !sw) return;
    if (!born) { born = now; pose.visible = true; }

    // máy yếu thì giảm độ nét để giữ độ mượt
    if (++seen > 40 && raw < .2) { slow = mix(slow, raw, .04); if (slow > .028 && ratio > 1) { ratio = Math.max(1, ratio - .35); slow = 0; seen = 0; size(); } }

    const want = target(scrollY);
    const speed = n => n === 'open' ? 5 : n === 'y' && stacked ? 18 : 9;
    if (!cur) cur = want; else for (const n in want) cur[n] = mix(cur[n], want[n], calm.matches ? 1 : 1 - Math.exp(-dt * speed(n)));

    if (!drag) {
      if (!calm.matches) yaw += dt * .62 * (1 - .7 * Math.cos(yaw));   // chậm lại khi mặt trước hướng ra
      const step = calm.matches ? nudge : nudge * (1 - Math.exp(-dt * 6));
      yaw += step; nudge -= step;
      yaw += spinV * dt; spinV *= Math.exp(-dt * 3);
    }
    spin.rotation.y = yaw;

    const intro = calm.matches ? 1 : 1 - Math.pow(1 - clamp((now - born) / 1100, 0, 1), 3);
    bob = hop ? hop : bob; hop = 0;
    bob = calm.matches ? 0 : Math.max(0, bob - dt * 2.4);
    const s = cur.s / sh * (1 + Math.sin(bob * Math.PI) * .05);
    pose.scale.setScalar(s);
    pose.position.set((cur.x - sw / 2) / sh, (sh / 2 - cur.y) / sh + cur.dy * s - (1 - intro) * .9, 0);
    pose.rotation.set(cur.pitch, 0, cur.roll);
    setOpen(cur.open);
    gl.render(scene, cam);
  }
  requestAnimationFrame(frame);

  /* kéo để xoay: nút dưới hộp và cả vùng quanh hộp */
  const turn = (a) => { nudge += a; };
  $$('.stage').forEach(el => {
    el.addEventListener('pointerdown', e => {
      if (e.button) return;
      drag = { id: e.pointerId, x: e.clientX, t: e.timeStamp };
      spinV = 0; nudge = 0;
      el.setPointerCapture(e.pointerId);
    });
    el.addEventListener('pointermove', e => {
      if (!drag || drag.id !== e.pointerId) return;
      const dx = e.clientX - drag.x, dtm = Math.max(1, e.timeStamp - drag.t);
      yaw += dx * .011;
      spinV = mix(spinV, clamp(dx * .011 / dtm * 1000, -9, 9), .5);
      drag.x = e.clientX; drag.t = e.timeStamp;
    });
    const end = e => {
      if (!drag || drag.id !== e.pointerId) return;
      if (calm.matches || e.timeStamp - drag.t > 90) spinV = 0;
      drag = null;
    };
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
  });
  $('#grab').addEventListener('keydown', e => {
    const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (d) { e.preventDefault(); turn(d * Math.PI / 6); }
  });
  $$('[data-turn]').forEach(b => b.addEventListener('click', () => turn(+b.dataset.turn * Math.PI / 2)));
  $$('.thumbs button').forEach(b => b.addEventListener('click', () => {
    $$('.thumbs button').forEach(o => o.setAttribute('aria-pressed', o === b));
    peek = b.dataset.view === 'open' ? 1 : 0;
  }));

  // chỉ để kiểm tra trang
  window.__tea = { get yaw() { return yaw; }, get cur() { return { ...cur }; }, get ready() { return ready && !!cur; }, get runAt() { return runAt; } };
}
start3d().catch(err => { console.warn('Không chạy được 3D, chuyển sang ảnh hộp.', err); root.classList.add('flat'); });
