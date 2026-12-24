// Nắn thẳng giấy tờ chụp, và ghép 2 mặt căn cước lên 1 mặt A4 đúng cỡ thẻ thật. Mọi thứ chạy trên máy khách.
{
  const MM = 300 / 25.4, THE = { w: Math.round(85.6 * MM), h: Math.round(54 * MM) }, A4 = { w: 2480, h: 3508 };
  const $ = id => document.getElementById(id), hop = $('cccd');
  const MAT = ['truoc', 'sau'];
  let anh = {}, xong = null;

  async function doc(f) {
    const b = await createImageBitmap(f), ti = Math.min(1, 2400 / Math.max(b.width, b.height));
    const c = document.createElement('canvas');
    c.width = b.width * ti; c.height = b.height * ti;
    c.getContext('2d').drawImage(b, 0, 0, c.width, c.height);
    b.close();
    return c;
  }
  // Khung ban đầu nằm giữa hình, đúng tỉ lệ thẻ; khách kéo 4 góc cho khít
  function gocDau(c) {
    const w = Math.min(c.width * .86, c.height * .86 * THE.w / THE.h), h = w * THE.h / THE.w, x = (c.width - w) / 2, y = (c.height - h) / 2;
    return [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
  }
  function ve(m) {
    const a = anh[m], c = $('ve-' + m);
    if (!a) return;
    const x = c.getContext('2d'), ti = Math.min(1, 900 / a.hinh.width);
    c.width = a.hinh.width * ti; c.height = a.hinh.height * ti;
    const g = a.goc.map(p => p.map(v => v * ti)), net = c.width / 140;
    const vien = () => { g.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](...p)); x.closePath(); };
    x.drawImage(a.hinh, 0, 0, c.width, c.height);
    x.fillStyle = 'rgba(10,26,92,.55)'; x.beginPath(); x.rect(0, 0, c.width, c.height); vien(); x.fill('evenodd');
    x.strokeStyle = '#f26200'; x.lineWidth = net; x.beginPath(); vien(); x.stroke();
    for (const p of g) { x.beginPath(); x.arc(...p, net * 4, 0, 7); x.fillStyle = '#fff'; x.fill(); x.stroke(); }
  }
  function capNhat() {
    for (const m of MAT) { $('chinh-' + m).hidden = !anh[m]; if (anh[m]) ve(m); }
    $('cccd-ghep').disabled = !(anh.truoc && anh.sau);
  }
  // Nắn 4 góc thành thẻ thẳng (phép chiếu hình vuông sang tứ giác)
  function nan({ hinh, goc: [a, b, c, d] }, W = THE.w, H = THE.h) {
    const sw = hinh.width, sh = hinh.height;
    const s = hinh.getContext('2d').getImageData(0, 0, sw, sh).data;
    const dx1 = b[0] - c[0], dx2 = d[0] - c[0], dy1 = b[1] - c[1], dy2 = d[1] - c[1];
    const sx = a[0] - b[0] + c[0] - d[0], sy = a[1] - b[1] + c[1] - d[1], dt = dx1 * dy2 - dx2 * dy1;
    const g = (sx * dy2 - dx2 * sy) / dt, h = (dx1 * sy - sx * dy1) / dt;
    const ax = b[0] - a[0] + g * b[0], bx = d[0] - a[0] + h * d[0], ay = b[1] - a[1] + g * b[1], by = d[1] - a[1] + h * d[1];
    const k = document.createElement('canvas'); k.width = W; k.height = H;
    const y = k.getContext('2d'), ra = y.createImageData(W, H), o = ra.data;
    for (let j = 0, i = 0; j < H; j++) for (let q = 0; q < W; q++, i += 4) {
      const u = (q + .5) / W, v = (j + .5) / H, w = g * u + h * v + 1;
      const X = Math.max(0, Math.min(sw - 1.001, (ax * u + bx * v + a[0]) / w)), Y = Math.max(0, Math.min(sh - 1.001, (ay * u + by * v + a[1]) / w));
      const x0 = X | 0, y0 = Y | 0, fx = X - x0, fy = Y - y0, p = (y0 * sw + x0) * 4, r = p + sw * 4;
      for (let z = 0; z < 3; z++) o[i + z] = (s[p + z] * (1 - fx) + s[p + 4 + z] * fx) * (1 - fy) + (s[r + z] * (1 - fx) + s[r + 4 + z] * fx) * fy;
      o[i + 3] = 255;
    }
    y.putImageData(ra, 0, 0);
    return k;
  }
  // 4 góc phải còn là tứ giác lồi, không thì hình bị lật
  const loi4 = g => g.every((p, i) => { const q = g[(i + 1) % 4], r = g[(i + 2) % 4]; return (q[0] - p[0]) * (r[1] - q[1]) - (q[1] - p[1]) * (r[0] - q[0]) > 100; });

  for (const m of [...MAT, 'nan']) {
    if (m !== 'nan') $('tep-' + m).onchange = async e => {
      const f = e.target.files[0]; e.target.value = '';
      if (!f) return;
      $('cccd-loi').textContent = '';
      try { const hinh = await doc(f); anh[m] = { hinh, goc: gocDau(hinh) }; capNhat(); } catch { $('cccd-loi').textContent = 'Không mở được hình này. Anh/chị chụp lại giúp.'; }
    };
    $('xoay-' + m).onclick = () => {
      const h = anh[m].hinh, c = document.createElement('canvas'), x = c.getContext('2d');
      c.width = h.height; c.height = h.width;
      x.translate(c.width, 0); x.rotate(Math.PI / 2); x.drawImage(h, 0, 0);
      anh[m] = { hinh: c, goc: (m === 'nan' ? gocGiay : gocDau)(c) }; ve(m);
    };
    const c = $('ve-' + m); let nam = -1;
    const cho = e => { const r = c.getBoundingClientRect(), h = anh[m].hinh; return [(e.clientX - r.left) * h.width / r.width, (e.clientY - r.top) * h.height / r.height]; };
    c.onpointerdown = e => { const p = cho(e), xa = anh[m].goc.map(q => Math.hypot(q[0] - p[0], q[1] - p[1])); nam = xa.indexOf(Math.min(...xa)); c.setPointerCapture(e.pointerId); };
    c.onpointermove = e => {
      if (nam < 0) return;
      const h = anh[m].hinh, p = cho(e), moi = anh[m].goc.map((q, i) => i === nam ? [Math.max(0, Math.min(h.width, p[0])), Math.max(0, Math.min(h.height, p[1]))] : q);
      if (loi4(moi)) { anh[m].goc = moi; ve(m); }
    };
    c.onpointerup = c.onpointercancel = () => { nam = -1; };
  }
  $('cccd-ghep').onclick = () => {
    const c = document.createElement('canvas'), x = c.getContext('2d');
    c.width = A4.w; c.height = A4.h;
    x.fillStyle = '#fff'; x.fillRect(0, 0, A4.w, A4.h);
    const cach = Math.round(20 * MM), tren = Math.round(40 * MM), trai = (A4.w - THE.w) >> 1;
    MAT.forEach((m, i) => { // cắt bo góc như thẻ thật để không dính nền phía sau
      const y = tren + i * (THE.h + cach);
      x.save(); x.beginPath();
      const r = 3.2 * MM, p = trai + THE.w, q = y + THE.h;
      x.moveTo(trai + r, y); x.arcTo(p, y, p, q, r); x.arcTo(p, q, trai, q, r); x.arcTo(trai, q, trai, y, r); x.arcTo(trai, y, p, y, r);
      x.clip(); x.drawImage(nan(anh[m]), trai, y); x.restore();
    });
    hop.close(); xong(c);
  };
  /* Giấy tờ chụp thường: xem từng hình, nắn thẳng hoặc để nguyên */
  const gocGiay = c => { const x = c.width * .06, y = c.height * .06; return [[x, y], [c.width - x, y], [c.width - x, c.height - y], [x, c.height - y]]; };
  function nanTrang(a) {
    const dai = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]), [g1, g2, g3, g4] = a.goc;
    const w = (dai(g1, g2) + dai(g4, g3)) / 2, h = (dai(g1, g4) + dai(g2, g3)) / 2, ngang = w > h;
    const W = ngang ? 2000 : 1414, H = ngang ? 1414 : 2000, ti = w / h;
    if (Math.abs(ti / (W / H) - 1) < .12) return nan(a, W, H); // gần đúng khổ A4 thì trải kín trang
    const m = Math.min(W * .9 / ti, H * .9), k = nan(a, Math.round(m * ti), Math.round(m)), c = document.createElement('canvas'), x = c.getContext('2d');
    c.width = W; c.height = H; x.fillStyle = '#fff'; x.fillRect(0, 0, W, H);
    x.drawImage(k, (W - k.width) >> 1, (H - k.height) >> 1);
    return c;
  }
  let hang = [], ra = [], coNan = false, xongNan = null;
  function hinhKe() {
    if (ra.length === hang.length) { const kq = ra, n = coNan, cb = xongNan; $('nan').close(); cb(kq, n); return; }
    const c = hang[ra.length];
    anh.nan = { hinh: c, goc: gocGiay(c) };
    $('nan-dem').textContent = hang.length > 1 ? `Hình ${ra.length + 1} trên ${hang.length}` : '';
    ve('nan'); $('nan').scrollTop = 0;
  }
  $('nan-ok').onclick = () => { ra.push(nanTrang(anh.nan)); coNan = true; hinhKe(); };
  $('nan-nguyen').onclick = () => { ra.push(anh.nan.hinh); hinhKe(); };
  $('nan-dong').onclick = () => $('nan').close();
  $('nan').addEventListener('close', () => { hang = []; ra = []; anh = {}; });
  window.moNan = (hinh, cb) => { hang = hinh; ra = []; coNan = false; xongNan = cb; $('nan').showModal(); hinhKe(); };

  $('cccd-dong').onclick = () => hop.close();
  hop.addEventListener('close', () => { anh = {}; });
  window.moCccd = cb => { anh = {}; xong = cb; $('cccd-loi').textContent = ''; capNhat(); hop.showModal(); hop.scrollTop = 0; };
}
