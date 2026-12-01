// Boş kurulumda, çıktı klasöründeki en son yedeği geri yükler (sayfa yenilenir; sonuç --koru ile ayrıca denetlenir).
module.exports = [
  { ad: 'boş kurulum', js: `return { panolar: (await window.atolye.veriOku('panolar'))?.length ?? 0 };` },
  { ad: 'yedekten geri yükle', js: `$t.tikla('#geri-yukle'); await $t.bekle(800); const soru = $t.metin('.pencere-govde'); $t.tikla('.pencere-alt .birincil'); return soru;` },
  // Yazma ve sayfa yenilemesi bitsin diye yalnızca bekleyip ekran görüntüsü alınır (JS çalıştırılmaz).
  { cek: 'geri-yukle-yenilendi', bekle: 3500 },
];
