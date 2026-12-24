// Mục Photo: đọc file ngay trên điện thoại khách, chọn kiểu in, tính tiền, đi thử các bước.
{
  const $ = id => document.getElementById(id);
  const tien = n => Math.round(n).toLocaleString('vi-VN') + 'đ';
  const thoat = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const MOI_LAN = 30, MB_TOI_DA = 40;
  const LOAI = { den: 'Đen trắng', mau: 'In màu' };
  // Kiểu in chung cho cả đơn. File nào bật "chỉnh riêng" (rieng) thì không theo kiểu chung nữa.
  const GOC = { kho: 'A4', mau: 'den', mat: 1, dong: 'khong', kieng: 'khong', ban: 1 };
  const chung = { id: 'chung', ...GOC };
  const kieuChung = () => Object.fromEntries(Object.keys(GOC).map(k => [k, chung[k]]));
  // Tờ ghép CCCD luôn là A4, 1 mặt, không đóng quyển
  const CO_DINH = { kho: 'A4', mat: 1, dong: 'khong', kieng: 'khong' };
  const kieuCho = d => ({ ...kieuChung(), ...(d.ghep ? CO_DINH : {}) });
  let ds = [], so = 0, hen = [];
  pdfjsLib.GlobalWorkerOptions.workerSrc = 'vendor/pdfjs/pdf.worker.min.js';

  const taiLieu = (ten, n, them) => ({
    id: ++so, ten, n, chon: new Set(Array.from({ length: n }, (_, i) => i + 1)), hien: Math.min(n, MOI_LAN),
    ...kieuChung(), rieng: false, trang: false, ...them
  });
  // Hình đem in: bản đủ nét, không dấu chìm
  const hinhIn = d => d.hinh.map(h => { if (!d.trang) return h; const c = document.createElement('canvas'); c.width = h.width; c.height = h.height; c.getContext('2d').drawImage(h, 0, 0); lamTrang(c); return c; });

  /* Đọc file */
  async function docPdf(f, ten = f.name) {
    // isEvalSupported tắt để file lạ không chạy được mã trong trang
    const pdf = await pdfjsLib.getDocument({ data: await f.arrayBuffer(), isEvalSupported: false }).promise;
    return taiLieu(ten, pdf.numPages, { pdf });
  }
  async function docHinh(f) {
    const b = await createImageBitmap(f), ti = Math.min(1, 2200 / Math.max(b.width, b.height));
    const c = document.createElement('canvas');
    c.width = b.width * ti; c.height = b.height * ti;
    c.getContext('2d').drawImage(b, 0, 0, c.width, c.height);
    b.close();
    return c;
  }
  // File Word: máy của tiệm đổi sang PDF, khách xem đúng bản sẽ in
  let choWord = [];
  const LOI_WORD = { 'mat-khau': 'file có mật khẩu. Anh/chị gỡ mật khẩu rồi gửi lại.', lau: 'tiệm chưa đổi được file Word lúc này. Anh/chị thử lại, hoặc lưu file thành PDF rồi chọn lại giúp.', 'khong-an-toan': 'file có macro hoặc lấy nội dung từ nơi khác nên tiệm không mở. Anh/chị lưu thành PDF rồi chọn lại giúp.', hong: 'không mở được file này. Anh/chị thử lưu thành PDF rồi chọn lại giúp.' };
  const veCho = () => {
    $('cho-word').innerHTML = choWord.map(w => `<div><span><b>${thoat(w.ten)}</b><small>Đang đổi sang PDF để anh/chị xem trước, thường dưới 1 phút</small></span><button type="button" data-bo="${w.id}">Bỏ</button></div>`).join('');
  };
  $('cho-word').onclick = e => { const b = e.target.closest('[data-bo]'); if (b) { choWord = choWord.filter(w => w.id != b.dataset.bo); veCho(); } };
  async function nhanWord(f) {
    const w = { id: ++so, ten: f.name }, con = () => choWord.includes(w);
    choWord.push(w); veCho();
    try {
      const d = await docPdf(new Blob([await donThat.doiWord(f, con)]), f.name);
      if (con()) ds.push(d); else d.pdf.destroy();
    } catch (e) { if (con()) $('loi-tep').textContent += `${$('loi-tep').textContent ? '\n' : ''}${f.name}: ${LOI_WORD[e.word] || (e.word ? LOI_WORD.hong : 'chưa gửi được file về tiệm. Anh/chị chọn lại giúp.')}`; }
    choWord = choWord.filter(x => x !== w); veCho(); veDs();
  }
  async function nhan(files) {
    const loi = [], hinh = [];
    $('loi-tep').textContent = '';
    for (const f of files) {
      const pdf = f.type === 'application/pdf' || /\.pdf$/i.test(f.name);
      if (f.size > MB_TOI_DA * 1048576) { loi.push(`${f.name}: nặng hơn ${MB_TOI_DA} MB, anh/chị gửi qua Zalo tiệm giúp.`); continue; }
      try {
        if (pdf) ds.push(await docPdf(f));
        else if (/^image\//.test(f.type)) hinh.push(await docHinh(f));
        else if (/\.docx?$/i.test(f.name)) {
          if (!API_PHOTO) loi.push(`${f.name}: bản xem thử chưa đổi được file Word.`);
          else if (f.size > 20 * 1048576) loi.push(`${f.name}: file Word nặng hơn 20 MB. Anh/chị lưu thành PDF rồi chọn lại giúp.`);
          else nhanWord(f); // không chờ, để file khác hiện ngay
        }
        else loi.push(`${f.name}: app chỉ nhận PDF, Word và hình. Anh/chị lưu file thành PDF rồi gửi lại.`);
      } catch (e) {
        loi.push(e.name === 'PasswordException' ? `${f.name}: file có mật khẩu. Anh/chị gỡ mật khẩu rồi gửi lại.` : `${f.name}: không mở được file này.`);
      }
    }
    if (hinh.length) moNan(hinh, (kq, nan) => { ds.push(taiLieu(kq.length > 1 ? `${kq.length} hình chụp giấy tờ` : 'Hình chụp giấy tờ', kq.length, { hinh: kq, nan, chup: true })); veDs(); });
    $('loi-tep').textContent = loi.join('\n');
    if (files.length && !loi.length) $('chi-dan').open = false;
    veDs();
  }
  function taiLieuMau() {
    const hinh = Array.from({ length: 12 }, (_, i) => {
      const c = document.createElement('canvas'), x = c.getContext('2d');
      c.width = 620; c.height = 877;
      x.fillStyle = i ? '#fff' : '#0a1a5c'; x.fillRect(0, 0, 620, 877);
      x.fillStyle = i ? '#1a2036' : '#fff';
      x.font = '800 ' + (i ? 30 : 58) + 'px Be Vietnam Pro,sans-serif';
      if (!i) { x.fillText('Tài liệu', 60, 330); x.fillText('ôn tập', 60, 405); x.fillStyle = '#f26200'; x.fillRect(60, 440, 150, 14); return c; }
      x.fillText('Bài ' + i, 60, 90);
      for (let d = 0; d < 22; d++) { if (i % 4 === 0 && d > 6 && d < 15) continue; x.fillStyle = '#9aa3bb'; x.fillRect(60, 130 + d * 30, d % 5 === 4 ? 280 : 500, 9); }
      if (i % 4 === 0) [90, 150, 120, 200].forEach((h, k) => { x.fillStyle = ['#1d4ed8', '#f26200', '#07612c', '#ffd23f'][k]; x.fillRect(110 + k * 105, 560 - h, 70, h); });
      x.fillStyle = '#5b6279'; x.font = '400 18px Be Vietnam Pro,sans-serif'; x.fillText(String(i + 1), 300, 840);
      return c;
    });
    ds.push(taiLieu('Tài liệu mẫu', 12, { hinh, laMau: true }));
    veDs();
  }

  /* Vẽ trang */
  function lamTrang(c) { // chia cho nền giấy để hết bóng tối, chữ đậm lên
    const w = c.width, h = c.height, x = c.getContext('2d'), a = x.getImageData(0, 0, w, h);
    const n = document.createElement('canvas'), y = n.getContext('2d');
    n.width = Math.max(1, w >> 5); n.height = Math.max(1, h >> 5);
    y.imageSmoothingQuality = 'high'; y.drawImage(c, 0, 0, n.width, n.height);
    const p = document.createElement('canvas'), z = p.getContext('2d');
    p.width = w; p.height = h; z.drawImage(n, 0, 0, w, h);
    const b = z.getImageData(0, 0, w, h).data, d = a.data;
    for (let i = 0; i < d.length; i++) if (i % 4 < 3) d[i] = Math.max(0, Math.min(255, (d[i] / Math.max(40, b[i]) - .45) * 480));
    x.putImageData(a, 0, 0);
  }
  // Bản xem của giấy tờ chụp: nhỏ và có dấu chìm, để không lưu hình về dùng mà khỏi in. Bản in không có dấu.
  function dongDau(c) {
    const x = c.getContext('2d'), co = Math.max(9, c.width / 17);
    x.save(); x.translate(c.width / 2, c.height / 2); x.rotate(-.5); x.textAlign = 'center'; x.font = `800 ${co}px Be Vietnam Pro,sans-serif`;
    x.lineWidth = co / 9; x.strokeStyle = 'rgba(255,255,255,.65)'; x.fillStyle = 'rgba(10,26,92,.42)';
    const r = Math.hypot(c.width, c.height) / 2;
    for (let y = -r, k = 0; y < r; y += co * 2.6, k++) for (let z = -r - (k % 2) * co * 5; z < r + co * 5; z += co * 10) { x.strokeText('INNHANH PB xem thử', z, y); x.fillText('INNHANH PB xem thử', z, y); }
    x.restore();
  }
  async function veTrang(d, i, c, rong) {
    const dau = d.ghep || d.chup;
    if (dau) rong = Math.min(rong, 640);
    if (d.pdf) {
      const p = await d.pdf.getPage(i), v = p.getViewport({ scale: rong / p.getViewport({ scale: 1 }).width });
      c.width = v.width; c.height = v.height;
      await p.render({ canvasContext: c.getContext('2d'), viewport: v }).promise;
    } else {
      const h = d.hinh[i - 1], ti = Math.min(1, rong / h.width);
      c.width = h.width * ti; c.height = h.height * ti;
      const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(h, 0, 0, c.width, c.height);
      if (d.trang) lamTrang(c);
      if (dau) dongDau(c);
    }
  }
  const nhin = new IntersectionObserver(es => {
    for (const e of es) if (e.isIntersecting) {
      nhin.unobserve(e.target);
      const d = ds.find(x => x.id == e.target.dataset.d);
      if (d) veTrang(d, +e.target.dataset.i, e.target, 200).catch(() => {});
    }
  }, { rootMargin: '300px' });

  /* Khung từng tài liệu */
  const nhom = (d, ten, nhan, muc) => `<div class="nhom"><div class="nhan" id="${ten}-${d.id}-n">${nhan}</div><div role="radiogroup" aria-labelledby="${ten}-${d.id}-n">${muc.map(([v, t, s]) =>
    `<label><input type="radio" name="${ten}-${d.id}" data-o="${ten}" value="${v}"${String(d[ten]) === String(v) ? ' checked' : ''}><span>${t}${s ? `<small>${s}</small>` : ''}</span></label>`).join('')}</div></div>`;
  const khungKieu = d => `<div class="chon2">
${nhom(d, 'mau', 'Màu in', [['den', 'Đen trắng'], ['mau', 'In màu']])}
${d.ghep ? '</div>' : `${nhom(d, 'mat', 'Số mặt', [[1, '1 mặt'], [2, '2 mặt']])}
${nhom(d, 'kho', 'Khổ giấy', [['A4', 'A4'], ['A3', 'A3']])}
${nhom(d, 'dong', 'Đóng quyển', [['khong', 'Không'], ['co', 'Đóng quyển', '10.000đ/quyển, gồm bìa']])}
<div data-kieng>${nhom(d, 'kieng', 'Thêm bìa kiếng 2 bên', [['khong', 'Không'], ['co', 'Có bìa kiếng', 'thêm 5.000đ/quyển']])}</div>
</div>`}
<div class="nhan" id="b-${d.id}">Số bản</div><div class="dem" role="group" aria-labelledby="b-${d.id}"><button type="button" data-ban="-1" aria-label="Bớt một bản">−</button><input type="number" data-so min="1" max="999" value="${d.ban}" aria-label="Số bản"><button type="button" data-ban="1" aria-label="Thêm một bản">+</button></div>`;
  const khungTrang = d => Array.from({ length: d.hien }, (_, k) => k + 1).map(i =>
    `<div class="trang" data-p="${i}"><button type="button" data-xem="${i}" aria-label="Xem lớn trang ${i}"><canvas width="66" height="93" data-d="${d.id}" data-i="${i}"></canvas></button><em></em><label><input type="checkbox" data-tr="${i}" aria-label="In trang ${i}">${i}</label></div>`).join('')
    + (d.hien < d.n ? `<div class="trang"><button type="button" data-them>Xem thêm ${Math.min(MOI_LAN, d.n - d.hien)} trang</button></div>` : '');
  function veDs() {
    const el = $('ds');
    for (const c of [...el.children]) if (!ds.some(d => d.id == c.dataset.id)) c.remove();
    for (const d of ds) if (!el.querySelector(`[data-id="${d.id}"]`)) {
      const a = document.createElement('article');
      a.className = 'tl'; a.dataset.id = d.id;
      a.innerHTML = `<header><h3>${thoat(d.ten)}<small>${d.n} trang</small></h3><button type="button" class="xoa" data-xoa>Bỏ</button></header>
<div class="day">${khungTrang(d)}</div>
<label>Trang cần in <input data-khoang placeholder="Ví dụ 1-5, 8" inputmode="text" autocomplete="off" aria-describedby="k-${d.id}"></label><p class="nho" id="k-${d.id}"></p>
${d.hinh && !d.laMau && !d.ghep ? '<label><input type="checkbox" data-trang> Làm trắng nền giấy, rõ chữ</label>' : ''}
<label class="rieng"><input type="checkbox" data-rieng> Chọn kiểu in riêng cho file này</label><div class="kieu" hidden></div>`;
      el.append(a);
      a.querySelectorAll('canvas').forEach(c => nhin.observe(c));
    }
    ds.forEach(d => capNhat(d));
    $('o-tien').hidden = $('o-tt').hidden = !ds.length;
    tinh();
  }
  const the = d => d === chung ? $('chung') : $('ds').querySelector(`[data-id="${d.id}"]`);
  function capNhatKieu(d) { // khung chọn kiểu in, dùng cho cả kiểu chung lẫn kiểu riêng
    const a = the(d);
    if (!d.ghep) a.querySelector('[data-kieng]').hidden = d.dong === 'khong';
    if (d !== chung) return;
    const luot = d.mat === 2 && CACH_TINH.haiMat === 'mat' ? 2 : 1;
    a.querySelector('.ket').textContent = `${LOAI[d.mau]}, ${d.kho}, ${d.mat} mặt: ${tien(BANG_GIA[d.mau][0][1] * luot * (d.kho === 'A3' ? CACH_TINH.heSoA3 : 1))} mỗi tờ, in nhiều giá giảm`;
  }
  function veChung() {
    $('chung').innerHTML = khungKieu(chung) + '<p class="ket"></p>';
    capNhatKieu(chung);
  }
  function theoChung() { // kiểu chung đổi thì các file không chỉnh riêng đổi theo
    capNhatKieu(chung);
    for (const d of ds) if (!d.rieng) { Object.assign(d, kieuCho(d)); capNhat(d, true); }
    tinh();
  }
  function capNhat(d, giuO) {
    const a = the(d), l = lenhIn(d), bia = new Set(l.filter(x => x.giay === 'bia').flatMap(x => x.trang));
    a.classList.toggle('den', d.mau === 'den');
    a.querySelectorAll('[data-p]').forEach(t => {
      const i = +t.dataset.p, co = d.chon.has(i);
      t.classList.toggle('bo', !co); t.classList.toggle('labia', bia.has(i));
      t.querySelector('em').textContent = bia.has(i) ? 'bìa' : '';
      t.querySelector('[data-tr]').checked = co;
    });
    if (!giuO) a.querySelector('[data-khoang]').value = vietTrang(d.chon);
    if (d.rieng) capNhatKieu(d);
    a.querySelector('.rieng').hidden = ds.length < 2 && !d.rieng;
    $('k-' + d.id).textContent = d.chon.size ? `Đã chọn ${d.chon.size} trang` : 'Chưa chọn trang nào';
  }

  /* Tiền */
  function tinh() {
    const t = tinhTien(ds);
    $('bang-tien').innerHTML = t.dong.map(o => `<tr><td>${LOAI[o.loai]}, ${o.kho}<small>${o.to.toLocaleString('vi-VN')} tờ${o.dem !== o.to ? `, ${o.dem.toLocaleString('vi-VN')} mặt in` : ''}</small></td><td>${tien(o.tien)}</td></tr>`).join('')
      + (t.bu ? `<tr><td>Cho đủ mức tối thiểu ${tien(BANG_GIA.toiThieu)}</td><td>${tien(t.bu)}</td></tr>` : '')
      + (t.quyen ? `<tr><td>Đóng ${t.quyen} quyển<small>Gồm bìa in và bìa lót sau${t.kieng ? `, ${t.kieng} quyển có bìa kiếng 2 bên` : ''}</small></td><td>${tien(t.tienDong)}</td></tr>` : '')
      + (t.ghep ? `<tr><td>Thiết kế<small>Ghép, nắn thẳng giấy tờ</small></td><td>${tien(t.tienGhep)}</td></tr>` : '')
      + `<tr class="cong"><td>Tổng cộng</td><td>${tien(t.tong)}</td></tr>`;
    $('dt-to').textContent = t.to.toLocaleString('vi-VN') + ' tờ';
    $('dt-tien').textContent = tien(t.tong);
    $('day-tong').hidden = !ds.length || $('buoc-dat').hidden;
    return t;
  }
  const dongGia = (ten, b) => `<table class="gia"><caption>${ten}</caption>${b.map(([tu, g], i) => `<tr><td>${b[i + 1] ? `${tu.toLocaleString('vi-VN')} đến ${(b[i + 1][0] - 1).toLocaleString('vi-VN')} tờ` : `Từ ${tu.toLocaleString('vi-VN')} tờ`}</td><td>${tien(g)}/tờ</td></tr>`).join('')}</table>`;
  $('bang-gia').innerHTML = `<p class="nho">Giá A4. Mỗi đơn in tối thiểu ${tien(BANG_GIA.toiThieu)}.</p>` + dongGia(LOAI.den, BANG_GIA.den) + dongGia(LOAI.mau, BANG_GIA.mau) + `<p class="nho">Đóng quyển ${tien(BANG_GIA.dongQuyen)}/quyển, gồm bìa in và bìa lót sau. Bìa kiếng 2 bên thêm ${tien(BANG_GIA.biaKieng)}. Ghép, nắn giấy tờ ${tien(BANG_GIA.nanGiayTo)} một đơn.</p>`;

  /* Bấm và gõ trong khung tài liệu */
  const cua = e => e.currentTarget === $('chung') ? chung : ds.find(d => d.id == e.target.closest('.tl')?.dataset.id);
  const moLai = (d, a) => { a.querySelector('.day').innerHTML = khungTrang(d); a.querySelectorAll('.day canvas').forEach(c => nhin.observe(c)); capNhat(d); };
  const khiBam = async e => {
    const b = e.target.closest('button'), d = cua(e);
    if (!b || !d) return;
    if ('xoa' in b.dataset) { ds = ds.filter(x => x !== d); d.pdf?.destroy(); veDs(); }
    else if ('them' in b.dataset) { const a = the(d), cu = a.querySelector('.day').scrollLeft; d.hien = Math.min(d.n, d.hien + MOI_LAN); moLai(d, a); a.querySelector('.day').scrollLeft = cu; }
    else if (b.dataset.ban) { d.ban = Math.max(1, Math.min(999, d.ban + +b.dataset.ban)); the(d).querySelector('[data-so]').value = d.ban; if (d === chung) theoChung(); else { capNhat(d, true); tinh(); } }
    else if (b.dataset.xem) {
      const i = +b.dataset.xem, c = $('xem').querySelector('canvas');
      c.className = d.mau === 'den' && !b.parentNode.classList.contains('labia') ? 'den' : '';
      await veTrang(d, i, c, 1000).catch(() => {}); $('xem').showModal();
    }
  };
  const khiGo = e => {
    const d = cua(e), i = e.target;
    if (!d) return;
    if ('rieng' in i.dataset) {
      const k = the(d).querySelector('.kieu');
      d.rieng = i.checked; k.hidden = !d.rieng; Object.assign(d, kieuCho(d)); k.innerHTML = d.rieng ? khungKieu(d) : '';
    }
    else if (i.dataset.o) d[i.dataset.o] = i.dataset.o === 'mat' ? +i.value : i.value;
    else if (i.dataset.tr) d.chon[i.checked ? 'add' : 'delete'](+i.dataset.tr);
    else if ('so' in i.dataset) d.ban = Math.max(1, Math.min(999, Math.floor(+i.value) || 1));
    else if ('trang' in i.dataset) { d.trang = i.checked; moLai(d, the(d)); return; }
    else if ('khoang' in i.dataset) {
      const s = docTrang(i.value, d.n);
      i.setAttribute('aria-invalid', !s);
      // gõ sai thì coi như chưa chọn trang, để không in nhầm trang cũ
      d.chon = s || new Set(); capNhat(d, true);
      if (!s) $('k-' + d.id).textContent = `Chưa đúng. Gõ số từ 1 tới ${d.n}, ví dụ 1-5, 8`;
      tinh(); return;
    }
    if (d === chung) theoChung(); else { capNhat(d, !i.dataset.tr); tinh(); }
  };
  const khiRoi = e => { const d = cua(e); if (d && 'so' in e.target.dataset) e.target.value = d.ban; };
  for (const id of ['ds', 'chung']) { $(id).addEventListener('click', khiBam); $(id).addEventListener('input', khiGo); $(id).addEventListener('change', khiRoi); }
  $('xem').querySelector('button').onclick = () => $('xem').close();
  $('xem').onclick = e => { if (e.target === $('xem')) $('xem').close(); };
  $('tep').onchange = $('tep-hinh').onchange = async e => { const f = [...e.target.files]; e.target.value = ''; await nhan(f); };
  for (const id of ['ds', 'xem']) $(id).addEventListener('contextmenu', e => { if (e.target.closest('canvas,button')) e.preventDefault(); });
  $('mau').onclick = taiLieuMau;
  $('nut-cccd').onclick = () => moCccd(to => { ds.push(taiLieu('Căn cước công dân, 2 mặt trên 1 tờ', 1, { hinh: [to], ghep: true, ...CO_DINH })); veDs(); });

  /* Khung thử giá */
  document.querySelectorAll('[name=haiMat]').forEach(i => i.addEventListener('input', () => { CACH_TINH.haiMat = document.querySelector('[name=haiMat]:checked').value; capNhatKieu(chung); tinh(); }));
  $('layGiaReHon').addEventListener('input', e => { CACH_TINH.layGiaReHon = e.target.checked; tinh(); });

  /* Các bước đặt */
  const moBuoc = id => {
    for (const b of ['buoc-dat', 'buoc-lai', 'buoc-xong']) $(b).hidden = b !== id;
    tinh(); scrollTo(0, 0); $(id).querySelector('h2').focus({ preventScroll: true });
  };
  const mayMau = kho => kho === 'A3' ? 'L15150' : '5210-1'; // màu và bìa; 5210-1 chỉ in tới A4, bìa lấy giấy ở khay sau
  const phieuIn = coMay => ds.map((d, k) => `${k + 1}. ${d.ten}\n` + lenhIn(d).map(x =>
    `   Trang ${vietTrang(new Set(x.trang))}: ${x.kho}, ${x.giay === 'bia' ? 'bìa dày, màu' : (x.mau === 'den' ? 'giấy thường, đen trắng' : 'giấy thường, màu')}, ${x.mat} mặt, ${x.ban} bản = ${x.to} tờ${coMay ? `, máy ${x.mau === 'den' ? '8001 hoặc 7001' : mayMau(x.kho)}${x.giay === 'bia' ? ' khay Rear' : ''}` : ''}`).join('\n')
    + (d.dong !== 'khong' ? `\n   Bìa lót sau: ${d.ban} tờ bìa dày trắng${coMay ? `, máy ${mayMau(d.kho)} khay Rear` : ''}\n   Đóng ${d.ban} quyển${d.kieng === 'co' ? ', bìa kiếng 2 bên' : ''}` : '')).join('\n\n');
  const khach = () => `Người nhận: ${$('ho-ten').value.trim()}, ${$('sdt').value.trim()}` + ($('ghi-chu').value.trim() ? `\nDặn thêm: ${$('ghi-chu').value.trim()}` : '');
  $('xem-lai').onclick = () => {
    const rong = ds.find(d => !d.chon.size);
    const loi = choWord.length ? 'File Word đang đổi sang PDF, anh/chị đợi chút giúp.' : rong ? `"${rong.ten}" chưa chọn trang nào để in.` : !$('ho-ten').value.trim() ? 'Anh/chị điền họ tên giúp.' : !/^(0|\+?84)\d{9}$/.test($('sdt').value.replace(/[\s.-]/g, '')) ? 'Số điện thoại chưa đúng, cần đủ 10 số.' : '';
    $('loi').textContent = loi;
    if (loi) return;
    $('tom-tat').textContent = phieuIn() + '\n\n' + khach() + '\n\nTổng cộng: ' + tien(tinhTien(ds).tong);
    $('dong-y').checked = false; $('xac-nhan').disabled = true;
    moBuoc('buoc-lai');
  };
  $('dt-nut').onclick = () => { $('o-tt').scrollIntoView({ behavior: 'smooth' }); };
  $('dong-y').onchange = e => { $('xac-nhan').disabled = !e.target.checked; };
  $('sua').onclick = () => moBuoc('buoc-dat');
  /* Chạy thật: hỏi tiệm vài giây một lần để biết tiền về chưa, in xong chưa */
  const NOI = { 'da-tra-tien': [1, 'Đã nhận tiền. Bấm Chạy in để đưa tài liệu lên máy.'], 'da-len-may': [2, 'Đơn hàng đã lên máy.'], 'dang-in': [2, 'Đơn hàng đã lên máy, đang in.'], 'da-in': [3, 'In xong, mời anh/chị tới lấy.'], 'can-ho-tro': [2, 'Máy cần người của tiệm xem lại. Anh/chị gọi 0364 020 184 giúp.'] };
  function hienThat(tt) {
    const [buoc, chu] = NOI[tt] || [0, ''];
    [...$('tt').children].forEach((x, i) => x.classList.toggle('roi', i <= buoc));
    $('bao').textContent = chu; $('chay').disabled = tt !== 'da-tra-tien';
    $('chay').textContent = tt === 'da-tra-tien' ? 'Chạy in' : buoc >= 2 ? 'Đã gửi lên máy' : 'Chờ thanh toán';
  }
  function theoDoi(ma, tu = Date.now()) {
    hen = [setTimeout(async () => {
      let tt; try { tt = (await donThat.hoi(ma)).trangThai; hienThat(tt); } catch { }
      if (tt !== 'da-in' && tt !== 'can-ho-tro' && Date.now() - tu < 36e5) theoDoi(ma, tu);
    }, Date.now() - tu < 6e5 ? 5000 : 20000)];
  }
  async function guiThat(ma, tong) {
    const nut = $('xac-nhan'), cu = nut.textContent;
    nut.disabled = true; nut.textContent = 'Đang gửi tài liệu về tiệm...'; $('loi-gui').textContent = '';
    try {
      await donThat.gui({ maDon: ma, ten: $('ho-ten').value.trim(), sdt: $('sdt').value, ghiChu: $('ghi-chu').value.trim(), soTien: tong, dongYGiu7Ngay: $('dong-y').checked }, ds.map(d => ({ ...d, hinhIn: () => hinhIn(d) })));
      return true;
    } catch (e) { $('loi-gui').textContent = 'Chưa gửi được: ' + e.message + '. Anh/chị bấm lại giúp.'; nut.disabled = false; return false; }
    finally { nut.textContent = cu; }
  }
  $('xac-nhan').onclick = async () => {
    const n = new Date(), p = x => String(x).padStart(2, '0');
    $('q-ma').textContent = 'PH' + p(n.getDate()) + p(n.getMonth() + 1) + Array.from({ length: 4 }, () => 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[Math.random() * 31 | 0]).join('');
    $('q-tien').textContent = tien(tinhTien(ds).tong);
    const sdt = $('sdt').value.replace(/\D/g, '').replace(/^84/, '0'), han = new Date(n); han.setDate(han.getDate() + 7);
    $('phieu').innerHTML = `<b>Phiếu đơn hàng ${$('q-ma').textContent}</b><small>${p(n.getHours())}:${p(n.getMinutes())}, ${p(n.getDate())}/${p(n.getMonth() + 1)}/${n.getFullYear()}</small><p>${thoat(khach())}</p><p>${thoat(phieuIn(true))}</p><p>Tên file lưu tới ${p(han.getDate())}/${p(han.getMonth() + 1)}/${han.getFullYear()}:\n${ds.map((d, k) => `${sdt}_${$('q-ma').textContent}_${k + 1}.pdf`).join('\n')}</p><strong>${$('q-tien').textContent}</strong>`;
    if (API_PHOTO) {
      const ma = $('q-ma').textContent, tong = tinhTien(ds).tong;
      if (!await guiThat(ma, tong)) return;
      for (const i of ['don-gia', 'o-chu', 'o-phieu']) $(i).hidden = true; // phần chỉ dành cho bản xem thử
      $('q-dau').textContent = 'SEVQR '; // VietinBank cần chữ này đứng đầu thì SePay mới báo tiền về
      const anh = new Image(); anh.alt = 'Mã QR chuyển khoản ' + tien(tong); anh.src = donThat.qr(ma, tong); $('o-qr').replaceChildren(anh);
      hen.forEach(clearTimeout); hienThat('cho-tien'); moBuoc('buoc-xong'); theoDoi(ma);
      return;
    }
    const li = [...$('tt').children];
    li.forEach((x, i) => x.classList.toggle('roi', !i));
    hen.forEach(clearTimeout); $('tien-ve').disabled = false; $('chay').disabled = true; $('chay').textContent = 'Chờ thanh toán'; $('bao').textContent = '';
    moBuoc('buoc-xong');
  };
  $('tien-ve').onclick = e => {
    e.target.disabled = true; $('chay').disabled = false; $('chay').textContent = 'Chạy in';
    $('tt').children[1].classList.add('roi');
    $('bao').textContent = 'Đã nhận tiền. Bấm Chạy in để đưa tài liệu lên máy.';
  };
  $('chay').onclick = async e => {
    if (API_PHOTO) {
      e.target.disabled = true;
      try { hienThat((await donThat.chay($('q-ma').textContent)).trangThai); } catch (x) { $('bao').textContent = 'Chưa đưa lên máy được: ' + x.message + '. Bấm lại giúp.'; e.target.disabled = false; }
      return;
    }
    const li = $('tt').children;
    e.target.disabled = true; e.target.textContent = 'Đã gửi lên máy';
    li[2].classList.add('roi'); $('bao').textContent = 'Đơn hàng đã lên máy, đang in.';
    hen = [setTimeout(() => { li[3].classList.add('roi'); $('bao').textContent = 'In xong, mời anh/chị tới lấy.'; }, 4000)];
  };
  $('moi').onclick = () => { choWord = []; veCho(); hen.forEach(clearTimeout); ds.forEach(d => d.pdf?.destroy()); ds = []; Object.assign(chung, GOC); veChung(); veDs(); $('ghi-chu').value = ''; moBuoc('buoc-dat'); };

  veChung();

  /* Giữ chữ đã gõ khi trang tự tải bản mới */
  const O = ['ho-ten', 'sdt', 'ghi-chu'], hot = window.claude?.hot;
  hot?.snapshot?.(() => ({ ...Object.fromEntries(O.map(i => [i, $(i).value])), kieu: kieuChung() }));
  hot?.ready?.(d => { for (const i of O) if (d?.[i] && !$(i).value) $(i).value = d[i]; if (d?.kieu) { for (const k in GOC) if (typeof d.kieu[k] === typeof GOC[k]) chung[k] = d.kieu[k]; veChung(); theoChung(); } });
}
