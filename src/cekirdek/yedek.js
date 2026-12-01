// Tüm verileri (planlar, paletler, malzemeler, panolar, ayarlar ve görseller) tek dosyaya yedekleme
// ve bu dosyadan geri yükleme. Yedek, Windows ve iPad sürümleri arasında da taşınabilir.
import { bildir, onayla, bekleyenleriCalistir } from './arayuz.js';
import { dosyayaKaydet } from './dosya.js';

const kopru = window.atolye;

function taban64Coz(metin) {
  const ikili = atob(metin);
  const baytlar = new Uint8Array(ikili.length);
  for (let i = 0; i < ikili.length; i++) baytlar[i] = ikili.charCodeAt(i);
  return baytlar;
}

export async function yedekle() {
  bekleyenleriCalistir();
  await new Promise((r) => setTimeout(r, 150)); // bekleyen taslak yazımları bitsin
  const veri = {};
  for (const ad of await kopru.veriListe()) veri[ad] = await kopru.veriOku(ad);
  const gorseller = await kopru.gorselListe();
  const tarih = new Date().toLocaleDateString('sv-SE'); // yerel saatle YYYY-AA-GG
  return dosyayaKaydet('yedek', `Atölye yedeği ${tarih}`, veri, gorseller);
}

export async function geriYukle() {
  const dosya = await kopru.dosyaAc();
  if (!dosya) return;
  let icerik;
  try {
    icerik = JSON.parse(dosya.metin);
  } catch {
    bildir('Bu dosya okunamadı; geçerli bir Atölye yedeği değil.', 'hata');
    return;
  }
  if (icerik?.uygulama !== 'Atölye' || icerik.tur !== 'yedek' || !icerik.veri) {
    bildir('Bu dosya bir Atölye yedeği değil. Tek bir plan veya pano dosyasını ilgili araçtaki “Dosya aç…” ile açın.', 'hata');
    return;
  }
  const adet = Object.keys(icerik.veri).length;
  const gorselAdet = Object.keys(icerik.gorseller || {}).length;
  const tamam = await onayla(
    `Yedekteki ${adet} kayıt ve ${gorselAdet} görsel geri yüklenecek. Uygulamadaki aynı türden kayıtların (planlar, paletler, panolar, malzemeler, ayarlar) yerine yedektekiler geçer; bu işlem geri alınamaz.`,
    'Geri yükle',
    'Yedekten geri yükle',
  );
  if (!tamam) return;

  // Açık araçların bekleyen taslakları geri yüklenen verinin üzerine yazmasın.
  bekleyenleriCalistir();
  await new Promise((r) => setTimeout(r, 300));
  window.__atolyeYukleniyor = true;
  try {
    for (const [kimlik, taban64] of Object.entries(icerik.gorseller || {})) {
      await kopru.gorselYaz(kimlik, taban64Coz(taban64));
    }
    for (const [ad, deger] of Object.entries(icerik.veri)) await kopru.veriYaz(ad, deger);
  } catch (hata) {
    console.error(hata);
    window.__atolyeYukleniyor = false;
    bildir('Yedek geri yüklenirken bir sorun oluştu.', 'hata');
    return;
  }
  location.reload();
}
