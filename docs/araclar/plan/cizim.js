// Plan çizimi: ölçekli 2B planı SVG olarak üretir (ekran, PNG ve ölçekli PDF için ortak).
import { tanimBul } from '../../veri/mobilyalar.js';
import {
  odaNoktalari, kenarlar, duvarGeometrisi, mobilyaKoseleri, kapsayan, cokgenAlani, isinKesisim,
} from './model.js';
import { kacis, sayiYaz, sinirla } from '../../cekirdek/arayuz.js';

// Kenar payları: cetvel için ön boşluk; duvar kalınlığı ayrıca eklenir. Ölçüler açıkken duvar
// uzunlukları duvarların dışına yazıldığı için her yana `OLCU_PAYI` eklenir.
const ON = 44, SAG = 16, ALT = 34, DUVAR_CM = 12, OLCU_PAYI = 20;

const MUREKKEP = '#35322e';
const INCE = '#8a857c';
const SECIM = '#2463c9';
const OLCU = '#9b4a26';
const YAZI = 'font-family="Segoe UI, sans-serif"';

/** Verilen alana sığacak piksel/cm oranı. */
export function olcekHesapla(oda, genislik, yukseklik, olculer = false) {
  const ek = olculer ? OLCU_PAYI : 0;
  const s = Math.min(
    (genislik - ON - SAG - 2 * ek - 4) / (oda.en + 2 * DUVAR_CM),
    (yukseklik - ON - ALT - 2 * ek - 4) / (oda.boy + 2 * DUVAR_CM),
  );
  return sinirla(s, 0.05, 3.2);
}

function sembolCiz(tur, w, h) {
  const c = `fill="none" stroke="${INCE}" stroke-width="1"`;
  const kutu = (x, y, ww, hh, rx = 2) => `<rect x="${x}" y="${y}" width="${ww}" height="${hh}" rx="${rx}" ${c}/>`;
  const cizgi = (x1, y1, x2, y2) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" ${c}/>`;
  const elips = (cx, cy, rx, ry = rx) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" ${c}/>`;
  switch (tur) {
    case 'yatak': {
      const yastik = w / h > 0.62
        ? kutu(w * 0.08, h * 0.05, w * 0.38, h * 0.15, 3) + kutu(w * 0.54, h * 0.05, w * 0.38, h * 0.15, 3)
        : kutu(w * 0.15, h * 0.05, w * 0.7, h * 0.15, 3);
      return yastik + cizgi(0, h * 0.27, w, h * 0.27);
    }
    case 'koltuk': {
      const arka = h * 0.24, kol = Math.min(w * 0.14, h * 0.2);
      const n = Math.max(1, Math.round((w / h) * 1.15));
      let s = cizgi(0, arka, w, arka) + cizgi(kol, arka, kol, h) + cizgi(w - kol, arka, w - kol, h);
      for (let i = 1; i < n; i++) { const x = kol + ((w - 2 * kol) * i) / n; s += cizgi(x, arka, x, h); }
      return s;
    }
    case 'kose':
      return cizgi(0, h * 0.13, w * 0.91, h * 0.13) + cizgi(w * 0.91, h * 0.13, w * 0.91, h) + cizgi(w * 0.64, h * 0.13, w * 0.64, h * 0.52) + cizgi(w * 0.32, h * 0.13, w * 0.32, h * 0.52);
    case 'sandalye': return cizgi(0, h * 0.2, w, h * 0.2);
    case 'dolap': return cizgi(w * 0.05, h / 2, w * 0.95, h / 2) + cizgi(0, h * 0.92, w, h * 0.92);
    case 'cekmece': return cizgi(0, h * 0.88, w, h * 0.88);
    case 'kitaplik': {
      const n = Math.max(2, Math.round(w / h / 1.4));
      let s = '';
      for (let i = 1; i < n; i++) s += cizgi((w * i) / n, 0, (w * i) / n, h);
      return s;
    }
    case 'tv': return kutu(w * 0.2, h * 0.3, w * 0.6, h * 0.16, 1);
    case 'evye': return kutu(w * 0.08, h * 0.15, w * 0.52, h * 0.64, 4) + elips(w * 0.34, h * 0.47, 2) + [0.7, 0.78, 0.86].map((x) => cizgi(w * x, h * 0.2, w * x, h * 0.76)).join('');
    case 'ocak': {
      const r = Math.min(w, h) * 0.13;
      return [[0.28, 0.3], [0.72, 0.3], [0.28, 0.7], [0.72, 0.7]].map(([x, y]) => elips(w * x, h * y, r)).join('');
    }
    case 'buzdolabi': return cizgi(0, h * 0.9, w, h * 0.9);
    case 'makine': return elips(w / 2, h / 2, Math.min(w, h) * 0.3);
    case 'lavabo': return elips(w / 2, h * 0.56, w * 0.34, h * 0.3) + elips(w / 2, h * 0.13, 1.5);
    case 'klozet': return kutu(w * 0.05, 0, w * 0.9, h * 0.26, 2) + elips(w / 2, h * 0.63, w * 0.42, h * 0.33);
    case 'dus': return cizgi(0, 0, w, h) + cizgi(w, 0, 0, h) + elips(w / 2, h / 2, 3);
    case 'kuvet': return kutu(w * 0.05, h * 0.1, w * 0.9, h * 0.8, Math.min(w, h) * 0.3) + elips(w * 0.14, h / 2, 2);
    case 'hali': return `<rect x="5" y="5" width="${Math.max(0, w - 10)}" height="${Math.max(0, h - 10)}" fill="none" stroke="${INCE}" stroke-width="1" stroke-dasharray="5 4"/>`;
    case 'bitki': return elips(w / 2, h / 2, w * 0.24, h * 0.24);
    case 'piyano': return cizgi(0, h * 0.72, w, h * 0.72);
    default: return '';
  }
}

/** Yazının ters görünmemesi için açıyı -90°…90° aralığına getirir. */
function okunurAci(derece) {
  let a = derece;
  while (a > 90) a -= 180;
  while (a <= -90) a += 180;
  return a;
}

function mobilyaCiz(m, s, ox, oy, durum, secili, etkilesimli) {
  const tanim = tanimBul(m.tur) || {};
  const W = m.w * s, H = m.d * s;
  const cx = ox + m.cx * s, cy = oy + m.cy * s;
  const kutu = kapsayan(mobilyaKoseleri(m));
  const w = kutu.en * s, h = kutu.boy * s;

  let dolgu = tanim.zemin ? '#f1ece3' : '#fbfaf7', kenar = tanim.zemin ? INCE : MUREKKEP, kalinlik = 1.3;
  if (durum === 'cakisma') { dolgu = '#fbe1de'; kenar = '#c0392b'; kalinlik = 2; }
  else if (durum === 'dar') { dolgu = '#fcf0d4'; kenar = '#b97400'; kalinlik = 1.8; }
  const boya = `fill="${dolgu}" stroke="${kenar}" stroke-width="${kalinlik}" stroke-linejoin="round"`;

  let govde;
  if (tanim.yuvarlak) govde = `<ellipse cx="${W / 2}" cy="${H / 2}" rx="${W / 2}" ry="${H / 2}" ${boya}/>`;
  else if (tanim.sembol === 'kose') govde = `<path d="M0 0H${W}V${H}H${W * 0.64}V${H * 0.52}H0Z" ${boya}/>`;
  else govde = `<rect width="${W}" height="${H}" rx="1.5" ${boya}/>`;

  // Etiket: dönmeden, sığdığı kadarını yaz.
  let etiket = '';
  const ad = m.ad === tanim.ad ? (tanim.kisa || m.ad) : m.ad;
  const sigan = Math.floor(Math.min(w, W > H ? W : w) / 6.3);
  if (sigan >= 4 && h >= 16) {
    const metin = ad.length > sigan ? ad.slice(0, Math.max(1, sigan - 1)) + '…' : ad;
    const olcuVar = h >= 34 && w >= 46;
    const stil = `text-anchor="middle" ${YAZI} paint-order="stroke" stroke="${dolgu}" stroke-width="3" stroke-linejoin="round" pointer-events="none"`;
    etiket = `<text x="${cx}" y="${cy + (olcuVar ? -2 : 4)}" font-size="11" font-weight="600" fill="${MUREKKEP}" ${stil}>${kacis(metin)}</text>`;
    if (olcuVar) etiket += `<text x="${cx}" y="${cy + 11}" font-size="9.5" fill="${INCE}" ${stil}>${sayiYaz(m.w, 0)}×${sayiYaz(m.d, 0)}</text>`;
  }

  const donme = `transform="translate(${cx} ${cy}) rotate(${m.aci})"`;
  const tutma = etkilesimli ? `<rect x="${-W / 2}" y="${-H / 2}" width="${W}" height="${H}" fill="transparent" style="cursor:move"/>` : '';
  let secim = '';
  if (secili && etkilesimli) {
    const sap = -H / 2 - 24;
    secim = `<g ${donme}>
      <rect x="${-W / 2 - 3}" y="${-H / 2 - 3}" width="${W + 6}" height="${H + 6}" fill="none" stroke="${SECIM}" stroke-width="1.5" stroke-dasharray="5 3" pointer-events="none"/>
      <line x1="0" y1="${-H / 2 - 3}" x2="0" y2="${sap + 6}" stroke="${SECIM}" stroke-width="1.5" pointer-events="none"/>
      <circle cx="0" cy="${sap}" r="6" fill="${SECIM}" stroke="#fff" stroke-width="2" pointer-events="none"/>
      <circle data-tut="don" cx="0" cy="${sap}" r="15" fill="transparent" style="cursor:grab"><title>Döndür (Shift: serbest)</title></circle>
      <rect x="${W / 2 - 2}" y="${H / 2 - 2}" width="10" height="10" rx="2" fill="#fff" stroke="${SECIM}" stroke-width="1.5" pointer-events="none"/>
      <rect data-tut="boyut" x="${W / 2 - 12}" y="${H / 2 - 12}" width="30" height="30" fill="transparent" style="cursor:nwse-resize"/>
    </g>`;
  }
  return `<g data-id="${m.id}">
    <g ${donme}><g transform="translate(${-W / 2} ${-H / 2})">${govde}${sembolCiz(tanim.sembol, W, H)}</g>${tutma}</g>
    ${etiket}${secim}</g>`;
}

function aciklikCiz(a, oda, s, ox, oy, D, secili, etkilesimli) {
  const g = duvarGeometrisi(oda, a.duvar);
  const P = [ox + (g.x0 + g.dx * a.konum) * s, oy + (g.y0 + g.dy * a.konum) * s];
  const Q = [P[0] + g.dx * a.genislik * s, P[1] + g.dy * a.genislik * s];
  const disari = (n, k) => [n[0] - g.nx * k, n[1] - g.ny * k];
  const dortgen = (ic, dis) => [disari(P, -ic), disari(Q, -ic), disari(Q, dis), disari(P, dis)].map((n) => n.join(',')).join(' ');
  let s2 = `<polygon points="${dortgen(0.8, D + 0.8)}" fill="#ffffff"/>`;
  const kenar = secili && etkilesimli ? SECIM : MUREKKEP;
  if (a.tur === 'pencere') {
    const o1 = disari(P, D / 2), o2 = disari(Q, D / 2);
    s2 += `<polygon points="${dortgen(0, D)}" fill="#e6f0f6" stroke="${kenar}" stroke-width="1.3"/>
      <line x1="${o1[0]}" y1="${o1[1]}" x2="${o2[0]}" y2="${o2[1]}" stroke="${kenar}" stroke-width="1.3"/>`;
  } else {
    const H = a.ters ? Q : P, E = a.ters ? P : Q;
    const r = a.genislik * s;
    const T = [H[0] + g.nx * r, H[1] + g.ny * r];
    const capraz = (T[0] - H[0]) * (E[1] - H[1]) - (T[1] - H[1]) * (E[0] - H[0]);
    const p1 = disari(P, D), q1 = disari(Q, D);
    s2 += `<line x1="${P[0]}" y1="${P[1]}" x2="${p1[0]}" y2="${p1[1]}" stroke="${kenar}" stroke-width="1.3"/>
      <line x1="${Q[0]}" y1="${Q[1]}" x2="${q1[0]}" y2="${q1[1]}" stroke="${kenar}" stroke-width="1.3"/>
      <path d="M${T[0]} ${T[1]}A${r} ${r} 0 0 ${capraz > 0 ? 1 : 0} ${E[0]} ${E[1]}" fill="none" stroke="${INCE}" stroke-width="1" stroke-dasharray="4 3"/>
      <line x1="${H[0]}" y1="${H[1]}" x2="${T[0]}" y2="${T[1]}" stroke="${kenar}" stroke-width="2.2" stroke-linecap="round"/>`;
  }
  if (etkilesimli) {
    s2 += `<polygon points="${dortgen(5, D + 5)}" fill="transparent" style="cursor:move"/>`;
  }
  return `<g data-acik="${a.id}">${s2}</g>`;
}

/** Çokgenin her kenarını dışa doğru `D` piksel öteler (köşelerde gönye birleşimi). */
function disaOtele(noktalar, D, icNormaller) {
  return noktalar.map((p, i) => {
    const n1 = icNormaller[(i - 1 + noktalar.length) % noktalar.length];
    const n2 = icNormaller[i];
    const ax = -n1.nx, ay = -n1.ny, bx = -n2.nx, by = -n2.ny;
    const nokta = 1 + ax * bx + ay * by;
    if (nokta < 0.15) return { x: p.x + bx * D, y: p.y + by * D };
    return { x: p.x + ((ax + bx) * D) / nokta, y: p.y + ((ay + by) * D) / nokta };
  });
}

/** Mimari ölçü çizgisi: uçlarda eğik çentik, ortada uzunluk. */
function olcuCizgisi(A, B, metin, renk, kalin = 1.1, ofset = 7) {
  const L = Math.hypot(B.x - A.x, B.y - A.y) || 1;
  const ux = (B.x - A.x) / L, uy = (B.y - A.y) / L;
  const cent = (n) => `M${n.x - (ux - uy) * 4} ${n.y - (uy + ux) * 4}L${n.x + (ux - uy) * 4} ${n.y + (uy + ux) * 4}`;
  const aci = okunurAci((Math.atan2(uy, ux) * 180) / Math.PI);
  const r = (aci * Math.PI) / 180;
  const mx = (A.x + B.x) / 2 + Math.sin(r) * ofset, my = (A.y + B.y) / 2 - Math.cos(r) * ofset;
  return `<path d="M${A.x} ${A.y}L${B.x} ${B.y}${cent(A)}${cent(B)}" stroke="${renk}" stroke-width="${kalin}" fill="none"/>
    <text x="${mx}" y="${my}" transform="rotate(${aci} ${mx} ${my})" text-anchor="middle" dominant-baseline="middle" font-size="10.5" font-weight="600" fill="${renk}" ${YAZI} paint-order="stroke" stroke="#fff" stroke-width="3" pointer-events="none">${metin}</text>`;
}

const uzunlukYaz = (cm) => (cm >= 100 ? `${sayiYaz(cm / 100, 2)} m` : `${sayiYaz(cm, 1)} cm`);

/** Seçili mobilyadan dört yöne en yakın duvar / eşyaya uzaklıklar (yalnızca ekranda). */
function uzakliklariCiz(plan, m, s, ox, oy) {
  const kutu = kapsayan(mobilyaKoseleri(m));
  const engeller = [];
  const odaN = odaNoktalari(plan.oda);
  odaN.forEach((a, i) => engeller.push([a, odaN[(i + 1) % odaN.length]]));
  for (const b of plan.mobilyalar) {
    if (b.id === m.id || tanimBul(b.tur)?.zemin) continue;
    const k = mobilyaKoseleri(b);
    k.forEach((a, i) => engeller.push([a, k[(i + 1) % k.length]]));
  }
  const yonler = [
    [{ x: kutu.x, y: kutu.y + kutu.boy / 2 }, { x: -1, y: 0 }],
    [{ x: kutu.x + kutu.en, y: kutu.y + kutu.boy / 2 }, { x: 1, y: 0 }],
    [{ x: kutu.x + kutu.en / 2, y: kutu.y }, { x: 0, y: -1 }],
    [{ x: kutu.x + kutu.en / 2, y: kutu.y + kutu.boy }, { x: 0, y: 1 }],
  ];
  let c = '';
  for (const [o, yon] of yonler) {
    let t = Infinity;
    for (const [a, b] of engeller) t = Math.min(t, isinKesisim(o, yon, a, b));
    if (!Number.isFinite(t) || t < 1) continue;
    const A = { x: ox + o.x * s, y: oy + o.y * s };
    const B = { x: A.x + yon.x * t * s, y: A.y + yon.y * t * s };
    if (Math.hypot(B.x - A.x, B.y - A.y) < 18) continue;
    c += `<g opacity="0.9" pointer-events="none">${olcuCizgisi(A, B, uzunlukYaz(t), SECIM, 1, 7)}</g>`;
  }
  return c;
}

// İçe aktarılan çizimin (DWG/DXF altlığı) yol verisi; santimetre cinsinden bir kez üretilir.
const altlikOnbellek = new WeakMap();
function altlikYolu(altlik) {
  let d = altlikOnbellek.get(altlik);
  if (d === undefined) {
    const parcalar = [];
    for (const y of altlik.yollar) {
      let p = `M${y.n[0]} ${y.n[1]}`;
      for (let i = 2; i < y.n.length; i += 2) p += `L${y.n[i]} ${y.n[i + 1]}`;
      parcalar.push(y.k ? p + 'Z' : p);
    }
    d = parcalar.join('');
    altlikOnbellek.set(altlik, d);
  }
  return d;
}

/**
 * `zemin` (arka plan, ızgara, çizim altlığı) seyrek değişir; `icerik` her harekette yeniden çizilir.
 * @returns {{ genislik: number, yukseklik: number, ox: number, oy: number, zemin: string, icerik: string }}
 */
export function planSvg(plan, {
  s, izgara = true, seciliId = null, denetim = null, etkilesimli = true, baslik = null,
  olculer = true, geciciOlcu = null, ozet = true,
}) {
  const { en, boy } = plan.oda;
  const E = olculer ? OLCU_PAYI : 0;
  const W = en * s, H = boy * s;
  const D = Math.max(5, DUVAR_CM * s);
  const ox = ON + E + D, oy = ON + E + D + (baslik ? 24 : 0);
  const genislik = Math.ceil(ox + W + D + E + SAG), yukseklik = Math.ceil(oy + H + D + E + (ozet ? ALT : 10));
  const odaN = odaNoktalari(plan.oda);
  const ekran = (n) => ({ x: ox + n.x * s, y: oy + n.y * s });
  const odaYolu = odaN.map((n, i) => `${i ? 'L' : 'M'}${ekran(n).x} ${ekran(n).y}`).join('') + 'Z';

  let c = `<rect width="${genislik}" height="${yukseklik}" fill="#ffffff"/>`;
  if (baslik) c += `<text x="${ox - D}" y="22" font-size="15" font-weight="700" fill="${MUREKKEP}" ${YAZI}>${kacis(baslik)}</text>`;

  // Izgara (yalnızca oda içinde)
  const adim = s * 10 >= 5 ? 10 : s * 50 >= 5 ? 50 : 100;
  if (izgara) {
    const yollar = { ince: '', orta: '', kalin: '' };
    const sinif = (v) => (v % 100 === 0 ? 'kalin' : v % 50 === 0 ? 'orta' : 'ince');
    for (let x = adim; x < en; x += adim) yollar[sinif(x)] += `M${ox + x * s} ${oy}v${H}`;
    for (let y = adim; y < boy; y += adim) yollar[sinif(y)] += `M${ox} ${oy + y * s}h${W}`;
    const kirp = plan.altlik ? '' : `clip-path="url(#plan-oda-kirp)"`;
    c += `<defs><clipPath id="plan-oda-kirp"><path d="${odaYolu}"/></clipPath></defs>
      <g ${kirp}><path d="${yollar.ince}" stroke="#efede9" stroke-width="1"/><path d="${yollar.orta}" stroke="#e2dfd8" stroke-width="1"/><path d="${yollar.kalin}" stroke="#cfcbc2" stroke-width="1"/></g>`;
  }
  if (plan.altlik) {
    c += `<path d="${altlikYolu(plan.altlik)}" transform="translate(${ox} ${oy}) scale(${s})" fill="none" stroke="${MUREKKEP}" stroke-width="1.1" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>`;
  }
  const zemin = c;
  c = '';

  // Mobilyalar: önce zemin öğeleri (halı), sonra diğerleri.
  const sirali = [...plan.mobilyalar].sort((a, b) => (tanimBul(b.tur)?.zemin ? 1 : 0) - (tanimBul(a.tur)?.zemin ? 1 : 0));
  for (const m of sirali) {
    const durum = denetim?.cakisan.has(m.id) ? 'cakisma' : denetim?.dar.has(m.id) ? 'dar' : null;
    c += mobilyaCiz(m, s, ox, oy, durum, m.id === seciliId, etkilesimli);
  }

  // Duvarlar ve açıklıklar (içe aktarılan çizimde duvarlar çizimin kendisinden gelir)
  if (!plan.altlik) {
    const duvarlar = kenarlar(plan.oda);
    const ic = odaN.map(ekran);
    const dis = disaOtele(ic, D, duvarlar);
    const yol = (n) => n.map((p, i) => `${i ? 'L' : 'M'}${p.x} ${p.y}`).join('') + 'Z';
    c += `<path fill-rule="evenodd" fill="${MUREKKEP}" d="${yol(dis)}${yol(ic)}"/>`;
    for (const a of plan.acikliklar) c += aciklikCiz(a, plan.oda, s, ox, oy, D, a.id === seciliId, etkilesimli);

    // Duvar uzunlukları, duvarın dış yüzüne paralel.
    if (olculer) {
      for (const d of duvarlar) {
        const A = ekran({ x: d.x0, y: d.y0 }), B = ekran({ x: d.x1, y: d.y1 });
        const k = D + 11;
        const A2 = { x: A.x - d.nx * k, y: A.y - d.ny * k }, B2 = { x: B.x - d.nx * k, y: B.y - d.ny * k };
        const aci = okunurAci((Math.atan2(d.dy, d.dx) * 180) / Math.PI);
        const mx = (A2.x + B2.x) / 2, my = (A2.y + B2.y) / 2;
        c += `<text x="${mx}" y="${my}" transform="rotate(${aci} ${mx} ${my})" text-anchor="middle" dominant-baseline="middle" font-size="10.5" font-weight="600" fill="${OLCU}" ${YAZI} pointer-events="none">${uzunlukYaz(d.uzunluk)}</text>`;
      }
    }
  }

  // Kullanıcının çizdiği ölçü çizgileri
  if (olculer) {
    for (const o of plan.olculer || []) {
      const A = ekran({ x: o.x1, y: o.y1 }), B = ekran({ x: o.x2, y: o.y2 });
      const secili = etkilesimli && o.id === seciliId;
      const L = Math.hypot(o.x2 - o.x1, o.y2 - o.y1);
      c += `<g data-olcu="${o.id}">${olcuCizgisi(A, B, uzunlukYaz(L), secili ? SECIM : OLCU, secili ? 1.8 : 1.2)}`;
      if (etkilesimli) c += `<line x1="${A.x}" y1="${A.y}" x2="${B.x}" y2="${B.y}" stroke="transparent" stroke-width="16" style="cursor:move"/>`;
      c += '</g>';
    }
    if (geciciOlcu) {
      const A = ekran({ x: geciciOlcu.x1, y: geciciOlcu.y1 }), B = ekran({ x: geciciOlcu.x2, y: geciciOlcu.y2 });
      c += olcuCizgisi(A, B, uzunlukYaz(Math.hypot(geciciOlcu.x2 - geciciOlcu.x1, geciciOlcu.y2 - geciciOlcu.y1)), SECIM, 1.6);
    }
    const secili = etkilesimli && plan.mobilyalar.find((m) => m.id === seciliId);
    if (secili) c += uzakliklariCiz(plan, secili, s, ox, oy);
  }

  // Cetveller (metre)
  const etiketAdim = [50, 100, 200, 500, 1000].find((v) => v * s >= 38) || 1000;
  const cy = oy - D - E - 8, cx = ox - D - E - 8;
  let cetvel = `M${ox} ${cy}h${W}M${cx} ${oy}v${H}`;
  let yazilar = '';
  const isaret = (v) => (v % 100 === 0 ? 9 : v % 50 === 0 ? 6 : 3.5);
  for (let x = 0; x <= en + 0.01; x += adim) {
    cetvel += `M${ox + x * s} ${cy}v${-isaret(x)}`;
    if (x % etiketAdim === 0) yazilar += `<text x="${ox + x * s}" y="${cy - 13}" text-anchor="middle">${sayiYaz(x / 100)}</text>`;
  }
  for (let y = 0; y <= boy + 0.01; y += adim) {
    cetvel += `M${cx} ${oy + y * s}h${-isaret(y)}`;
    if (y % etiketAdim === 0) yazilar += `<text x="${cx - 13}" y="${oy + y * s + 3.5}" text-anchor="end">${sayiYaz(y / 100)}</text>`;
  }
  c += `<path d="${cetvel}" stroke="${INCE}" stroke-width="1" fill="none"/>
    <g font-size="10" fill="${INCE}" ${YAZI} pointer-events="none">${yazilar}<text x="${cx - 13}" y="${cy - 13}" text-anchor="end" font-weight="600">m</text></g>`;

  // Ölçek çubuğu ve oda özeti
  if (ozet) {
    const cubuk = en >= 100 ? 100 : 50;
    const by = oy + H + D + E + 18;
    const alan = Math.abs(cokgenAlani(odaN)) / 10000;
    c += `<path d="M${ox} ${by - 4}v8M${ox} ${by}h${cubuk * s}M${ox + cubuk * s} ${by - 4}v8" stroke="${MUREKKEP}" stroke-width="1.4" fill="none"/>
      <text x="${ox + cubuk * s + 7}" y="${by + 4}" font-size="11" fill="${MUREKKEP}" ${YAZI}>${cubuk === 100 ? '1 m' : '50 cm'}</text>
      <text x="${ox + W}" y="${by + 4}" text-anchor="end" font-size="11" fill="${MUREKKEP}" ${YAZI}>${plan.altlik ? `Çizim ${sayiYaz(en / 100)} × ${sayiYaz(boy / 100)} m` : `Oda ${sayiYaz(en / 100)} × ${sayiYaz(boy / 100)} m · ${sayiYaz(alan)} m²`}</text>`;
  }

  return { genislik, yukseklik, ox, oy, zemin, icerik: c };
}
