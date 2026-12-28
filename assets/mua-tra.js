{
  const $ = s => document.querySelector(s);
  const PRICES = [95000, 175000, 239000, 319000, 399000, 478000, 559000, 639000, 717000, 799000];
  const PHONE = '0384176477';
  const vnd = n => n.toLocaleString('de-DE') + 'đ';

  // nút phóng to chữ, dùng chung lựa chọn với website
  const fs = $('#fs-btn'), root = document.documentElement;
  fs.setAttribute('aria-pressed', root.classList.contains('big'));
  fs.addEventListener('click', () => {
    const on = root.classList.toggle('big');
    fs.setAttribute('aria-pressed', on);
    try { localStorage.fs = on ? '1' : '0'; } catch (_) {}
  });

  // chọn số hộp; ?hop=1 trên link quảng cáo sẽ chọn sẵn 1 hộp, không ghi thì gợi ý 3 hộp
  // Mỗi ngày uống 2-3 gói nên một hộp 30 gói dùng 10-15 ngày.
  const MAIN = [1, 3, 6];
  const WHO = {1: 'Uống thử', 3: 'Đủ uống cả tháng', 6: 'Cả nhà cùng uống'};
  const want = parseInt(new URLSearchParams(location.search).get('hop'), 10);
  const start = want >= 1 && want <= PRICES.length ? want : 3;
  const price = n => PRICES[n - 1];
  const less = n => n * price(1) - price(n);
  const radio = n => `<input type="radio" name="qty" value="${n}"${n === start ? ' checked' : ''}>`;
  $('#packs').innerHTML = MAIN.map(n =>
    `<label>${radio(n)}<img src="img/mua-tra/${n}-hop.webp" alt="" width="640" height="540"><span class="n">${n} hộp <small>${WHO[n]}</small></span><span class="p"><b>${vnd(price(n))}</b>${less(n) ? ` <s>${vnd(n * price(1))}</s>` : ''}</span><span class="d">Uống ${n * 10}–${n * 15} ngày</span>${less(n) ? `<span class="l">Tiết kiệm ${vnd(less(n))}</span>` : ''}</label>`).join('');
  $('#qty').innerHTML = PRICES.map((p, i) => i + 1).filter(n => !MAIN.includes(n)).map(n =>
    `<label>${radio(n)}<span>${n} hộp</span><b>${vnd(price(n))}</b><em>Tiết kiệm ${vnd(less(n))}</em></label>`).join('');
  const f = $('#order'), E = n => f.elements[n];
  const qty = () => +E('qty').value;
  const label = () => {
    const t = `${qty()} hộp, ${vnd(price(qty()))}`;
    f.querySelector('[type=submit]').textContent = 'Mua ngay ' + t;
    $('#dock-go').textContent = 'Mua ' + t;
  };
  const upd = () => {
    const n = qty();
    $('#t-qty').textContent = n + ' hộp';
    $('#t-sum').textContent = vnd(price(n));
    $('#t-full').textContent = vnd(n * price(1));
    $('#t-less').textContent = vnd(less(n));
    $('#b-full').hidden = $('#b-less').hidden = !less(n);
    if (!MAIN.includes(n)) $('#more').open = true;
    const up = n < 3 ? 3 : 6;
    $('#nudge').hidden = n >= 6;
    if (n < 6) {
      $('#nudge').dataset.to = up;
      $('#nudge').textContent = `Thêm ${vnd(price(up) - price(n))} là có ${up} hộp, tiết kiệm ${vnd(less(up))}. Bấm vào đây để lấy ${up} hộp`;
    }
    label();
  };
  const pick = n => { E('qty').value = n; upd(); };
  f.querySelector('.qty').addEventListener('change', upd);
  $('#nudge').addEventListener('click', () => { pick(+$('#nudge').dataset.to); });
  document.querySelectorAll('a[data-qty]').forEach(a => a.addEventListener('click', () => pick(+a.dataset.qty)));
  upd();

  const cleanPhone = () => E('phone').value.replace(/[^\d+]/g, '');
  const checks = {
    name: () => E('name').value.trim() ? '' : 'Vui lòng ghi họ tên.',
    phone: () => /^(\+?84|0)\d{9,10}$/.test(cleanPhone()) ? '' : 'Số điện thoại chưa đúng, vui lòng xem lại.',
    address: () => E('address').value.trim() ? '' : 'Vui lòng ghi địa chỉ nhận hàng.'
  };
  const check = n => {
    const m = checks[n]();
    $('#e-' + n).textContent = m;
    if (m) E(n).setAttribute('aria-invalid', 'true'); else E(n).removeAttribute('aria-invalid');
    return !m;
  };
  Object.keys(checks).forEach(n => E(n).addEventListener('input', () => { if (E(n).hasAttribute('aria-invalid')) check(n); }));

  // giữ lại chữ đã điền nếu khách lỡ tải lại trang; đóng trang là mất
  Object.keys(checks).forEach(n => {
    try { E(n).value = E(n).value || sessionStorage['don-' + n] || ''; } catch (_) {}
    E(n).addEventListener('input', () => { try { sessionStorage['don-' + n] = E(n).value; } catch (_) {} });
  });

  // xem lại đơn gần nhất trên máy này; chỉ giữ món và số tiền, không giữ tên, số điện thoại, địa chỉ
  const showLast = () => {
    try {
      const d = JSON.parse(localStorage.donTra || 'null');
      if (!d) return;
      $('#last-order p').textContent = `Ngày ${d.ngay}: ${d.mon}, đã gồm thuế và phí giao hàng. Trả tiền khi nhận hàng. Đà Nẵng giao 1 ngày, tỉnh khác 3 đến 4 ngày.`;
      $('#last-order').hidden = false;
    } catch (_) {}
  };
  showLast();

  const valid = () => {
    $('#e-send').textContent = '';
    $('#backup').hidden = true;
    const bad = Object.keys(checks).filter(n => !check(n));
    if (bad.length) { E(bad[0]).focus(); return false; }
    return !E('website').value;
  };
  f.addEventListener('submit', async e => {
    e.preventDefault();
    if (!valid()) return;
    const btn = f.querySelector('[type=submit]'), n = qty(), sum = vnd(price(n));
    const data = new URLSearchParams(new FormData(f));
    data.set('phone', cleanPhone());
    data.set('source', 'landing'); // để bảng đơn ghi đúng kênh
    btn.disabled = true; btn.textContent = 'Đang gửi đơn…';
    try {
      // Apps Script ghi đơn vào Google Sheet rồi trả về {ok: true}; chỉ báo đã nhận khi có câu trả lời đó
      const res = await fetch(f.dataset.url, {method: 'POST', body: data});
      const reply = await res.json();
      if (!reply.ok) throw Object.assign(new Error('not saved'), {code: 2});
      $('#done-tip').textContent = `${n} hộp, ${sum}, miễn phí giao. Cửa hàng sẽ gọi số ${cleanPhone()} để xác nhận rồi gửi trà đi. Nhận trà rồi mới trả tiền.`;
      try { localStorage.donTra = JSON.stringify({ngay: new Date().toLocaleDateString('vi-VN'), mon: `${n} hộp Trà Ngũ Vị Thảo Bác Học, ${sum}`}); } catch (_) {}
      showLast();
      $('#fields').hidden = true; $('#done').hidden = false;
      $('#done').focus({preventScroll: true});
      f.scrollIntoView({block: 'start'});
    } catch (err) {
      // mã 1: không đọc được trả lời của nơi nhận đơn; mã 2: nơi nhận trả lời là chưa ghi được
      $('#e-send').textContent = `Đơn chưa gửi được (mã ${err.code === 2 ? 2 : 1}). Vui lòng gửi đơn bằng một trong hai nút dưới đây, đơn đã viết sẵn.`;
      $('#b-sms').href = `sms:${PHONE}?&body=${encodeURIComponent(orderText())}`;
      $('#b-tip').textContent = 'Hoặc gọi 0384 176 477 để đặt hàng.';
      $('#backup').hidden = false;
    }
    btn.disabled = false; label();
  });

  // gửi đơn không được thì khách gửi đơn viết sẵn qua tin nhắn hoặc Zalo
  const orderText = () => [
    'Đặt Trà Ngũ Vị Thảo Bác Học',
    `${qty()} hộp, ${vnd(price(qty()))}, miễn phí giao hàng`,
    'Tên: ' + E('name').value.trim(),
    'Điện thoại: ' + cleanPhone(),
    'Địa chỉ: ' + E('address').value.trim()
  ].join('\n');
  $('#b-zalo').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(orderText());
      $('#b-tip').textContent = 'Đã chép đơn. Trong Zalo, nhấn giữ ô nhắn tin, chọn Dán, rồi bấm Gửi.';
      location.href = 'https://zalo.me/' + PHONE;
    } catch (_) {
      $('#b-tip').textContent = 'Máy chưa cho chép đơn. Vui lòng bấm nút tin nhắn ở trên, hoặc gọi 0384 176 477.';
    }
  });

  // xem giấy tờ
  const dv = $('#dv');
  $('#docs').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    const t = b.textContent.trim();
    dv.querySelector('b').textContent = t;
    dv.querySelector('.pages').innerHTML = b.dataset.p.split(',').map((n, i) => `<img src="docs/page${n}.jpg" alt="${t}, trang ${i + 1}">`).join('');
    dv.showModal();
    dv.scrollTop = 0;
  });
  dv.querySelector('button').addEventListener('click', () => dv.close());
  dv.addEventListener('click', e => { if (e.target === dv) dv.close(); });

  // ẩn thanh nút dưới đáy khi khách đang ở phần đặt hàng, để không che form
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([x]) => $('#dock').classList.toggle('off', x.isIntersecting)).observe($('#dat-hang'));
  }
}
