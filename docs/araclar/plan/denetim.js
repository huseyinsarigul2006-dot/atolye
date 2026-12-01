// Plan denetimi: mobilya çakışmaları, oda dışına taşma, kapı önü ve 60 cm'nin altındaki dolaşım mesafeleri.
import { tanimBul } from '../../veri/mobilyalar.js';
import {
  odaNoktalari, kenarlar, duvarAdi, kapiAlani, mobilyaKoseleri, kapsayan, eksenli,
  icIceGirme, cokgenMesafe, icinde,
} from './model.js';

export { duvarGeometrisi } from './model.js';

export const DOLASIM_SINIRI = 60; // cm
const BITISIK = 5; // cm — bundan yakın duranlar bilerek yan yana konmuş sayılır
const PAY = 0.5;

const ortusme = (a, b) => ({
  x: Math.min(a.x + a.en, b.x + b.en) - Math.max(a.x, b.x),
  y: Math.min(a.y + a.boy, b.y + b.boy) - Math.max(a.y, b.y),
});

/** Köşeleri merkeze doğru biraz içeri çeker (kenara tam dayanan eşyalar dışarıda sayılmasın). */
function kucult(koseler, pay) {
  const cx = koseler.reduce((t, n) => t + n.x, 0) / koseler.length;
  const cy = koseler.reduce((t, n) => t + n.y, 0) / koseler.length;
  return koseler.map((n) => {
    const dx = cx - n.x, dy = cy - n.y, L = Math.hypot(dx, dy) || 1;
    return { x: n.x + (dx / L) * pay, y: n.y + (dy / L) * pay };
  });
}

export function denetle(plan) {
  const uyarilar = [];
  const cakisan = new Set();
  const dar = new Set();
  const cm = (n) => Math.round(n);
  const esyalar = plan.mobilyalar
    .filter((m) => !tanimBul(m.tur)?.zemin)
    .map((m) => { const k = mobilyaKoseleri(m); return { m, k, kutu: kapsayan(k), eksenli: eksenli(m) }; });

  const oda = odaNoktalari(plan.oda);
  const duvarlar = kenarlar(plan.oda);

  for (let i = 0; i < esyalar.length; i++) {
    const A = esyalar[i], a = A.m;
    for (let j = i + 1; j < esyalar.length; j++) {
      const B = esyalar[j], b = B.m;
      if (icIceGirme(A.k, B.k) > PAY) {
        cakisan.add(a.id); cakisan.add(b.id);
        uyarilar.push({ tur: 'cakisma', kimlikler: [a.id, b.id], mesaj: `${a.ad} ile ${b.ad} çakışıyor.` });
        continue;
      }
      let bosluk = null;
      if (A.eksenli && B.eksenli) {
        // Karşı karşıya duran (bir eksende örtüşen) eşyalar arasındaki boşluk.
        const o = ortusme(A.kutu, B.kutu);
        bosluk = o.y > PAY ? -o.x : o.x > PAY ? -o.y : null;
      } else {
        bosluk = cokgenMesafe(A.k, B.k);
      }
      if (bosluk !== null && bosluk >= BITISIK && bosluk < DOLASIM_SINIRI - PAY) {
        dar.add(a.id); dar.add(b.id);
        uyarilar.push({ tur: 'dar', kimlikler: [a.id, b.id], mesaj: `${a.ad} ile ${b.ad} arası ${cm(bosluk)} cm — dolaşım için en az ${DOLASIM_SINIRI} cm bırakın.` });
      }
    }

    // İçe aktarılan çizimde gerçek duvarların yeri bilinmediği için duvar ve kapı denetimi yapılmaz.
    if (plan.altlik) continue;

    const ic = kucult(A.k, 0.6);
    const disarida = ic.some((n) => !icinde(n, oda)) || oda.some((n) => icinde(n, ic));
    if (disarida) {
      cakisan.add(a.id);
      uyarilar.push({ tur: 'cakisma', kimlikler: [a.id], mesaj: `${a.ad} oda dışına taşıyor.` });
      continue;
    }

    for (const d of duvarlar) {
      const bosluk = cokgenMesafe(A.k, [{ x: d.x0, y: d.y0 }, { x: d.x1, y: d.y1 }]);
      if (bosluk >= BITISIK && bosluk < DOLASIM_SINIRI - PAY) {
        dar.add(a.id);
        uyarilar.push({ tur: 'dar', kimlikler: [a.id], mesaj: `${a.ad} ile ${duvarAdi(plan.oda, d.i)} arası ${cm(bosluk)} cm — geçiş için dar.` });
      }
    }

    for (const acik of plan.acikliklar) {
      if (acik.tur !== 'kapi') continue;
      if (icIceGirme(A.k, kapiAlani(plan.oda, acik)) > PAY) {
        cakisan.add(a.id);
        const ad = duvarAdi(plan.oda, duvarlar[Math.min(acik.duvar, duvarlar.length - 1)].i);
        uyarilar.push({ tur: 'cakisma', kimlikler: [a.id], mesaj: `${a.ad}, ${ad.replace(' duvar', ' duvardaki')} kapının açılma alanını kapatıyor.` });
      }
    }
  }
  // Önce çakışmalar.
  uyarilar.sort((x, y) => (x.tur === y.tur ? 0 : x.tur === 'cakisma' ? -1 : 1));
  return { uyarilar, cakisan, dar };
}
