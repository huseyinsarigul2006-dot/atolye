// Önceki sürümün plan biçimi (x/y/en/boy mobilya, adlı duvarlar) yeni sürümde doğru açılıyor mu?
const K = 'section[data-arac="planlayici"]';
const ESKI = {
  id: null, ad: 'Eski plan',
  oda: { en: 400, boy: 350 },
  acikliklar: [
    { id: 'k1', tur: 'kapi', duvar: 'alt', konum: 30, genislik: 90, ters: false },
    { id: 'p1', tur: 'pencere', duvar: 'ust', konum: 140, genislik: 120 },
    { id: 'p2', tur: 'pencere', duvar: 'sol', konum: 100, genislik: 100 },
  ],
  mobilyalar: [
    { id: 'm1', tur: 'yatak-cift', ad: 'Çift kişilik yatak', en: 160, boy: 200, aci: 0, x: 0, y: 0 },
    { id: 'm2', tur: 'gardirop-3', ad: 'Gardırop (3 kapaklı)', en: 60, boy: 150, aci: 90, x: 340, y: 0 },
  ],
};

module.exports = [
  { ad: 'eski taslağı aç', js: `
      await window.atolye.veriYaz('plan-taslak', ${JSON.stringify(ESKI)});
      $t.tikla('.sekme[data-arac="planlayici"]'); await $t.bekle(500);
      const sonuc = {};
      for (const id of ['m1', 'm2']) {
        const e = $t.q('${K} .plan-sahne svg [data-id="' + id + '"] rect[fill="transparent"]'); const b = e.getBoundingClientRect();
        $t.fare(e, 'pointerdown', b.left + b.width / 2, b.top + b.height / 2); $t.fare($t.q('${K} .plan-sahne svg'), 'pointerup', b.left + b.width / 2, b.top + b.height / 2); await $t.bekle(30);
        sonuc[id] = [...$t.qa('${K} [data-alan]')].map(i => i.dataset.alan + '=' + i.value).join(' ');
      }
      for (const id of ['k1', 'p2']) {
        const e = $t.q('${K} .plan-sahne svg [data-acik="' + id + '"] polygon[fill="transparent"]'); const b = e.getBoundingClientRect();
        $t.fare(e, 'pointerdown', b.left + b.width / 2, b.top + b.height / 2); $t.fare($t.q('${K} .plan-sahne svg'), 'pointerup', b.left + b.width / 2, b.top + b.height / 2); await $t.bekle(30);
        sonuc[id] = [...$t.qa('${K} [data-alan]')].map(i => i.dataset.alan + '=' + (i.selectedOptions?.[0]?.text ?? i.value)).join(' ');
      }
      sonuc.uyarilar = $t.qa('${K} .uyari').map(u => u.textContent.trim());
      return sonuc;`, cek: 'eski-plan' },
];
