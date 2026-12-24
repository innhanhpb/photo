// Hướng dẫn lấy file từ Zalo, Facebook về máy, riêng cho iPhone và Android.
{
  const DAM = '#0a1a5c', CAM = '#f26200', NHAT = '#dfe3ee';
  const chu = (x, y, t, m = DAM, co = 11, neo = 'start') => `<text x="${x}" y="${y}" fill="${m}" font-size="${co}" font-weight="600" text-anchor="${neo}">${t}</text>`;
  const may = trong => `<svg viewBox="0 0 150 170" aria-hidden="true"><rect x="3" y="3" width="144" height="190" rx="18" fill="#fff" stroke="${DAM}" stroke-width="4"/>${trong}</svg>`;
  const vong = (x, y, r = 17) => `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${CAM}" stroke-width="4"/>`;
  const trangGiay = `<rect x="35" y="46" width="80" height="112" rx="3" fill="#f3f5fb" stroke="${NHAT}" stroke-width="2"/><path d="M46 64h42M46 78h58M46 92h58M46 106h50M46 120h58" stroke="#9aa3bb" stroke-width="4" stroke-linecap="round"/>`;
  const chiaSe = `<path d="M-5-2h-3v10H8V-2H5M0 4V-9M-4-5l4-4 4 4" fill="none" stroke="${DAM}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`;
  const taiVe = `<path d="M0-9V4M-5-1l5 5 5-5M-8 9H8" fill="none" stroke="${DAM}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`;
  const dong = (y, t, sang) => `<rect x="14" y="${y}" width="122" height="28" rx="7" fill="${sang ? '#fff5ed' : '#f3f5fb'}" stroke="${sang ? CAM : 'none'}" stroke-width="3"/>${chu(23, y + 18, t, sang ? DAM : '#5b6279')}`;
  const file = (x, y, sang) => `<rect x="${x}" y="${y}" width="42" height="52" rx="4" fill="#fff" stroke="${sang ? CAM : NHAT}" stroke-width="${sang ? 4 : 2}"/>${chu(x + 21, y + 31, 'PDF', sang ? '#c00' : '#9aa3bb', 12, 'middle')}`;

  const BUOC = {
    iphone: [
      ['Mở file, bấm nút Chia sẻ<i class="en" lang="en"> Open the file, tap Share</i>', 'Trong Zalo hoặc Messenger, bấm vào file cho mở ra. Tìm hình ô vuông có mũi tên chỉ lên. Không thấy thì bấm dấu ba chấm hoặc Xem thêm.',
        trangGiay + `<g transform="translate(122 27)">${chiaSe}</g>` + vong(122, 27)],
      ['Chọn "Lưu vào Tệp"<i class="en" lang="en"> Choose Save to Files</i>', 'Kéo danh sách lên nếu chưa thấy. Máy để tiếng Anh thì chọn Save to Files.',
        dong(34, 'Sao chép') + dong(70, 'Lưu vào Tệp', true) + dong(106, 'In')],
      ['Bấm "Lưu"<i class="en" lang="en"> Tap Save</i>', 'Nút Lưu nằm ở góc trên, bên phải. Không cần đổi thư mục.',
        chu(16, 32, 'Hủy', '#5b6279') + chu(121, 32, 'Lưu', '#1d4ed8', 13, 'middle') + vong(121, 28, 19) + dong(58, 'iCloud Drive') + dong(94, 'Trên iPhone')],
      ['Quay lại trang này, chọn file<i class="en" lang="en"> Come back here and choose the file</i>', 'Bấm nút cam ở dưới, vào mục Gần đây rồi bấm file vừa lưu. Máy có hỏi thì bấm Chọn tệp.',
        chu(16, 34, 'Gần đây', DAM, 14) + file(20, 50, true) + file(86, 50) + `<path d="M4 126h142" stroke="${NHAT}" stroke-width="2"/>` + chu(42, 149, 'Gần đây', '#1d4ed8', 11, 'middle') + chu(108, 149, 'Duyệt', '#5b6279', 11, 'middle')]
    ],
    android: [
      ['Mở file, bấm nút Tải về<i class="en" lang="en"> Open the file, tap Download</i>', 'Trong Zalo hoặc Messenger, bấm vào file cho mở ra. Tìm hình mũi tên chỉ xuống. Không thấy thì bấm dấu ba chấm, chọn Tải về hoặc Lưu về máy.',
        trangGiay + `<g transform="translate(122 27)">${taiVe}</g>` + vong(122, 27)],
      ['Chờ máy báo đã tải xong<i class="en" lang="en"> Wait until it is downloaded</i>', 'File thường nằm trong thư mục Tải về, có máy ghi là Download.',
        trangGiay + `<rect x="14" y="98" width="122" height="34" rx="9" fill="${DAM}"/>` + chu(75, 119, 'Đã tải xong', '#fff', 12, 'middle')],
      ['Quay lại trang này, chọn file<i class="en" lang="en"> Come back here and choose the file</i>', 'Bấm nút cam ở dưới, vào mục Gần đây hoặc Tải về rồi bấm file vừa tải.',
        chu(16, 34, 'Gần đây', DAM, 14) + file(20, 50, true) + file(86, 50) + dong(118, 'Tải về')]
    ]
  };

  const ve = m => {
    document.getElementById('cac-buoc-luu').innerHTML = BUOC[m].map(([ten, ta, hinh], i) => `<li>${may(hinh)}<div><b>${i + 1}. ${ten}</b><p>${ta}</p></div></li>`).join('');
  };
  const u = navigator.userAgent, android = /Android/i.test(u);
  if (android) document.getElementById('may-android').checked = true;
  ve(android ? 'android' : 'iphone');
  document.querySelectorAll('[name=may]').forEach(i => i.addEventListener('input', () => ve(i.value)));
}
