// Gửi đơn thật về tiệm. API_PHOTO để trống thì trang chỉ chạy mô phỏng.
// Điền địa chỉ web app (…/exec) của dự án Apps Script "Photo online", KHÔNG phải của Ảnh thẻ.
const API_PHOTO = window.API_PHOTO_THU || 'https://script.google.com/macros/s/AKfycbxHkvUG2sIwj3ST-fqCDZmEdXOI5GcNfvnC1GtYgFSDopSQ67kAwNjQM5Fq1eK9dpnwhw/exec';
if (API_PHOTO) { // chạy thật: bỏ mọi thứ chỉ dành cho bản xem thử
  document.querySelectorAll('.chi-xem-thu').forEach(x => { x.hidden = true; });
  document.getElementById('bao-thu').innerHTML = '<b>App mới chạy.</b> Có gì chưa ổn, anh/chị gọi 0364 020 184.';
}
{
  const b64 = async bytes => { // đọc theo khối để file lớn không làm treo điện thoại
    let s = '';
    for (let i = 0; i < bytes.length; i += 32766) s += btoa(String.fromCharCode(...bytes.subarray(i, i + 32766)));
    return s;
  };
  // Ghép các hình thành một PDF: mỗi hình một trang A4 (A3 thì máy in phóng), ảnh JPEG chất lượng cao
  async function hinhThanhPdf(hinh, kinTrang) {
    const ma = new TextEncoder(), phan = [], viTri = []; let dai = 0;
    const them = x => { const u = typeof x === 'string' ? ma.encode(x) : x; phan.push(u); dai += u.length; };
    const vat = (so, dau, luong) => { viTri[so] = dai; them(`${so} 0 obj\n${dau}\n`); if (luong) { them('stream\n'); them(luong); them('\nendstream\n'); } them('endobj\n'); };
    them('%PDF-1.4\n');
    vat(1, '<</Type/Catalog/Pages 2 0 R>>');
    vat(2, `<</Type/Pages/Count ${hinh.length}/Kids[${hinh.map((_, i) => `${3 + i * 3} 0 R`).join(' ')}]>>`);
    for (let i = 0; i < hinh.length; i++) {
      const c = hinh[i], s = 3 + i * 3, ngang = c.width > c.height, W = ngang ? 841.89 : 595.28, H = ngang ? 595.28 : 841.89, le = kinTrang ? 0 : 14;
      const ti = Math.min((W - le * 2) / c.width, (H - le * 2) / c.height), w = c.width * ti, h = c.height * ti;
      const jpg = new Uint8Array(await (await new Promise(r => c.toBlob(r, 'image/jpeg', .9))).arrayBuffer());
      const ve = ma.encode(`q ${w.toFixed(2)} 0 0 ${h.toFixed(2)} ${((W - w) / 2).toFixed(2)} ${((H - h) / 2).toFixed(2)} cm /I Do Q`);
      vat(s, `<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${W} ${H}]/Resources<</XObject<</I ${s + 1} 0 R>>>>/Contents ${s + 2} 0 R>>`);
      vat(s + 1, `<</Type/XObject/Subtype/Image/Width ${c.width}/Height ${c.height}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${jpg.length}>>`, jpg);
      vat(s + 2, `<</Length ${ve.length}>>`, ve);
    }
    const xref = dai, n = 3 + hinh.length * 3;
    them(`xref\n0 ${n}\n0000000000 65535 f \n` + viTri.slice(1).map(v => String(v).padStart(10, '0') + ' 00000 n \n').join('') + `trailer\n<</Size ${n}/Root 1 0 R>>\nstartxref\n${xref}\n%%EOF`);
    const ra = new Uint8Array(dai); let o = 0;
    for (const u of phan) { ra.set(u, o); o += u.length; }
    return ra;
  }
  async function goi(hd, body) { // text/plain để trình duyệt không hỏi trước (Apps Script không trả lời OPTIONS)
    const r = await fetch(API_PHOTO + '?hd=' + hd, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) });
    const j = await r.json();
    if (j.loi) throw new Error(j.chu || 'Tiệm chưa nhận được đơn');
    return j;
  }
  window.donThat = {
    async gui(phieu, ds) {
      const tep = [], tl = [];
      for (const d of ds) {
        const bytes = d.pdf ? new Uint8Array(await d.pdf.getData()) : await hinhThanhPdf(d.hinhIn(), !!(d.ghep || d.nan));
        tep.push(await b64(bytes));
        tl.push({ ten: d.ten, n: d.n, chon: vietTrang(d.chon), kho: d.kho, mau: d.mau, mat: d.mat, dong: d.dong, kieng: d.kieng, ban: d.ban, ghep: !!d.ghep, nan: !!d.nan });
      }
      return goi('don', { phieu: { ...phieu, taiLieu: tl }, tep });
    },
    // Gửi file Word về tiệm, máy tiệm đổi sang PDF rồi trả lại. con(): khách còn chờ file này không.
    async doiWord(f, con, daGui) {
      const id = [...crypto.getRandomValues(new Uint8Array(16))].map(x => x.toString(16).padStart(2, '0')).join('');
      await goi('word', { id, duoi: /\.doc$/i.test(f.name) ? 'doc' : 'docx', tep: await b64(new Uint8Array(await f.arrayBuffer())) });
      daGui();
      const han = Date.now() + 18e4;
      while (con() && Date.now() < han) {
        await new Promise(r => setTimeout(r, 2500));
        let j; try { j = await (await fetch(API_PHOTO + '?hd=word&id=' + id)).json(); } catch { continue; } // mạng chập chờn thì hỏi lại
        if (j.tt === 'loi') throw Object.assign(new Error(j.loi), { word: j.loi });
        if (j.tt === 'xong') return Uint8Array.from(atob(j.pdf), c => c.charCodeAt(0));
      }
      throw Object.assign(new Error('lau'), { word: 'lau' });
    },
    chay: maDon => goi('chay', { maDon }),
    hoi: async ma => (await fetch(API_PHOTO + '?hd=trangThai&ma=' + ma)).json(),
    qr: (ma, soTien) => `https://qr.sepay.vn/img?acc=108886832915&bank=VietinBank&amount=${soTien}&des=${encodeURIComponent('SEVQR ' + ma)}`
  };
}
