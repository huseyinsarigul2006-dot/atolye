// Moodboard kırpma / geri al / PDF, malzemeden moodboard'a ekleme ve tüm verileri yedekleme.
const M = 'section[data-arac="moodboard"]';
const L = 'section[data-arac="malzeme"]';
const durum = `$t.metin('${M} [data-p="durum"]')`;
const belgeTusu = (tus, ek = '') => `document.body.dispatchEvent(new KeyboardEvent('keydown', { key: '${tus}', bubbles: true ${ek} }));`;

module.exports = [
  { ad: 'moodboard: görsel ekle', js: `$t.tikla('.sekme[data-arac="moodboard"]'); await $t.bekle(300);
      const t = document.createElement('canvas'); t.width = 600; t.height = 400; const c = t.getContext('2d');
      c.fillStyle = '#7A8B5C'; c.fillRect(0, 0, 600, 400); c.fillStyle = '#B5532F'; c.fillRect(0, 0, 150, 400); c.fillStyle = '#1F4E79'; c.fillRect(450, 0, 150, 400);
      const dt = new DataTransfer(); dt.items.add(new File([await new Promise(r => t.toBlob(r, 'image/png'))], 'kirp.png', { type: 'image/png' }));
      const b = $t.q('${M} [data-p="sayfa"]').getBoundingClientRect();
      $t.q('${M} [data-p="alan"]').dispatchEvent(new DragEvent('drop', { dataTransfer: dt, bubbles: true, cancelable: true, clientX: b.left + b.width / 2, clientY: b.top + b.height / 2 }));
      await $t.bekle(700); return ${durum};` },
  { ad: 'kırp: sol ve sağ kenarı içeri al', js: `
      $t.tikla('${M} [data-is="kirp"]'); await $t.bekle(100);
      const sayfa = $t.q('${M} [data-p="sayfa"]');
      for (const [tut, dx] of [['kirp-sol', 30], ['kirp-sag', -30]]) {
        const e = $t.q('${M} [data-tut="' + tut + '"]'); const r = e.getBoundingClientRect(); const x = r.left + r.width / 2, y = r.top + r.height / 2;
        $t.fare(e, 'pointerdown', x, y); for (let i = 1; i <= 4; i++) $t.fare(sayfa, 'pointermove', x + dx * i / 4, y); $t.fare(sayfa, 'pointerup', x + dx, y); await $t.bekle(50);
      }
      const img = $t.q('${M} .pano-oge img');
      return { durum: ${durum}, imgSol: img.style.left, imgGenislik: img.style.width, hayalet: !$t.q('${M} [data-p="hayalet"]').hidden, kaldirAcik: !$t.q('${M} [data-is="kirp-sifirla"]').disabled };`, cek: 'yeni-1-kirp' },
  { ad: 'kırpmayı bitir (Esc), geri al, yinele', js: `
      $t.q('${M} [data-p="alan"]').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      const once = ${durum};
      ${belgeTusu('z', ', ctrlKey: true')} await $t.bekle(60); const g1 = ${durum};
      ${belgeTusu('z', ', ctrlKey: true')} await $t.bekle(60); const g2 = ${durum};
      ${belgeTusu('y', ', ctrlKey: true')} await $t.bekle(60); ${belgeTusu('y', ', ctrlKey: true')} await $t.bekle(60);
      return { once, g1, g2, yinele: ${durum} };`, cek: 'yeni-2-kirpik' },
  { ad: 'moodboard PDF (A3 yatay)', js: `$t.menu('${M}', 'disa'); await $t.bekle(300); const bilgi = $t.metin('.pencere .sonuc'); $t.tikla('.pencere-alt .birincil'); await $t.bekle(5000);
      return { bilgi, bildirim: $t.qa('.bildirim').map(b => b.textContent.slice(0, 60)) };` },
  { ad: 'malzeme → moodboard (mermer örneği)', js: `$t.tikla('.sekme[data-arac="malzeme"]'); await $t.bekle(300);
      $t.tikla('${L} [data-id="mermer"] h3'); await $t.bekle(200);
      const dugmeler = $t.qa('.pencere-alt button').map(b => b.textContent);
      $t.qa('.pencere-alt button').find(b => b.textContent.startsWith('Moodboard'))?.click(); await $t.bekle(300);
      $t.tikla('.pencere-kapat');
      $t.tikla('.sekme[data-arac="moodboard"]'); await $t.bekle(900);
      return { dugmeler, durum: ${durum}, yuklu: $t.qa('${M} .pano-oge img').filter(i => i.naturalWidth > 0).length };`, cek: 'yeni-3-mermer' },
  { ad: 'tüm verileri yedekle', js: `$t.yaz('${M} [data-p="ad"]', 'Yedek panosu'); $t.tikla('${M} [data-is="kaydet"]'); await $t.bekle(400);
      $t.tikla('#yedekle'); await $t.bekle(1200); return $t.qa('.bildirim').map(b => b.textContent.slice(0, 80)).pop();` },
];
