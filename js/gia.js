// Bảng giá Photo và cách tính tiền. Đổi giá chỉ cần sửa trong BANG_GIA.
const BANG_GIA = {
  toiThieu: 10000,
  // [từ số tờ, giá mỗi tờ]
  den: [[1, 500], [501, 480], [1001, 460], [1501, 440], [2001, 420], [2501, 400]],
  mau: [[1, 1000], [101, 900], [201, 800]],
  dongQuyen: 10000, // mỗi quyển, đã gồm bìa in và bìa lót sau
  biaKieng: 5000,
  nanGiayTo: 5000 // tiền thiết kế: ghép, nắn bao nhiêu trang cũng tính một lần cho cả đơn
};
// A3 gấp 2,5 lần A4: anh chốt 23/12/2026. haiMat và layGiaReHon còn chờ chốt
const CACH_TINH = { haiMat: 'mat', heSoA3: 2.5, layGiaReHon: true };

function tienTheoBac(n, bac, reHon) {
  if (!n) return 0;
  let i = bac.length - 1;
  while (bac[i][0] > n) i--;
  let tien = n * bac[i][1];
  if (reHon) for (const [tu, gia] of bac.slice(i + 1)) tien = Math.min(tien, tu * gia);
  return tien;
}

// Một tài liệu thành các lệnh in: phần bìa và phần ruột
function lenhIn(d) {
  const t = [...d.chon].sort((a, b) => a - b), ra = [];
  if (!t.length) return ra;
  const them = (trang, giay, mau, mat) => trang.length && ra.push({
    trang, giay, mau, mat, kho: d.kho, ban: d.ban,
    to: Math.ceil(trang.length / mat) * d.ban, soMat: trang.length * d.ban
  });
  // Luôn giấy thường. Có đóng quyển thì trang đầu thành bìa dày, in màu
  const bia = d.dong === 'co' ? [t[0]] : [];
  for (const b of bia) them([b], 'bia', 'mau', 1);
  them(t.filter(x => !bia.includes(x)), 'thuong', d.mau, d.mat);
  return ra;
}

function tinhTien(ds, c = CACH_TINH, g = BANG_GIA) {
  const nhom = {};
  let quyen = 0, kieng = 0, ghep = 0, to = 0;
  for (const d of ds) {
    const l = lenhIn(d);
    to += l.reduce((s, x) => s + x.to, 0);
    for (const x of l) {
      if (x.giay === 'bia') continue; // tiền bìa đã nằm trong tiền đóng quyển
      const loai = x.mau, k = loai + x.kho;
      const o = nhom[k] = nhom[k] || { loai, kho: x.kho, to: 0, dem: 0 };
      o.to += x.to;
      o.dem += c.haiMat === 'mat' ? x.soMat : x.to;
    }
    if (l.length && d.dong !== 'khong') { quyen += d.ban; if (d.kieng === 'co') kieng += d.ban; }
    if (l.length && (d.ghep || d.nan)) ghep++;
  }
  const dong = Object.values(nhom).map(o => ({ ...o, tien: tienTheoBac(o.dem, g[o.loai], c.layGiaReHon) * (o.kho === 'A3' ? c.heSoA3 : 1) }));
  const tienIn = dong.reduce((s, o) => s + o.tien, 0);
  const bu = tienIn ? Math.max(0, g.toiThieu - tienIn) : 0;
  const tienDong = quyen * g.dongQuyen + kieng * g.biaKieng, tienGhep = (ghep ? 1 : 0) * g.nanGiayTo;
  return { dong, bu, quyen, kieng, tienDong, ghep, tienGhep, tong: tienIn + bu + tienDong + tienGhep, to: to + quyen };
}

// "1-5, 8" thành tập trang; trả null nếu gõ sai
function docTrang(chu, n) {
  const s = new Set();
  for (const p of chu.split(/[,;\s]+/).filter(Boolean)) {
    const m = p.match(/^(\d+)(?:-(\d+))?$/);
    if (!m) return null;
    const a = +m[1], b = +(m[2] ?? m[1]);
    if (a < 1 || b > n || a > b) return null;
    for (let i = a; i <= b; i++) s.add(i);
  }
  return s;
}
function vietTrang(s) {
  const t = [...s].sort((a, b) => a - b), ra = [];
  for (let i = 0; i < t.length; i++) {
    let j = i;
    while (t[j + 1] === t[j] + 1) j++;
    ra.push(j > i ? t[i] + '-' + t[j] : '' + t[i]);
    i = j;
  }
  return ra.join(', ');
}
if (typeof module !== 'undefined') module.exports = { tinhTien, lenhIn, docTrang, vietTrang, tienTheoBac, BANG_GIA };
