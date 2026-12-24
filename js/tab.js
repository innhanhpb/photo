// Chuyển tab. Thêm dịch vụ mới: thêm một nút data-tab và một khối cùng id.
{
  const nut = [...document.querySelectorAll('[data-tab]')];
  const mo = ten => {
    if (!nut.some(b => b.dataset.tab === ten)) ten = 'photo';
    for (const b of nut) {
      const dung = b.dataset.tab === ten;
      b.setAttribute('aria-selected', dung);
      b.tabIndex = dung ? 0 : -1;
      document.getElementById(b.dataset.tab).hidden = !dung;
    }
  };
  const theoLink = () => mo(location.hash.slice(1));
  nut.forEach((b, i) => {
    b.onclick = () => { mo(b.dataset.tab); history.replaceState(null, '', '#' + b.dataset.tab); scrollTo(0, 0); };
    b.onkeydown = e => {
      const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (d) { const n = nut[(i + d + nut.length) % nut.length]; n.focus(); n.click(); }
    };
  });
  addEventListener('hashchange', theoLink);
  theoLink();
}
