// Araç 2 — Oda yerleşim planlayıcı: ölçekli 2B plan; dikdörtgen, L veya çok köşeli oda; kapı/pencere;
// sürükle-bırak mobilya (serbest döndürme); ölçü çizgileri; yakınlaştırma; geri al; ölçekli PDF.
import { depo, gorselYukle } from '../cekirdek/depo.js';
import {
  kacis, sayiYaz, sayiOku, sinirla, yeniKimlik, gecikmeli, bildir, isimSor, onayla, kayitSec, tarihYaz,
  pencereAc, ogeOlustur, menuBagla,
} from '../cekirdek/arayuz.js';
import { MOBILYA_GRUPLARI, tanimBul, ozelMobilyalariAyarla } from '../veri/mobilyalar.js';
import { denetle } from './plan/denetim.js';
import { planSvg, olcekHesapla } from './plan/cizim.js';
import {
  odaNoktalari, odayiDuzenle, kenarlar, duvarGeometrisi, duvarEtiketi, mobilyaKoseleri, mobilyaKutusu,
  eksenli, aciyiDuzelt, planiNormallestir, cokgenAlani, noktaParcaMesafe, L_KOSELERI,
} from './plan/model.js';
import { cadIceAktar } from '../cekirdek/cad.js';
import { dosyayaKaydet, dosyadanAc } from '../cekirdek/dosya.js';
import { gecmisOlustur, gecmisKisayolu, GERI_SIMGE, ILERI_SIMGE } from '../cekirdek/gecmis.js';
import { gonder } from '../cekirdek/olaylar.js';
import { pdfOlustur, cozunurlukSec, KAGITLAR } from '../cekirdek/pdf.js';

const SURUKLE_TURU = 'application/x-atolye-mobilya';
const OLCEKLER = [20, 25, 50, 100, 200];
const PX_MM = 25.4 / 96; // 1 CSS pikseli = 0,2646 mm
const KENAR_MM = 10, BASLIK_MM = 16;

const bosPlan = () => ({
  id: null,
  ad: 'Adsız plan',
  oda: { bicim: 'dikdortgen', en: 400, boy: 350 },
  acikliklar: [
    { id: yeniKimlik(), tur: 'kapi', duvar: 2, konum: 280, genislik: 90, ters: true },
    { id: yeniKimlik(), tur: 'pencere', duvar: 0, konum: 140, genislik: 120 },
  ],
  mobilyalar: [],
  olculer: [],
});

export default {
  kimlik: 'planlayici',
  baslik: 'Oda Planlayıcı',
  simge: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="1.5"/><path d="M3 10h7v4M14 21v-6h7M14 3v5"/></svg>',

  async kur(kap) {
    let plan = planiNormallestir((await depo.oku('plan-taslak')) || bosPlan());
    let ozelMobilyalar = await depo.oku('ozel-mobilyalar', []);
    ozelMobilyalariAyarla(ozelMobilyalar);
    let seciliId = null;
    let izgara = true;
    let yakala = true;
    let olculerGoster = true;
    let olcuModu = false;
    let geciciOlcu = null;
    let surukle = null;
    let denetim = denetle(plan);
    let gorunum = { s: 1, ox: 0, oy: 0 };
    let yakinlik = 1;
    let sonZemin = null;
    const taslakKaydet = gecikmeli(() => depo.yaz('plan-taslak', plan), 500);

    kap.innerHTML = `
      <header class="arac-baslik">
        <h1>Oda Yerleşim Planlayıcı</h1>
        <input type="text" class="plan-ad" data-p="ad" maxlength="60" aria-label="Plan adı">
        <span class="bosluk"></span>
        <button class="dugme simge-dugme" data-is="geri-al" title="Geri al (Ctrl+Z)" aria-label="Geri al">${GERI_SIMGE}</button>
        <button class="dugme simge-dugme" data-is="yinele" title="Yinele (Ctrl+Y)" aria-label="Yinele">${ILERI_SIMGE}</button>
        <span class="ayrac"></span>
        <button class="dugme" data-is="yeni">Yeni</button>
        <button class="dugme" data-is="ac">Aç…</button>
        <button class="dugme birincil" data-is="kaydet">Kaydet</button>
        <button class="dugme" data-menu="dosya" title="Dosyaya kaydet, dosyadan aç, PDF / PNG dışa aktar">Dosya ▾</button>
      </header>
      <div class="plan-duzen">
        <aside class="plan-sol">
          <section class="kart plan-oda">
            <h2>Oda</h2>
            <div class="bolmeli plan-bicim" data-p="bicim">
              <button data-bicim="dikdortgen">Dikdörtgen</button><button data-bicim="l">L biçimli</button><button data-bicim="cok">Çok köşeli</button>
            </div>
            <div data-p="oda-girdi"></div>
            <div class="plan-secenekler">
              <label class="onay"><input type="checkbox" data-p="izgara" checked> Izgara</label>
              <label class="onay"><input type="checkbox" data-p="yakala" checked> 5 cm'ye yakala</label>
              <label class="onay"><input type="checkbox" data-p="olculer" checked> Ölçüler</label>
            </div>
            <div class="izgara-2">
              <button class="dugme" data-is="kapi">+ Kapı</button>
              <button class="dugme" data-is="pencere">+ Pencere</button>
              <button class="dugme" data-is="olcu" title="Planın üzerine iki nokta arasına ölçü çizgisi çiz">Ölçü çiz</button>
              <button class="dugme" data-is="metraj" title="Odanın biçimini Ölçek ve Alan aracındaki metraj hesabına aktar">Metraja aktar</button>
            </div>
            <button class="dugme plan-cad" data-is="cad" title="AutoCAD çizimini (DWG veya DXF) ölçekli altlık olarak aç">DWG / DXF içe aktar…</button>
            <div class="plan-altlik" data-p="altlik" hidden></div>
          </section>
          <section class="kart plan-kutuphane">
            <h2>Mobilyalar</h2>
            <input type="search" data-p="ara" placeholder="Mobilya ara…" aria-label="Mobilya ara">
            <p class="kart-alt">Plana sürükleyin veya + ile ekleyin.</p>
            <div class="mobilya-liste" data-p="liste"></div>
          </section>
        </aside>
        <div class="plan-tuval-kap">
          <div class="plan-tuval" data-p="tuval" tabindex="0" aria-label="Plan çizimi">
            <div class="plan-sahne"><svg xmlns="http://www.w3.org/2000/svg"><g data-kat="zemin"></g><g data-kat="ust"></g></svg></div>
          </div>
          <div class="plan-olcu-ipucu" data-p="olcu-ipucu" hidden>Ölçü çizmek için iki nokta arasında sürükleyin · Esc ile bitirin</div>
          <div class="plan-yakinlik" role="group" aria-label="Yakınlaştırma">
            <button class="dugme kucuk" data-z="-" title="Uzaklaştır" aria-label="Uzaklaştır">−</button>
            <span data-p="yakinlik">%100</span>
            <button class="dugme kucuk" data-z="+" title="Yakınlaştır" aria-label="Yakınlaştır">+</button>
            <button class="dugme kucuk" data-z="0" title="Planı ekrana sığdır">Sığdır</button>
          </div>
        </div>
        <aside class="plan-sag">
          <section class="kart"><h2>Seçili öğe</h2><div data-p="ozellik"></div></section>
          <section class="kart plan-uyarilar"><h2>Uyarılar <span class="rozet" data-p="uyari-sayi"></span></h2><div data-p="uyarilar"></div></section>
        </aside>
      </div>`;

    const p = (ad) => kap.querySelector(`[data-p="${ad}"]`);
    const tuval = p('tuval');
    const svg = tuval.querySelector('svg');

    const seciliMobilya = () => plan.mobilyalar.find((m) => m.id === seciliId);
    const seciliAciklik = () => plan.acikliklar.find((a) => a.id === seciliId);
    const seciliOlcu = () => plan.olculer.find((o) => o.id === seciliId);
    const hizala = (v) => (yakala ? Math.round(v / 5) * 5 : Math.round(v));
    const yuvarla = (v) => Math.round(v * 10) / 10;

    // ---------- Geri al / yinele ----------
    const gecmis = gecmisOlustur({
      al: () => ({ metin: JSON.stringify({ ...plan, altlik: undefined }), ek: plan.altlik || null }),
      yukle: (g) => {
        const yeni = JSON.parse(g.metin);
        if (g.ek) yeni.altlik = g.ek;
        plan = yeni;
        if (!seciliMobilya() && !seciliAciklik() && !seciliOlcu()) seciliId = null;
        arayuzuYenile();
      },
      degisti: () => {
        kap.querySelector('[data-is="geri-al"]').disabled = !gecmis.geriVar;
        kap.querySelector('[data-is="yinele"]').disabled = !gecmis.ileriVar;
      },
    });

    // ---------- Sınırlar ----------
    function sinirIcineAl(m) {
      m.w = sinirla(m.w, 10, 1000);
      m.d = sinirla(m.d, 10, 1000);
      const k = mobilyaKutusu(m);
      m.cx += k.en > plan.oda.en ? plan.oda.en / 2 - (k.x + k.en / 2) : sinirla(k.x, 0, plan.oda.en - k.en) - k.x;
      m.cy += k.boy > plan.oda.boy ? plan.oda.boy / 2 - (k.y + k.boy / 2) : sinirla(k.y, 0, plan.oda.boy - k.boy) - k.y;
    }
    /** Eksenlere paralel mobilyanın kenarlarını ızgaraya oturtur. */
    function kutuyuHizala(m) {
      if (!yakala || !eksenli(m)) return;
      const k = mobilyaKutusu(m);
      m.cx += hizala(k.x) - k.x;
      m.cy += hizala(k.y) - k.y;
    }
    function aciklikSinirla(a) {
      const k = kenarlar(plan.oda);
      a.duvar = sinirla(typeof a.duvar === 'number' ? a.duvar : 0, 0, k.length - 1);
      const uzunluk = k[a.duvar].uzunluk;
      a.genislik = sinirla(a.genislik, 30, Math.max(30, uzunluk));
      a.konum = sinirla(a.konum, 0, Math.max(0, uzunluk - a.genislik));
    }
    /** Oda biçimi değişince kapı/pencereleri eski konumlarına en yakın duvara taşır. */
    function aciklikleriTasi(eskiOda) {
      const yeni = kenarlar(plan.oda);
      for (const a of plan.acikliklar) {
        const g = duvarGeometrisi(eskiOda, a.duvar);
        const orta = { x: g.x0 + g.dx * (a.konum + a.genislik / 2), y: g.y0 + g.dy * (a.konum + a.genislik / 2) };
        let enIyi = yeni[0], enAz = Infinity;
        for (const k of yeni) {
          const d = noktaParcaMesafe(orta, { x: k.x0, y: k.y0 }, { x: k.x1, y: k.y1 });
          if (d < enAz) { enAz = d; enIyi = k; }
        }
        a.duvar = enIyi.i;
        a.konum = (orta.x - enIyi.x0) * enIyi.dx + (orta.y - enIyi.y0) * enIyi.dy - a.genislik / 2;
        aciklikSinirla(a);
      }
    }

    // ---------- Çizim ----------
    function svgCiz() {
      const g = tuval.clientWidth - 24, y = tuval.clientHeight - 24;
      if (g <= 0 || y <= 0) return;
      const s = Math.min(60, olcekHesapla(plan.oda, g, y, olculerGoster) * yakinlik);
      const cizim = planSvg(plan, { s, izgara, seciliId, denetim, olculer: olculerGoster, geciciOlcu });
      svg.setAttribute('width', cizim.genislik);
      svg.setAttribute('height', cizim.yukseklik);
      // Zemin katmanı (ızgara + DWG altlığı) yalnızca değiştiğinde yeniden kurulur; sürükleme akıcı kalır.
      if (cizim.zemin !== sonZemin) {
        sonZemin = cizim.zemin;
        svg.children[0].innerHTML = cizim.zemin;
      }
      svg.children[1].innerHTML = cizim.icerik;
      gorunum = { s, ox: cizim.ox, oy: cizim.oy };
      p('yakinlik').textContent = `%${Math.round(yakinlik * 100)}`;
    }

    function uyarilariCiz() {
      const { uyarilar } = denetim;
      p('uyari-sayi').textContent = uyarilar.length || '';
      p('uyari-sayi').style.display = uyarilar.length ? '' : 'none';
      p('uyarilar').innerHTML = uyarilar.length
        ? uyarilar.map((u, i) => `<button class="uyari ${u.tur}" data-uyari="${i}"><span class="nokta"></span><span>${kacis(u.mesaj)}</span></button>`).join('')
        : `<p class="uyari-yok">${plan.mobilyalar.length ? 'Sorun yok: çakışma veya dar geçiş bulunmuyor.' : 'Mobilya eklediğinizde çakışmalar ve 60 cm’den dar geçişler burada listelenir.'}</p>`;
    }

    function ozellikleriCiz() {
      const kutu = p('ozellik');
      const m = seciliMobilya(), a = seciliAciklik(), o = seciliOlcu();
      const sayi = (etiket, alan, deger, ek = '') => `<label class="alan"><span>${etiket}</span><input type="number" step="1" data-alan="${alan}" value="${Math.round(deger * 10) / 10}" ${ek}></label>`;
      if (m) {
        const k = mobilyaKutusu(m);
        kutu.innerHTML = `
          <div class="yigin">
            <label class="alan"><span>Ad</span><input type="text" data-alan="ad" maxlength="40" value="${kacis(m.ad)}"></label>
            <div class="izgara-2">
              ${sayi('Genişlik (cm)', 'w', m.w, 'min="10"')}${sayi('Derinlik (cm)', 'd', m.d, 'min="10"')}
              ${sayi('Sol duvardan (cm)', 'x', k.x, 'min="0"')}${sayi('Üst duvardan (cm)', 'y', k.y, 'min="0"')}
              ${sayi('Açı (°)', 'aci', m.aci)}
            </div>
            <div class="izgara-2">
              <button class="dugme" data-is="dondur">90° döndür</button>
              <button class="dugme" data-is="cogalt">Çoğalt</button>
            </div>
            <button class="dugme" data-is="kutuphane" title="Bu ölçüdeki mobilyayı kendi kütüphanenize ekleyin">Kütüphaneme ekle</button>
            <button class="dugme tehlike" data-is="sil">Sil</button>
          </div>`;
      } else if (a) {
        const duvarlar = kenarlar(plan.oda);
        kutu.innerHTML = `
          <div class="yigin">
            <div class="kart-alt">${a.tur === 'kapi' ? 'Kapı' : 'Pencere'}</div>
            <label class="alan"><span>Duvar</span><select data-alan="duvar">${duvarlar.map((d) => `<option value="${d.i}" ${d.i === a.duvar ? 'selected' : ''}>${kacis(duvarEtiketi(plan.oda, d.i, d.uzunluk))}</option>`).join('')}</select></label>
            <div class="izgara-2">${sayi('Duvar başından (cm)', 'konum', a.konum, 'min="0"')}${sayi('Genişlik (cm)', 'genislik', a.genislik, 'min="30"')}</div>
            ${a.tur === 'kapi' ? '<button class="dugme" data-is="cevir">Açılış yönünü çevir</button>' : ''}
            <button class="dugme tehlike" data-is="sil">Sil</button>
          </div>`;
      } else if (o) {
        const L = Math.hypot(o.x2 - o.x1, o.y2 - o.y1);
        kutu.innerHTML = `
          <div class="yigin">
            <div class="kart-alt">Ölçü çizgisi</div>
            <div class="sonuc"><span class="ad">Uzunluk</span><span class="deger">${sayiYaz(L, 1)} <small>cm</small></span></div>
            <button class="dugme tehlike" data-is="sil">Sil</button>
          </div>`;
      } else {
        kutu.innerHTML = `<p class="kart-alt">Düzenlemek için plandaki bir mobilyaya, kapıya, pencereye veya ölçü çizgisine tıklayın.<br><br>
          <b>Kısayollar:</b> R 90° döndür · mavi tutamakla serbest döndür · Delete sil · ok tuşları kaydır · Ctrl+Z geri al<br><br>
          <b>Görünüm:</b> Ctrl + tekerlek (iPad'de iki parmak) yakınlaştırır; boş yeri sürükleyince plan kayar.</p>`;
      }
    }

    /** `yaziyla`: değer bir kutuya yazılıyor; geri al adımı her tuşta değil, duraksayınca oluşur. */
    function guncelle({ ozellik = true, yaziyla = false } = {}) {
      denetim = denetle(plan);
      svgCiz();
      uyarilariCiz();
      if (ozellik) ozellikleriCiz();
      taslakKaydet();
      if (surukle) return; // sürükleme bitince tek adım olarak kaydedilir
      if (yaziyla) gecmis.isaretle(); else gecmis.kaydet();
    }

    // ---------- Oda girdileri ----------
    function odaGirdileriniCiz() {
      const oda = plan.oda;
      for (const d of p('bicim').children) {
        d.classList.toggle('etkin', d.dataset.bicim === oda.bicim);
        d.disabled = !!plan.altlik;
      }
      const kutu = p('oda-girdi');
      const alan = (etiket, ozellik, deger, ek = '') => `<label class="alan"><span>${etiket}</span><input type="number" min="20" max="3000" step="5" ${ozellik} value="${Math.round(deger * 10) / 10}" ${ek}></label>`;
      if (plan.altlik) {
        kutu.innerHTML = `<div class="izgara-2">${alan('En (cm)', 'data-p="en"', oda.en, 'disabled')}${alan('Boy (cm)', 'data-p="boy"', oda.boy, 'disabled')}</div>
          <p class="kart-alt plan-oda-not">Oda ölçüsü içe aktarılan çizimden gelir.</p>`;
      } else if (oda.bicim === 'l') {
        const l = oda.l;
        kutu.innerHTML = `
          <div class="izgara-2">
            ${alan('Toplam en (cm)', 'data-l="A"', l.A)}${alan('Toplam boy (cm)', 'data-l="B"', l.B)}
            ${alan('Kesik en (cm)', 'data-l="a"', l.a)}${alan('Kesik boy (cm)', 'data-l="b"', l.b)}
          </div>
          <label class="alan"><span>Kesik köşe</span><select data-l="kose">${Object.entries(L_KOSELERI).map(([k, v]) => `<option value="${k}" ${k === l.kose ? 'selected' : ''}>${v}</option>`).join('')}</select></label>`;
      } else if (oda.bicim === 'cok') {
        const alanM2 = Math.abs(cokgenAlani(odaNoktalari(oda))) / 10000;
        kutu.innerHTML = `
          <div class="plan-cok">
            <span>${oda.noktalar.length} köşe · ${sayiYaz(alanM2)} m²</span>
            <button class="dugme kucuk" data-is="koseler">Köşeleri düzenle…</button>
          </div>`;
      } else {
        kutu.innerHTML = `<div class="izgara-2">${alan('En (cm)', 'data-p="en"', oda.en, 'min="100"')}${alan('Boy (cm)', 'data-p="boy"', oda.boy, 'min="100"')}</div>`;
      }
    }

    /** Oda biçimi veya ölçüsü değiştikten sonra eşyaları, kapı ve pencereleri yeni odaya uydurur. */
    function odaDegisti(eskiOda) {
      odayiDuzenle(plan.oda);
      if (eskiOda) aciklikleriTasi(eskiOda);
      plan.acikliklar.forEach(aciklikSinirla);
      plan.mobilyalar.forEach(sinirIcineAl);
      odaGirdileriniCiz();
      guncelle();
    }

    function bicimDegistir(bicim) {
      if (plan.altlik || bicim === plan.oda.bicim) return;
      const eski = structuredClone(plan.oda);
      const n = odaNoktalari(plan.oda);
      const r5 = (v) => Math.max(20, Math.round(v / 5) * 5);
      if (bicim === 'dikdortgen') plan.oda = { bicim, en: r5(eski.en), boy: r5(eski.boy) };
      else if (bicim === 'l') plan.oda = { bicim, l: { A: r5(eski.en), B: r5(eski.boy), a: r5(eski.en * 0.4), b: r5(eski.boy * 0.4), kose: 'sag-ust' } };
      else plan.oda = { bicim, noktalar: n };
      odaDegisti(eski);
    }

    function koseleriDuzenle() {
      const noktalar = plan.oda.noktalar.map((n) => ({ ...n }));
      const govde = ogeOlustur('<div class="yigin"><p class="kart-alt">Köşeleri oda çevresini sırayla dolaşarak girin (santimetre; x sağa, y aşağı doğru).</p><div data-k="tablo"></div><div><button class="dugme kucuk" data-k="ekle">+ Köşe ekle</button></div></div>');
      const tablo = govde.querySelector('[data-k="tablo"]');
      const ciz = () => {
        tablo.innerHTML = `<div class="kose-tablo"><span></span><span class="baslik">X (cm)</span><span class="baslik">Y (cm)</span><span></span>
          ${noktalar.map((n, i) => `<span class="no">${i + 1}</span>
            <input type="number" step="1" data-i="${i}" data-e="x" value="${n.x}" aria-label="${i + 1}. köşe X">
            <input type="number" step="1" data-i="${i}" data-e="y" value="${n.y}" aria-label="${i + 1}. köşe Y">
            <button class="dugme kucuk" data-sil="${i}" ${noktalar.length <= 3 ? 'disabled' : ''} aria-label="${i + 1}. köşeyi sil">×</button>`).join('')}</div>`;
      };
      govde.addEventListener('input', (o) => {
        const i = o.target.dataset.i;
        if (i !== undefined) noktalar[+i][o.target.dataset.e] = sayiOku(o.target.value);
      });
      govde.addEventListener('click', (o) => {
        if (o.target.dataset.sil !== undefined) noktalar.splice(+o.target.dataset.sil, 1);
        else if (o.target.dataset.k === 'ekle') {
          const a = noktalar[noktalar.length - 1], b = noktalar[0];
          noktalar.push({ x: Math.round((a.x + b.x) / 2), y: Math.round((a.y + b.y) / 2) });
        } else return;
        ciz();
      });
      ciz();
      pencereAc({
        baslik: 'Oda köşeleri',
        govde,
        boyut: 'orta',
        dugmeler: [
          { metin: 'Vazgeç', tikla: (kapat) => kapat() },
          { metin: 'Uygula', sinif: 'birincil', tikla: (kapat) => {
            if (Math.abs(cokgenAlani(noktalar)) < 10000) { bildir('Köşeler en az 1 m² alan çevrelemeli.', 'hata'); return; }
            const eski = structuredClone(plan.oda);
            plan.oda.noktalar = noktalar;
            kapat();
            odaDegisti(eski);
          } },
        ],
      });
    }

    p('bicim').addEventListener('click', (o) => { const b = o.target.dataset.bicim; if (b) bicimDegistir(b); });
    p('oda-girdi').addEventListener('change', (o) => {
      const t = o.target;
      if (plan.altlik) return;
      const eski = structuredClone(plan.oda);
      if (t.dataset.p === 'en' || t.dataset.p === 'boy') {
        plan.oda[t.dataset.p] = sinirla(Math.round(sayiOku(t.value, plan.oda[t.dataset.p])), 100, 3000);
      } else if (t.dataset.l) {
        const l = plan.oda.l;
        if (t.dataset.l === 'kose') l.kose = t.value;
        else l[t.dataset.l] = sayiOku(t.value, l[t.dataset.l]);
        l.A = sinirla(Math.round(l.A), 100, 3000);
        l.B = sinirla(Math.round(l.B), 100, 3000);
        l.a = sinirla(Math.round(l.a), 20, l.A - 30);
        l.b = sinirla(Math.round(l.b), 20, l.B - 30);
      } else return;
      odaDegisti(eski);
    });
    p('oda-girdi').addEventListener('click', (o) => { if (o.target.dataset.is === 'koseler') koseleriDuzenle(); });

    // İçe aktarılmış çizim varken oda ölçüsü çizimden gelir; kapı/pencere de çizimin içindedir.
    function altligiCiz() {
      const var_ = !!plan.altlik;
      for (const is of ['kapi', 'pencere', 'metraj']) kap.querySelector(`.plan-sol [data-is="${is}"]`).disabled = var_;
      p('altlik').hidden = !var_;
      if (var_) {
        p('altlik').innerHTML = `<div><b>${kacis(plan.altlik.ad)}</b><span>Çizim altlığı · birim ${kacis(plan.altlik.birim)}</span></div><button class="dugme kucuk tehlike" data-is="altlik-kaldir">Kaldır</button>`;
      }
    }

    function arayuzuYenile() {
      p('ad').value = plan.ad;
      odaGirdileriniCiz();
      altligiCiz();
      guncelle();
    }

    function planiYukle(yeni) {
      plan = planiNormallestir(yeni);
      seciliId = null;
      olcuModuAyarla(false);
      yakinlik = 1;
      arayuzuYenile();
      tuval.scrollTo(0, 0);
      gecmis.sifirla();
    }

    async function cadAc() {
      const cad = await cadIceAktar();
      if (!cad) return;
      if (cad.en < 20 || cad.boy < 20 || cad.en > 20000 || cad.boy > 20000) {
        bildir(`Çizim ${sayiYaz(cad.en / 100)} × ${sayiYaz(cad.boy / 100)} m çıktı; 0,2–200 m arası olmalı. Çizim birimini kontrol edin.`, 'hata');
        return;
      }
      plan.altlik = { ad: cad.ad, birim: cad.birim, yollar: cad.yollar };
      plan.oda = { bicim: 'dikdortgen', en: Math.round(cad.en * 10) / 10, boy: Math.round(cad.boy * 10) / 10 };
      plan.acikliklar = [];
      plan.mobilyalar.forEach(sinirIcineAl);
      if (plan.ad === 'Adsız plan') plan.ad = cad.ad.replace(/\.[^.]+$/, '');
      yakinlik = 1;
      arayuzuYenile();
      gecmis.kaydet();
      bildir(`“${cad.ad}” içe aktarıldı: ${sayiYaz(cad.en / 100)} × ${sayiYaz(cad.boy / 100)} m.`);
    }

    // ---------- Mobilya listesi ----------
    function listeyiCiz() {
      const aranan = p('ara').value.trim().toLocaleLowerCase('tr');
      const uyan = (o) => !aranan || o.ad.toLocaleLowerCase('tr').includes(aranan);
      const oge = (o, ozel) => `
        <div class="mobilya-oge" draggable="true" data-tur="${kacis(o.tur)}">
          <div><div class="mobilya-ad">${kacis(o.ad)}</div><div class="mobilya-olcu">${tanimBul(o.tur)?.yuvarlak ? 'Ø ' + o.en : o.en + ' × ' + o.boy} cm</div></div>
          <span class="mobilya-dugmeler">
            ${ozel ? `<button class="dugme kucuk tehlike" data-ozel-sil="${kacis(o.tur)}" title="Kütüphanemden çıkar" aria-label="${kacis(o.ad)} kütüphanemden çıkar">×</button>` : ''}
            <button class="dugme kucuk" data-ekle="${kacis(o.tur)}" title="Odanın ortasına ekle" aria-label="${kacis(o.ad)} ekle">+</button>
          </span>
        </div>`;
      const gruplar = [
        ...(ozelMobilyalar.length ? [{ ad: 'Benim mobilyalarım', ogeler: ozelMobilyalar, ozel: true }] : []),
        ...MOBILYA_GRUPLARI,
      ];
      const html = gruplar.map((g) => {
        const ogeler = g.ogeler.filter(uyan);
        if (!ogeler.length) return '';
        return `<div class="mobilya-grup">${kacis(g.ad)}</div>` + ogeler.map((o) => oge(o, g.ozel)).join('');
      }).join('');
      p('liste').innerHTML = html || '<div class="bos-durum">Eşleşen mobilya yok.</div>';
    }

    function mobilyaEkle(tur, merkezX, merkezY) {
      const t = tanimBul(tur);
      if (!t) return;
      const m = { id: yeniKimlik(), tur, ad: t.ad, w: t.en, d: t.boy, aci: 0, cx: merkezX, cy: merkezY };
      sinirIcineAl(m);
      kutuyuHizala(m);
      plan.mobilyalar.push(m);
      seciliId = m.id;
      guncelle();
    }

    function dondur(m, derece = 90) {
      m.aci = aciyiDuzelt(m.aci + derece);
      sinirIcineAl(m);
      kutuyuHizala(m);
      sinirIcineAl(m);
    }

    function seciliyiSil() {
      plan.mobilyalar = plan.mobilyalar.filter((m) => m.id !== seciliId);
      plan.acikliklar = plan.acikliklar.filter((a) => a.id !== seciliId);
      plan.olculer = plan.olculer.filter((o) => o.id !== seciliId);
      seciliId = null;
      guncelle();
    }

    async function kutuphanemeEkle(m) {
      const ad = await isimSor('Kütüphaneme ekle', m.ad, 'Mobilya adı');
      if (!ad) return;
      const taban = m.tur.startsWith('ozel:') ? m.tur.split(':')[1] : m.tur;
      const kayit = { tur: `ozel:${taban}:${yeniKimlik()}`, ad, en: Math.round(m.w), boy: Math.round(m.d) };
      ozelMobilyalar = [kayit, ...ozelMobilyalar];
      ozelMobilyalariAyarla(ozelMobilyalar);
      await depo.yaz('ozel-mobilyalar', ozelMobilyalar);
      listeyiCiz();
      bildir(`“${ad}” kütüphanenize eklendi (${kayit.en} × ${kayit.boy} cm).`);
    }

    // ---------- Ölçü çizgisi modu ----------
    function olcuModuAyarla(acik) {
      olcuModu = acik;
      geciciOlcu = null;
      kap.querySelector('.plan-sol [data-is="olcu"]').classList.toggle('birincil', acik);
      p('olcu-ipucu').hidden = !acik;
      tuval.classList.toggle('olcu-modu', acik);
    }

    /** Ölçü ucunu oda/mobilya köşelerine (ekranda 10 px içinde) veya ızgaraya yapıştırır. */
    function yapistir(n, baslangic = null) {
      const esik = 10 / gorunum.s;
      let enYakin = null, enAz = esik;
      const adaylar = [...odaNoktalari(plan.oda), ...plan.mobilyalar.flatMap(mobilyaKoseleri)];
      for (const k of adaylar) {
        const d = Math.hypot(k.x - n.x, k.y - n.y);
        if (d < enAz) { enAz = d; enYakin = k; }
      }
      const q = enYakin ? { x: yuvarla(enYakin.x), y: yuvarla(enYakin.y) } : { x: hizala(n.x), y: hizala(n.y) };
      if (baslangic) {
        const dx = q.x - baslangic.x, dy = q.y - baslangic.y, tan = Math.tan((8 * Math.PI) / 180);
        if (Math.abs(dy) < Math.abs(dx) * tan) q.y = baslangic.y;
        else if (Math.abs(dx) < Math.abs(dy) * tan) q.x = baslangic.x;
      }
      return q;
    }

    // ---------- Yakınlaştırma ----------
    const nokta = (o) => {
      const r = svg.getBoundingClientRect();
      return { x: (o.clientX - r.left - gorunum.ox) / gorunum.s, y: (o.clientY - r.top - gorunum.oy) / gorunum.s };
    };

    function yakinlas(yeni, istemciX, istemciY) {
      yeni = sinirla(yeni, 0.5, 8);
      if (Math.abs(yeni - yakinlik) < 1e-4) return;
      const tr = tuval.getBoundingClientRect();
      const px = istemciX ?? tr.left + tr.width / 2, py = istemciY ?? tr.top + tr.height / 2;
      const once = nokta({ clientX: px, clientY: py });
      yakinlik = yeni;
      svgCiz();
      const r = svg.getBoundingClientRect();
      tuval.scrollLeft += r.left + gorunum.ox + once.x * gorunum.s - px;
      tuval.scrollTop += r.top + gorunum.oy + once.y * gorunum.s - py;
    }

    kap.querySelector('.plan-yakinlik').addEventListener('click', (o) => {
      const z = o.target.dataset.z;
      if (z === '+') yakinlas(yakinlik * 1.25);
      else if (z === '-') yakinlas(yakinlik / 1.25);
      else if (z === '0') { yakinlik = 1; svgCiz(); tuval.scrollTo(0, 0); }
    });
    tuval.addEventListener('wheel', (o) => {
      if (!o.ctrlKey && !o.metaKey) return;
      o.preventDefault();
      yakinlas(yakinlik * Math.exp(-o.deltaY * 0.0015), o.clientX, o.clientY);
    }, { passive: false });

    // İki parmakla yakınlaştırma ve kaydırma (iPad).
    const dokunuslar = new Map();
    let tutam = null;
    const tutamOrtasi = () => {
      const [a, b] = [...dokunuslar.values()];
      return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y) || 1 };
    };

    // ---------- Fare ve dokunma ----------
    svg.addEventListener('pointerdown', (o) => {
      if (o.pointerType === 'touch') {
        dokunuslar.set(o.pointerId, { x: o.clientX, y: o.clientY });
        if (dokunuslar.size >= 2) {
          const m = tutamOrtasi();
          tutam = { d0: m.d, y0: yakinlik, x: m.x, y: m.y };
          if (surukle && surukle.tur !== 'kaydir') gecmis.kaydet();
          surukle = null;
          geciciOlcu = null;
          return;
        }
      }
      if (o.button !== 0) return;
      const n = nokta(o);
      try { svg.setPointerCapture(o.pointerId); } catch { /* yakalanamazsa sürükleme yine çalışır */ }
      tuval.focus({ preventScroll: true });

      if (olcuModu) {
        const b = yapistir(n);
        geciciOlcu = { x1: b.x, y1: b.y, x2: b.x, y2: b.y };
        surukle = { tur: 'olcu-ciz' };
        svgCiz();
        return;
      }
      const tut = o.target.closest('[data-tut]');
      const mobilyaG = o.target.closest('[data-id]');
      const aciklikG = o.target.closest('[data-acik]');
      const olcuG = o.target.closest('[data-olcu]');
      const m0 = seciliMobilya();
      if (tut && m0) {
        if (tut.dataset.tut === 'boyut') {
          const r = (m0.aci * Math.PI) / 180, c = Math.cos(r), s = Math.sin(r);
          surukle = { tur: 'boyut', m: m0, ax: m0.cx - (m0.w / 2) * c + (m0.d / 2) * s, ay: m0.cy - (m0.w / 2) * s - (m0.d / 2) * c };
        } else {
          surukle = { tur: 'don', m: m0 };
        }
      } else if (mobilyaG) {
        seciliId = mobilyaG.dataset.id;
        const m = seciliMobilya();
        surukle = { tur: 'tasi', m, dx: n.x - m.cx, dy: n.y - m.cy };
      } else if (aciklikG) {
        seciliId = aciklikG.dataset.acik;
        const a = seciliAciklik();
        const g = duvarGeometrisi(plan.oda, a.duvar);
        surukle = { tur: 'acik', a, fark: (n.x - g.x0) * g.dx + (n.y - g.y0) * g.dy - a.konum };
      } else if (olcuG) {
        seciliId = olcuG.dataset.olcu;
        const ol = seciliOlcu();
        surukle = { tur: 'olcu', ol, n0: n, bas: { ...ol } };
      } else {
        seciliId = null;
        surukle = { tur: 'kaydir', x: o.clientX, y: o.clientY, sl: tuval.scrollLeft, st: tuval.scrollTop };
      }
      guncelle();
    });

    svg.addEventListener('pointermove', (o) => {
      if (o.pointerType === 'touch' && dokunuslar.has(o.pointerId)) {
        dokunuslar.set(o.pointerId, { x: o.clientX, y: o.clientY });
        if (tutam && dokunuslar.size >= 2) {
          const m = tutamOrtasi();
          yakinlas(tutam.y0 * (m.d / tutam.d0), m.x, m.y);
          tuval.scrollLeft -= m.x - tutam.x;
          tuval.scrollTop -= m.y - tutam.y;
          tutam.x = m.x; tutam.y = m.y;
          return;
        }
      }
      if (!surukle) return;
      const n = nokta(o);
      const t = surukle.tur;
      if (t === 'kaydir') {
        tuval.scrollLeft = surukle.sl - (o.clientX - surukle.x);
        tuval.scrollTop = surukle.st - (o.clientY - surukle.y);
        return;
      }
      if (t === 'olcu-ciz') {
        const b = yapistir(n, { x: geciciOlcu.x1, y: geciciOlcu.y1 });
        geciciOlcu.x2 = b.x; geciciOlcu.y2 = b.y;
        svgCiz();
        return;
      }
      if (t === 'tasi') {
        const m = surukle.m;
        m.cx = n.x - surukle.dx;
        m.cy = n.y - surukle.dy;
        sinirIcineAl(m);
        kutuyuHizala(m);
        sinirIcineAl(m);
      } else if (t === 'boyut') {
        const m = surukle.m;
        const r = (m.aci * Math.PI) / 180, c = Math.cos(r), s = Math.sin(r);
        const vx = (n.x - surukle.ax) * c + (n.y - surukle.ay) * s;
        const vy = -(n.x - surukle.ax) * s + (n.y - surukle.ay) * c;
        m.w = Math.max(10, hizala(vx));
        m.d = Math.max(10, hizala(vy));
        m.cx = surukle.ax + (m.w / 2) * c - (m.d / 2) * s;
        m.cy = surukle.ay + (m.w / 2) * s + (m.d / 2) * c;
      } else if (t === 'don') {
        const m = surukle.m;
        const aci = (Math.atan2(n.y - m.cy, n.x - m.cx) * 180) / Math.PI + 90;
        const adim = o.shiftKey ? 1 : 15;
        m.aci = aciyiDuzelt(Math.round(aci / adim) * adim);
        sinirIcineAl(m);
      } else if (t === 'acik') {
        const a = surukle.a;
        const g = duvarGeometrisi(plan.oda, a.duvar);
        a.konum = hizala((n.x - g.x0) * g.dx + (n.y - g.y0) * g.dy - surukle.fark);
        aciklikSinirla(a);
      } else if (t === 'olcu') {
        const dx = hizala(n.x - surukle.n0.x), dy = hizala(n.y - surukle.n0.y);
        const { ol, bas } = surukle;
        ol.x1 = bas.x1 + dx; ol.y1 = bas.y1 + dy; ol.x2 = bas.x2 + dx; ol.y2 = bas.y2 + dy;
      }
      guncelle();
    });

    function birak(o) {
      if (o?.pointerType === 'touch') {
        dokunuslar.delete(o.pointerId);
        if (dokunuslar.size < 2) tutam = null;
      }
      if (!surukle) return;
      if (surukle.tur === 'olcu-ciz') {
        const g = geciciOlcu;
        geciciOlcu = null;
        surukle = null;
        if (g && Math.hypot(g.x2 - g.x1, g.y2 - g.y1) >= 5) {
          const olcu = { id: yeniKimlik(), ...g };
          plan.olculer.push(olcu);
          seciliId = olcu.id;
        }
        guncelle();
        gecmis.kaydet();
        return;
      }
      surukle = null;
      gecmis.kaydet();
    }
    svg.addEventListener('pointerup', birak);
    svg.addEventListener('pointercancel', birak);

    tuval.addEventListener('keydown', (o) => {
      if (o.key === 'Escape') {
        if (olcuModu) olcuModuAyarla(false);
        seciliId = null;
        guncelle();
        o.preventDefault();
        return;
      }
      if ((o.key === 'Delete' || o.key === 'Backspace') && seciliId) { seciliyiSil(); o.preventDefault(); return; }
      if (o.ctrlKey || o.metaKey) return;
      const m = seciliMobilya(), ol = seciliOlcu();
      const adim = o.shiftKey ? 10 : 1;
      const oklar = { ArrowLeft: [-adim, 0], ArrowRight: [adim, 0], ArrowUp: [0, -adim], ArrowDown: [0, adim] };
      if (m && o.key.toLowerCase() === 'r') dondur(m, o.shiftKey ? -90 : 90);
      else if (m && oklar[o.key]) { m.cx += oklar[o.key][0]; m.cy += oklar[o.key][1]; sinirIcineAl(m); }
      else if (ol && oklar[o.key]) { const [dx, dy] = oklar[o.key]; ol.x1 += dx; ol.x2 += dx; ol.y1 += dy; ol.y2 += dy; }
      else return;
      o.preventDefault();
      guncelle();
    });

    // ---------- Listeden sürükle-bırak ----------
    p('liste').addEventListener('dragstart', (o) => {
      const oge = o.target.closest('[data-tur]');
      if (!oge) return;
      o.dataTransfer.setData(SURUKLE_TURU, oge.dataset.tur);
      o.dataTransfer.effectAllowed = 'copy';
    });
    p('liste').addEventListener('click', async (o) => {
      const sil = o.target.closest('[data-ozel-sil]')?.dataset.ozelSil;
      if (sil) {
        const kayit = ozelMobilyalar.find((x) => x.tur === sil);
        if (!kayit || !(await onayla(`“${kayit.ad}” kütüphanenizden çıkarılsın mı? Planlarınızdaki örnekleri yerinde kalır.`, 'Çıkar'))) return;
        ozelMobilyalar = ozelMobilyalar.filter((x) => x.tur !== sil);
        await depo.yaz('ozel-mobilyalar', ozelMobilyalar);
        listeyiCiz();
        return;
      }
      const tur = o.target.closest('[data-ekle]')?.dataset.ekle;
      if (tur) mobilyaEkle(tur, plan.oda.en / 2, plan.oda.boy / 2);
    });
    p('liste').addEventListener('dblclick', (o) => {
      const oge = o.target.closest('[data-tur]');
      if (oge && !o.target.closest('button')) mobilyaEkle(oge.dataset.tur, plan.oda.en / 2, plan.oda.boy / 2);
    });
    tuval.addEventListener('dragover', (o) => {
      if (!o.dataTransfer.types.includes(SURUKLE_TURU)) return;
      o.preventDefault();
      o.dataTransfer.dropEffect = 'copy';
    });
    tuval.addEventListener('drop', (o) => {
      const tur = o.dataTransfer.getData(SURUKLE_TURU);
      if (!tur) return;
      o.preventDefault();
      const n = nokta(o);
      mobilyaEkle(tur, n.x, n.y);
      tuval.focus({ preventScroll: true });
    });
    p('ara').addEventListener('input', listeyiCiz);

    // ---------- Seçenekler ----------
    p('izgara').addEventListener('change', (o) => { izgara = o.target.checked; svgCiz(); });
    p('yakala').addEventListener('change', (o) => { yakala = o.target.checked; });
    p('olculer').addEventListener('change', (o) => { olculerGoster = o.target.checked; svgCiz(); });
    p('ad').addEventListener('input', (o) => { plan.ad = o.target.value.trim() || 'Adsız plan'; taslakKaydet(); gecmis.isaretle(); });

    // ---------- Özellik paneli ----------
    p('ozellik').addEventListener('input', (o) => {
      const alan = o.target.dataset.alan;
      const m = seciliMobilya(), a = seciliAciklik();
      if (!alan) return;
      if (m) {
        if (alan === 'ad') m.ad = o.target.value.trim() || tanimBul(m.tur)?.ad || 'Mobilya';
        else if (alan === 'x' || alan === 'y') {
          const k = mobilyaKutusu(m);
          if (alan === 'x') m.cx += sayiOku(o.target.value, k.x) - k.x;
          else m.cy += sayiOku(o.target.value, k.y) - k.y;
          sinirIcineAl(m);
        } else if (alan === 'aci') {
          m.aci = aciyiDuzelt(sayiOku(o.target.value, m.aci));
          sinirIcineAl(m);
        } else {
          m[alan] = sayiOku(o.target.value, m[alan]);
          sinirIcineAl(m);
        }
      } else if (a) {
        if (alan === 'duvar') a.duvar = +o.target.value;
        else a[alan] = sayiOku(o.target.value, a[alan]);
        aciklikSinirla(a);
      }
      guncelle({ ozellik: false, yaziyla: true });
    });
    // Kutudan çıkınca (veya Enter) yazılan değer ayrı bir geri al adımı olur.
    p('ozellik').addEventListener('change', () => { gecmis.kaydet(); ozellikleriCiz(); });
    p('ozellik').addEventListener('click', (o) => {
      const is = o.target.dataset.is;
      const m = seciliMobilya(), a = seciliAciklik();
      if (is === 'sil') return seciliyiSil();
      if (is === 'kutuphane' && m) return kutuphanemeEkle(m);
      if (is === 'dondur' && m) dondur(m);
      else if (is === 'cogalt' && m) {
        const kopya = { ...m, id: yeniKimlik(), cx: m.cx + 20, cy: m.cy + 20 };
        sinirIcineAl(kopya);
        plan.mobilyalar.push(kopya);
        seciliId = kopya.id;
      } else if (is === 'cevir' && a) a.ters = !a.ters;
      else return;
      guncelle();
    });

    p('uyarilar').addEventListener('click', (o) => {
      const d = o.target.closest('[data-uyari]');
      if (!d) return;
      seciliId = denetim.uyarilar[+d.dataset.uyari].kimlikler[0];
      guncelle();
    });

    // ---------- Kapı / pencere ----------
    function aciklikEkle(tur) {
      const duvarlar = kenarlar(plan.oda);
      const enUzun = duvarlar.reduce((a, b) => (b.uzunluk > a.uzunluk ? b : a));
      const duvar = tur === 'kapi' ? (duvarlar.length === 4 ? 2 : duvarlar[duvarlar.length - 1].i) : (duvarlar.length === 4 ? 0 : enUzun.i);
      const genislik = tur === 'kapi' ? 90 : 120;
      const a = { id: yeniKimlik(), tur, duvar, genislik, konum: hizala((duvarlar[duvar].uzunluk - genislik) / 2), ters: false };
      aciklikSinirla(a);
      plan.acikliklar.push(a);
      seciliId = a.id;
      guncelle();
    }

    // ---------- Kaydet / aç ----------
    async function kaydet() {
      const planlar = await depo.oku('planlar', []);
      let ad = p('ad').value.trim();
      if (!ad || (!plan.id && ad === 'Adsız plan')) {
        ad = await isimSor('Planı kaydet', '', 'Plan adı');
        if (!ad) return;
      }
      if (!planlar.some((k) => k.id === plan.id)) {
        const ayni = planlar.find((k) => k.ad.toLocaleLowerCase('tr') === ad.toLocaleLowerCase('tr'));
        if (ayni && !(await onayla(`“${ad}” adında bir plan zaten var. Üzerine yazılsın mı?`, 'Üzerine yaz', 'Aynı adda plan var'))) return;
        plan.id = ayni ? ayni.id : yeniKimlik();
      }
      plan.ad = ad;
      plan.guncelleme = Date.now();
      p('ad').value = ad;
      const kopya = structuredClone(plan);
      const sira = planlar.findIndex((k) => k.id === plan.id);
      if (sira >= 0) planlar[sira] = kopya; else planlar.unshift(kopya);
      if (await depo.yaz('planlar', planlar)) bildir(`“${ad}” kaydedildi.`);
      depo.yaz('plan-taslak', plan);
    }

    async function ac() {
      const planlar = await depo.oku('planlar', []);
      planlar.sort((a, b) => (b.guncelleme || 0) - (a.guncelleme || 0));
      const secilen = await kayitSec({
        baslik: 'Kayıtlı planlar',
        kayitlar: planlar,
        bosMesaj: 'Henüz kaydedilmiş plan yok.',
        ayrinti: (k) => `${sayiYaz(k.oda.en / 100)} × ${sayiYaz(k.oda.boy / 100)} m · ${k.mobilyalar.length} mobilya · ${tarihYaz(k.guncelleme)}`,
        sil: async (k) => {
          await depo.yaz('planlar', (await depo.oku('planlar', [])).filter((x) => x.id !== k.id));
          if (plan.id === k.id) plan.id = null;
        },
      });
      if (secilen) planiYukle(structuredClone(secilen));
    }

    // ---------- Dışa aktarma: ölçekli PDF ve PNG ----------
    /** Verilen ölçekte çizimin kâğıda yerleşimi; sığmıyorsa `sigdi: false`. */
    function yerlesim({ olcek, kagit, yon, izgaraVar, olculerVar }) {
      const s = 96 / 2.54 / olcek; // 1 cm gerçek ölçü kâğıtta 1/olcek cm
      const cizim = planSvg(plan, { s, izgara: izgaraVar, etkilesimli: false, olculer: olculerVar, ozet: false });
      const cizEn = cizim.genislik * PX_MM, cizBoy = cizim.yukseklik * PX_MM;
      const kagitlar = kagit === 'oto' ? Object.keys(KAGITLAR) : [kagit];
      const yonler = yon === 'oto' ? (cizEn >= cizBoy ? ['yatay', 'dikey'] : ['dikey', 'yatay']) : [yon];
      let ilk = null;
      for (const k of kagitlar) {
        for (const y of yonler) {
          const [a, b] = KAGITLAR[k];
          const en = y === 'yatay' ? b : a, boy = y === 'yatay' ? a : b;
          const aday = { cizim, cizEn, cizBoy, kagit: k, yon: y, enMm: en, boyMm: boy, olcek };
          ilk ||= aday;
          if (cizEn <= en - 2 * KENAR_MM && cizBoy <= boy - 2 * KENAR_MM - BASLIK_MM) return { ...aday, sigdi: true };
        }
      }
      return { ...ilk, sigdi: false };
    }

    async function svgGorseli(cizim, pikselEn, pikselBoy) {
      const metin = `<svg xmlns="http://www.w3.org/2000/svg" width="${pikselEn}" height="${pikselBoy}" viewBox="0 0 ${cizim.genislik} ${cizim.yukseklik}">${cizim.zemin}${cizim.icerik}</svg>`;
      const url = URL.createObjectURL(new Blob([metin], { type: 'image/svg+xml' }));
      try { return await gorselYukle(url); } finally { URL.revokeObjectURL(url); }
    }

    async function pdfUret(y) {
      const dpi = cozunurlukSec(y.enMm, y.boyMm, 300);
      const k = dpi / 25.4; // piksel / mm
      const t = document.createElement('canvas');
      t.width = Math.round(y.enMm * k);
      t.height = Math.round(y.boyMm * k);
      const c = t.getContext('2d');
      c.fillStyle = '#ffffff';
      c.fillRect(0, 0, t.width, t.height);

      const pikselEn = y.cizEn * k, pikselBoy = y.cizBoy * k;
      const gorsel = await svgGorseli(y.cizim, pikselEn, pikselBoy);
      const x0 = ((y.enMm - y.cizEn) / 2) * k;
      const y0 = (KENAR_MM + (y.boyMm - 2 * KENAR_MM - BASLIK_MM - y.cizBoy) / 2) * k;
      c.drawImage(gorsel, x0, y0, pikselEn, pikselBoy);

      // Başlık bloğu: plan adı, ölçek, kâğıt, tarih ve ölçek çubuğu.
      const alt = (y.boyMm - KENAR_MM) * k, sol = KENAR_MM * k, sag = (y.enMm - KENAR_MM) * k;
      c.strokeStyle = '#35322e';
      c.lineWidth = 0.3 * k;
      c.beginPath(); c.moveTo(sol, alt - BASLIK_MM * k + 2 * k); c.lineTo(sag, alt - BASLIK_MM * k + 2 * k); c.stroke();
      c.fillStyle = '#35322e';
      c.textBaseline = 'alphabetic';
      c.font = `600 ${4.2 * k}px "Segoe UI", system-ui, sans-serif`;
      c.fillText(plan.ad, sol, alt - 7 * k);
      c.font = `${2.8 * k}px "Segoe UI", system-ui, sans-serif`;
      c.fillStyle = '#6a665f';
      const tarih = new Date().toLocaleDateString('tr-TR', { dateStyle: 'medium' });
      c.fillText(`Ölçek 1:${y.olcek} · ${y.kagit} ${y.yon} · ${tarih} · Atölye`, sol, alt - 2 * k);
      // Ölçek çubuğu: 1 m (veya 5 m) gerçek uzunluk.
      const metre = 1000 / y.olcek >= 15 ? 1 : 5;
      const cubuk = (metre * 1000) / y.olcek * k;
      c.strokeStyle = '#35322e';
      c.lineWidth = 0.35 * k;
      c.beginPath();
      c.moveTo(sag - cubuk, alt - 6 * k); c.lineTo(sag, alt - 6 * k);
      for (const xx of [sag - cubuk, sag - cubuk / 2, sag]) { c.moveTo(xx, alt - 7.5 * k); c.lineTo(xx, alt - 4.5 * k); }
      c.stroke();
      c.fillStyle = '#35322e';
      c.font = `${2.6 * k}px "Segoe UI", system-ui, sans-serif`;
      c.textAlign = 'right';
      c.fillText(`${metre} m`, sag, alt - 1.5 * k);
      c.fillText('0', sag - cubuk + 1.2 * k, alt - 1.5 * k);
      c.textAlign = 'left';
      return pdfOlustur({ tuval: t, enMm: y.enMm, boyMm: y.boyMm, baslik: plan.ad, kayipsiz: true });
    }

    async function pngUret(izgaraVar, olculerVar) {
      const s = olcekHesapla(plan.oda, 1200, 1000, olculerVar);
      const cizim = planSvg(plan, { s, izgara: izgaraVar, etkilesimli: false, baslik: plan.ad, olculer: olculerVar });
      const kat = 2.5;
      const gorsel = await svgGorseli(cizim, cizim.genislik * kat, cizim.yukseklik * kat);
      const t = document.createElement('canvas');
      t.width = Math.round(cizim.genislik * kat);
      t.height = Math.round(cizim.yukseklik * kat);
      const c = t.getContext('2d');
      c.fillStyle = '#fff';
      c.fillRect(0, 0, t.width, t.height);
      c.drawImage(gorsel, 0, 0, t.width, t.height);
      return t;
    }

    function disaAktarPenceresi() {
      const secim = { bicim: 'pdf', olcek: 50, kagit: 'oto', yon: 'oto', izgaraVar: false, olculerVar: true };
      const govde = ogeOlustur(`
        <div class="yigin plan-disa">
          <div class="bolmeli" data-d="bicim"><button data-v="pdf" class="etkin">Ölçekli PDF</button><button data-v="png">PNG görsel</button></div>
          <div class="izgara-3" data-d="pdf-alan">
            <label class="alan"><span>Ölçek</span><select data-d="olcek">${OLCEKLER.map((o) => `<option value="${o}" ${o === 50 ? 'selected' : ''}>1:${o}</option>`).join('')}</select></label>
            <label class="alan"><span>Kâğıt</span><select data-d="kagit"><option value="oto">Otomatik</option>${Object.keys(KAGITLAR).map((k) => `<option>${k}</option>`).join('')}</select></label>
            <label class="alan"><span>Yön</span><select data-d="yon"><option value="oto">Otomatik</option><option value="yatay">Yatay</option><option value="dikey">Dikey</option></select></label>
          </div>
          <div class="plan-secenekler">
            <label class="onay"><input type="checkbox" data-d="izgaraVar"> Izgara</label>
            <label class="onay"><input type="checkbox" data-d="olculerVar" checked> Ölçüler</label>
          </div>
          <div class="sonuc" data-d="bilgi"></div>
        </div>`);
      const d = (ad) => govde.querySelector(`[data-d="${ad}"]`);
      let sonYerlesim = null;
      const yenile = () => {
        for (const b of d('bicim').children) b.classList.toggle('etkin', b.dataset.v === secim.bicim);
        d('pdf-alan').hidden = secim.bicim !== 'pdf';
        const dugme = pencere.kok.querySelector('.pencere-alt .birincil');
        if (secim.bicim === 'png') {
          d('bilgi').innerHTML = '<span class="ad">PNG</span><span class="not">Ekran ve sunum için; ölçeksiz, yüksek çözünürlüklü görsel.</span>';
          dugme.disabled = false;
          return;
        }
        sonYerlesim = yerlesim(secim);
        const y = sonYerlesim;
        const boyut = `${sayiYaz(y.cizEn / 10, 1)} × ${sayiYaz(y.cizBoy / 10, 1)} cm`;
        d('bilgi').innerHTML = y.sigdi
          ? `<span class="ad">Kâğıt</span><span class="deger">${y.kagit} ${y.yon}</span><span class="not">Çizim kâğıtta ${boyut} tutuyor; 1:${y.olcek} ölçekte, gerçek boyutunda basılır (yazdırırken “Gerçek boyut / %100” seçin).</span>`
          : `<span class="ad">Sığmıyor</span><span class="deger" style="color:var(--hata)">${boyut}</span><span class="not">Bu ölçekte çizim seçilen kâğıda sığmıyor. Daha küçük bir ölçek (ör. 1:100) veya daha büyük kâğıt seçin.</span>`;
        dugme.disabled = !y.sigdi;
      };
      govde.addEventListener('click', (o) => {
        const v = o.target.closest('[data-v]')?.dataset.v;
        if (v) { secim.bicim = v; yenile(); }
      });
      govde.addEventListener('change', (o) => {
        const ad = o.target.dataset.d;
        if (!ad) return;
        secim[ad] = o.target.type === 'checkbox' ? o.target.checked : ad === 'olcek' ? +o.target.value : o.target.value;
        yenile();
      });
      const pencere = pencereAc({
        baslik: 'Dışa aktar',
        govde,
        boyut: 'orta',
        dugmeler: [
          { metin: 'Vazgeç', tikla: (kapat) => kapat() },
          { metin: 'Dışa aktar…', sinif: 'birincil', tikla: async (kapat) => {
            const dugme = pencere.kok.querySelector('.pencere-alt .birincil');
            dugme.disabled = true;
            dugme.textContent = 'Hazırlanıyor…';
            try {
              if (secim.bicim === 'png') {
                const t = await pngUret(secim.izgaraVar, secim.olculerVar);
                kapat();
                await depo.pngDisaAktar(plan.ad, t);
              } else {
                const baytlar = await pdfUret(sonYerlesim);
                kapat();
                await depo.disaAktar(`${plan.ad} 1-${sonYerlesim.olcek}`, 'pdf', baytlar);
              }
            } catch (hata) {
              console.error(hata);
              bildir('Dışa aktarılamadı: ' + hata.message, 'hata');
              kapat();
            }
          } },
        ],
      });
      yenile();
    }

    // ---------- Üst düğmeler ----------
    async function baslikIsi(is) {
      if (is === 'kaydet') kaydet();
      else if (is === 'ac') ac();
      else if (is === 'geri-al') gecmis.geriAl();
      else if (is === 'yinele') gecmis.yinele();
      else if (is === 'disa') disaAktarPenceresi();
      else if (is === 'dosya-kaydet') dosyayaKaydet('plan', plan.ad, plan);
      else if (is === 'dosya-ac') {
        const dosya = await dosyadanAc('plan');
        const v = dosya?.veri;
        if (!v) return;
        if (!v.oda || !Array.isArray(v.mobilyalar) || !Array.isArray(v.acikliklar)) { bildir('Dosyadaki plan okunamadı.', 'hata'); return; }
        // Dosyadan gelen plan, kayıtlı planlardan bağımsız bir kopyadır.
        planiYukle({ ...v, id: null });
        bildir(`“${plan.ad}” dosyadan açıldı.`);
      } else if (is === 'yeni') {
        if ((plan.mobilyalar.length || plan.altlik) && !(await onayla('Açık plan kapatılıp boş bir plan başlatılacak. Kaydetmediğiniz değişiklikler kaybolur.', 'Yeni plan', 'Yeni plan'))) return;
        planiYukle(bosPlan());
      }
    }
    kap.querySelector('.arac-baslik').addEventListener('click', (o) => baslikIsi(o.target.closest('[data-is]')?.dataset.is));
    menuBagla(kap.querySelector('[data-menu="dosya"]'), [
      { metin: 'Dosyaya kaydet…', is: 'dosya-kaydet' },
      { metin: 'Dosyadan aç…', is: 'dosya-ac' },
      { metin: 'Dışa aktar (PDF / PNG)…', is: 'disa' },
    ], baslikIsi);
    kap.querySelector('.plan-sol').addEventListener('click', (o) => {
      const is = o.target.closest('[data-is]')?.dataset.is;
      if (is === 'kapi' || is === 'pencere') aciklikEkle(is);
      else if (is === 'olcu') { olcuModuAyarla(!olcuModu); seciliId = null; guncelle(); tuval.focus({ preventScroll: true }); }
      else if (is === 'cad') cadAc();
      else if (is === 'metraj') {
        gonder('olcek-oda', { noktalar: odaNoktalari(plan.oda), ad: plan.ad });
        gonder('arac-ac', 'olcek');
      } else if (is === 'altlik-kaldir') {
        delete plan.altlik;
        plan.oda = { bicim: 'dikdortgen', en: sinirla(Math.round(plan.oda.en / 5) * 5, 100, 3000), boy: sinirla(Math.round(plan.oda.boy / 5) * 5, 100, 3000) };
        plan.mobilyalar.forEach(sinirIcineAl);
        arayuzuYenile();
        gecmis.kaydet();
      }
    });

    this.klavye = (o) => {
      if (gecmisKisayolu(o, gecmis)) return;
      if (o.key === 'Escape' && olcuModu) { olcuModuAyarla(false); o.preventDefault(); }
    };

    new ResizeObserver(() => svgCiz()).observe(tuval);
    this.gosterildi = svgCiz;

    listeyiCiz();
    planiYukle(plan);
  },
};
