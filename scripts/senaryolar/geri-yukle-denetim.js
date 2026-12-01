// Geri yüklemeden sonra (--koru) verilerin ve görsellerin yerinde olduğunu denetler.
const M = 'section[data-arac="moodboard"]';
module.exports = [
  { ad: 'geri yüklenen veriler', js: `
      const panolar = await window.atolye.veriOku('panolar');
      const gorseller = await window.atolye.gorselListe();
      $t.tikla('.sekme[data-arac="moodboard"]'); await $t.bekle(900);
      return { panolar: panolar?.map(p => p.ad), gorsel: gorseller.length, taslak: $t.metin('${M} [data-p="durum"]'), yuklu: $t.qa('${M} .pano-oge img').filter(i => i.naturalWidth > 0).length };`, cek: 'geri-yuklendi' },
];
