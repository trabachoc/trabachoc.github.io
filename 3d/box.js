// Hộp Trà Ngũ Vị Thảo dựng bằng Three.js: thân hộp, nắp mở được, các gói trà bên trong.
import * as T from './vendor/three-0.186.min.js';

export const W = .57, H = 1, D = .3;
const t = .006, r = .007, CREAM = 0xf3e5ac;

export function makeBox(renderer, onReady) {
  const loader = new T.TextureLoader();
  let waiting = 0;
  const done = () => { if (!--waiting) onReady(); };
  // ảnh nào không tải được thì mặt đó giữ màu giấy, hộp vẫn hiện
  const load = (mat, key, src, color, tint = 0xfff1cc) => {
    waiting++;
    loader.load(new URL('img/' + src, import.meta.url).href, tex => {
      if (color) { tex.colorSpace = T.SRGBColorSpace; mat.color.set(tint); }
      tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
      mat[key] = tex; mat.needsUpdate = true; done();
    }, undefined, done);
  };
  const std = o => new T.MeshStandardMaterial({ color: CREAM, roughness: .55, envMapIntensity: .38, ...o });
  const paper = std(), inner = std({ color: 0xe9dfc4, roughness: .9, envMapIntensity: .3 });
  const printed = src => { const m = std({ roughness: .42 }); load(m, 'map', src, true); return m; };

  const front = printed('hop-truoc.jpg');
  load(front, 'bumpMap', 'hop-noi.png'); front.bumpScale = 2;       // chữ dập nổi

  const box = new T.Group();
  const panel = (w, h, face, x, z, ry) => {
    const m = new T.Mesh(new T.BoxGeometry(w, h, t), [paper, paper, paper, paper, face, inner]);
    m.position.set(x, 0, z); m.rotation.y = ry; box.add(m);
    return m;
  };
  const z = D / 2 - t / 2, x = W / 2 - t / 2;
  panel(W - 2 * r, H, front, 0, z, 0);
  panel(W - 2 * r, H, printed('hop-sau.jpg'), 0, -z, Math.PI);
  panel(D - 2 * r, H, printed('hop-ben-phai.jpg'), x, 0, Math.PI / 2);
  panel(D - 2 * r, H, printed('hop-ben-trai.jpg'), -x, 0, -Math.PI / 2);
  for (const a of [-1, 1]) for (const b of [-1, 1]) {               // gáy hộp bo nhẹ, bắt sáng
    const m = new T.Mesh(edge(H), paper);
    m.position.set(a * (W / 2 - r), 0, b * (D / 2 - r)); box.add(m);
  }
  const base = new T.Mesh(new T.BoxGeometry(W - r, t, D - r), paper);
  base.position.y = -H / 2 + t / 2; box.add(base);

  // nắp: bản lề ở mép sau, có vạt gài phía trước và hai tai hai bên
  const lid = new T.Group(); lid.position.set(0, H / 2, -D / 2 + t);
  const top = new T.Mesh(new T.BoxGeometry(W, t, D - t), [paper, paper, printed('hop-nap.jpg'), inner, paper, paper]);
  top.position.set(0, t / 2, (D - t) / 2); lid.add(top);
  const tuck = new T.Group(); tuck.position.set(0, 0, D - 2.2 * t);
  const flap = new T.Mesh(new T.BoxGeometry(W - .03, .11, t * .7), [paper, paper, paper, paper, paper, inner]);
  flap.position.y = -.055; tuck.add(flap); lid.add(tuck); box.add(lid);
  const ears = [-1, 1].map(s => {
    const g = new T.Group(); g.position.set(s * (W / 2 - t * 1.5), H / 2 - t, 0);
    const m = new T.Mesh(new T.BoxGeometry(.15, t * .6, D - .03), [paper, paper, inner, paper, paper, paper]);
    m.position.x = -s * .075; g.add(m); box.add(g);
    return { g, s };
  });

  // gói trà: hai hàng, sáu lớp
  const bagMat = std({ color: 0xe6dcc6, roughness: .85, envMapIntensity: .35, side: T.DoubleSide, alphaTest: .5 });
  load(bagMat, 'map', 'goi-tra.webp', true, 0xe6dcc6);
  const bagGeo = new T.PlaneGeometry(.25, .333, 1, 1);
  const bags = [];
  for (let row = 0; row < 6; row++) for (const s of [-1, 1]) {
    const m = new T.Mesh(bagGeo, bagMat), k = Math.sin(row * 12.9 + s * 4.1);
    m.position.set(s * .132, 0, -D / 2 + .035 + row * .046);
    m.rotation.set(-.05, k * .05, k * .035);
    box.add(m);
    bags.push({ m, low: .3 + k * .008, high: .53 + (5 - row) * .026 + k * .02, delay: (5 - row) * .05 + (s > 0 ? .06 : 0) });
  }

  // o: 0 là đóng nắp, 1 là mở hẳn
  const ease = v => { v = Math.min(1, Math.max(0, v)); return v * v * (3 - 2 * v); };
  const setOpen = o => {
    lid.rotation.x = -ease(o / .62) * 1.98;
    tuck.rotation.x = ease(o / .5) * .75;
    ears.forEach(({ g, s }) => { g.rotation.z = -s * ease((o - .18) / .5) * 2.15; });
    bags.forEach(b => {
      b.m.visible = o > .01;
      b.m.position.y = b.low + (b.high - b.low) * ease((o - .3 - b.delay) / .4);
    });
  };
  setOpen(0);
  return { box, setOpen };
}

// thanh tròn mảnh theo trục đứng, dùng cho bốn gáy hộp
function edge(h) {
  const n = 12, pos = [], nor = [], idx = [];
  for (let i = 0; i <= n; i++) {
    const a = i / n * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    for (const y of [-h / 2, h / 2]) { pos.push(c * r, y, s * r); nor.push(c, 0, s); }
    if (i < n) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
  g.setIndex(idx);
  return g;
}
