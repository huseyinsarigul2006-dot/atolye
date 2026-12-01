const K = 'section[data-arac="planlayici"]';
const durum = `({ mobilya: $t.qa('${K} .plan-sahne svg [data-id]').length, uyarilar: $t.qa('${K} .uyari').map(u => u.textContent.trim()) })`;
const alanlar = `[...$t.qa('${K} [data-alan]')].map(i => i.dataset.alan + '=' + i.value).join(' ')`;
const tuvalTusu = (tus, ek = '') => `$t.q('${K} [data-p="tuval"]').dispatchEvent(new KeyboardEvent('keydown', { key: '${tus}', bubbles: true ${ek} }));`;
const belgeTusu = (tus, ek = '') => `document.body.dispatchEvent(new KeyboardEvent('keydown', { key: '${tus}', bubbles: true ${ek} }));`;
// Bir mobilyayı (sıra numarasıyla) ekrandaki dx,dy piksel kadar sürükler.
const surukle = (sira, dx, dy) => `
  { const svg = $t.q('${K} .plan-sahne svg'); const g = $t.qa('${K} .plan-sahne svg [data-id]')[${sira}]; const r = g.querySelector('rect[fill="transparent"]');
    const b = r.getBoundingClientRect(); const x = b.left + b.width / 2, y = b.top + b.height / 2;
    $t.fare(r, 'pointerdown', x, y);
    for (let i = 1; i <= 5; i++) $t.fare(svg, 'pointermove', x + ${dx} * i / 5, y + ${dy} * i / 5);
    $t.fare(svg, 'pointerup', x + ${dx}, y + ${dy}); await $t.bekle(50); }`;
// Bir öğeye (seçici) tıklar.
const tikla = (secici) => `{ const e = ${secici}; const b = e.getBoundingClientRect(); $t.fare(e, 'pointerdown', b.left + b.width / 2, b.top + b.height / 2); $t.fare($t.q('${K} .plan-sahne svg'), 'pointerup', b.left + b.width / 2, b.top + b.height / 2); await $t.bekle(50); }`;

module.exports = [
  { js: `$t.tikla('.sekme[data-arac="planlayici"]'); await $t.bekle(300);`, cek: 'plan-1-bos' },
  { ad: 'oda 450×380', js: `$t.yaz('${K} [data-p="en"]', '450'); $t.yaz('${K} [data-p="boy"]', '380'); return $t.q('${K} .plan-sahne svg').getAttribute('width');` },
  { ad: 'yatak + gardırop + komodin ekle', js: `$t.tikla('[data-ekle="yatak-cift"]'); $t.tikla('[data-ekle="gardirop-3"]'); $t.tikla('[data-ekle="komodin"]'); return ${durum};` },
  { ad: 'yatağı sol üste sürükle', js: `${surukle(0, -400, -400)} return ${durum};` },
  { ad: 'gardırobu sağ alta sürükle', js: `${surukle(1, 400, 400)} return ${durum};`, cek: 'plan-2-uyari' },
  { ad: 'komodini döndür (R) ve yatağın yanına al', js: `
      ${tuvalTusu('r')}
      const once = ${alanlar};
      $t.yaz('${K} [data-alan="x"]', '160'); $t.yaz('${K} [data-alan="y"]', '0');
      return { once, sonra: ${durum} };` },
  { ad: 'bırakarak kanepe ekle', js: `
      const tuval = $t.q('${K} [data-p="tuval"]'); const b = $t.q('${K} .plan-sahne svg').getBoundingClientRect();
      const dt = new DataTransfer(); dt.setData('application/x-atolye-mobilya', 'kanepe-2');
      tuval.dispatchEvent(new DragEvent('drop', { dataTransfer: dt, clientX: b.left + b.width * 0.72, clientY: b.top + b.height * 0.3, bubbles: true, cancelable: true }));
      return ${durum};` },
  { ad: 'serbest açı 30° ve döndürme tutamağı', js: `
      $t.yaz('${K} [data-alan="aci"]', '30'); await $t.bekle(50);
      const a1 = $t.q('${K} [data-alan="aci"]')?.value ?? ${alanlar};
      const tut = $t.q('${K} [data-tut="don"]'); const b = tut.getBoundingClientRect(); const x = b.left + b.width / 2, y = b.top + b.height / 2;
      $t.fare(tut, 'pointerdown', x, y); $t.fare($t.q('${K} .plan-sahne svg'), 'pointermove', x + 120, y + 60); $t.fare($t.q('${K} .plan-sahne svg'), 'pointerup', x + 120, y + 60); await $t.bekle(50);
      return { a1, tutamakSonrasi: ${alanlar}, ...${durum} };`, cek: 'plan-3-donuk' },
  { ad: 'geri al (Ctrl+Z) ×2, yinele (Ctrl+Y)', js: `
      const aci = () => $t.q('${K} [data-alan="aci"]')?.value;
      const once = aci(); ${belgeTusu('z', ', ctrlKey: true')} await $t.bekle(80); const g1 = aci(); ${belgeTusu('z', ', ctrlKey: true')} await $t.bekle(80); const g2 = aci();
      ${belgeTusu('y', ', ctrlKey: true')} await $t.bekle(80);
      return { once, g1, g2, yinele: aci(), geriDugmesiAcik: !$t.q('${K} [data-is="geri-al"]').disabled };` },
  { ad: 'pencere ekle, sağ duvara al', js: `
      $t.tikla('${K} [data-is="pencere"]'); $t.yaz('${K} [data-alan="duvar"]', '1'); $t.yaz('${K} [data-alan="konum"]', '60');
      return [$t.qa('${K} .plan-sahne svg [data-acik]').length, ${alanlar}];` },
  { ad: 'boyut değiştir (kanepe 200×95)', js: `
      ${tikla(`$t.qa('${K} .plan-sahne svg [data-id]')[3].querySelector('rect[fill="transparent"]')`)}
      $t.yaz('${K} [data-alan="w"]', '200'); $t.yaz('${K} [data-alan="d"]', '95');
      return ${alanlar};` },
  { ad: 'L biçimli oda (sağ üst kesik 180×150)', js: `
      $t.tikla('${K} [data-bicim="l"]'); await $t.bekle(50);
      $t.yaz('${K} [data-l="a"]', '180'); $t.yaz('${K} [data-l="b"]', '150'); await $t.bekle(50);
      return { girdiler: $t.qa('${K} [data-l]').map(i => i.dataset.l + '=' + i.value).join(' '), kapilar: $t.qa('${K} .plan-sahne svg [data-acik]').length, uyarilar: ${durum}.uyarilar };`, cek: 'plan-4-L' },
  { ad: 'ölçü çiz (yatay, 200 cm civarı)', js: `
      $t.tikla('${K} [data-is="olcu"]'); await $t.bekle(50);
      const svg = $t.q('${K} .plan-sahne svg'); const r = svg.getBoundingClientRect();
      const s = (parseFloat(svg.getAttribute('width')) - 0) ;
      const x0 = r.left + r.width * 0.25, y0 = r.top + r.height * 0.75;
      $t.fare(svg, 'pointerdown', x0, y0); $t.fare(svg, 'pointermove', x0 + 150, y0 + 3); $t.fare(svg, 'pointerup', x0 + 150, y0 + 3); await $t.bekle(50);
      ${tuvalTusu('Escape')}
      return { olcu: $t.qa('${K} .plan-sahne svg [data-olcu]').length, panel: $t.metin('${K} [data-p="ozellik"]') };`, cek: 'plan-5-olcu' },
  { ad: 'yakınlaştır ×2 ve sığdır', js: `
      const g0 = $t.q('${K} .plan-sahne svg').getAttribute('width');
      $t.tikla('${K} [data-z="+"]'); $t.tikla('${K} [data-z="+"]'); await $t.bekle(50);
      const g1 = $t.q('${K} .plan-sahne svg').getAttribute('width'), yazi = $t.metin('${K} [data-p="yakinlik"]'), kaydirilabilir = $t.q('${K} [data-p="tuval"]').scrollWidth > $t.q('${K} [data-p="tuval"]').clientWidth;
      $t.tikla('${K} [data-z="0"]'); await $t.bekle(50);
      return { g0, g1, yazi, kaydirilabilir, sonra: $t.q('${K} .plan-sahne svg').getAttribute('width') };`, cek: 'plan-6-yakin' },
  { ad: 'kütüphaneme ekle', js: `
      ${tikla(`$t.qa('${K} .plan-sahne svg [data-id]')[3].querySelector('rect[fill="transparent"]')`)}
      $t.tikla('${K} [data-is="kutuphane"]'); await $t.bekle(200); $t.yaz('.pencere input', 'Benim kanepem'); $t.tikla('.pencere-alt .birincil'); await $t.bekle(400);
      return { grup: $t.metin('${K} .mobilya-grup'), ilk: $t.metin('${K} .mobilya-oge') };` },
  { ad: 'ölçekli PDF (1:50, otomatik kâğıt)', js: `
      $t.menu('${K}', 'disa'); await $t.bekle(300);
      const bilgi = $t.metin('.pencere [data-d="bilgi"]');
      $t.yaz('.pencere [data-d="olcek"]', '20'); const bilgi20 = $t.metin('.pencere [data-d="bilgi"]'); const kapali20 = $t.q('.pencere-alt .birincil').disabled;
      $t.yaz('.pencere [data-d="kagit"]', 'A4'); const a4 = $t.metin('.pencere [data-d="bilgi"]'); const kapaliA4 = $t.q('.pencere-alt .birincil').disabled;
      $t.yaz('.pencere [data-d="kagit"]', 'oto'); $t.yaz('.pencere [data-d="olcek"]', '50');
      $t.tikla('.pencere-alt .birincil'); await $t.bekle(4000);
      return { bilgi, bilgi20, kapali20, a4, kapaliA4, bildirim: $t.qa('.bildirim').map(b => b.textContent).pop() };` },
  { ad: 'kaydet', js: `$t.yaz('${K} [data-p="ad"]', 'Yatak odası denemesi'); $t.tikla('${K} [data-is="kaydet"]'); await $t.bekle(400); return $t.metin('.bildirim');` },
  { ad: 'PNG dışa aktar', js: `$t.menu('${K}', 'disa'); await $t.bekle(300); $t.tikla('.pencere [data-v="png"]'); $t.tikla('.pencere-alt .birincil'); await $t.bekle(1500); return $t.qa('.bildirim').map(b => b.textContent).pop();` },
  { ad: 'metraja aktar', js: `$t.tikla('${K} [data-is="metraj"]'); await $t.bekle(500);
      return { etkin: $t.q('.arac.etkin').dataset.arac, alan: $t.metin('[data-c="alan"]'), cevre: $t.metin('[data-c="cevre"]') };`, cek: 'plan-7-metraj' },
  { ad: 'yeni plan', js: `$t.tikla('.sekme[data-arac="planlayici"]'); await $t.bekle(200); $t.tikla('${K} [data-is="yeni"]'); await $t.bekle(200); $t.tikla('.pencere-alt .birincil'); await $t.bekle(200); return ${durum};` },
  { ad: 'kayıtlı planı aç', js: `$t.tikla('${K} [data-is="ac"]'); await $t.bekle(300); const ayr = $t.metin('.kayit-ayrinti'); $t.tikla('.kayit [data-is="ac"]'); await $t.bekle(300); return { ayr, ad: $t.q('${K} [data-p="ad"]').value, bicim: $t.metin('${K} [data-bicim].etkin'), olcu: $t.qa('${K} .plan-sahne svg [data-olcu]').length, ...${durum} };` },
  { ad: 'sil (Delete)', js: `
      ${tikla(`$t.qa('${K} .plan-sahne svg [data-id]')[0].querySelector('rect[fill="transparent"]')`)}
      ${tuvalTusu('Delete')}
      return ${durum}.mobilya;` },
  { js: `$t.tikla('[data-tema="koyu"]');`, cek: 'plan-8-koyu' },
];
