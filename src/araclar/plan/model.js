// Plan geometrisi: oda biçimi (dikdörtgen, L, çok köşeli), duvarlar, döndürülmüş mobilya köşeleri
// ve çakışma / uzaklık hesapları. Tüm ölçüler santimetre; y ekseni aşağı doğrudur.

// Eski sürümlerde duvarlar adla tutuluyordu (dikdörtgen oda).
const ESKI_DUVARLAR = { ust: 0, sag: 1, alt: 2, sol: 3 };
const DIKDORTGEN_ADLARI = ['üst duvar', 'sağ duvar', 'alt duvar', 'sol duvar'];
const DIKDORTGEN_ETIKET = ['Üst', 'Sağ', 'Alt', 'Sol'];

export const L_KOSELERI = { 'sag-ust': 'Sağ üst', 'sag-alt': 'Sağ alt', 'sol-alt': 'Sol alt', 'sol-ust': 'Sol üst' };

// ---------------------------------------------------------------- Oda

export function odaNoktalari(oda) {
  if (oda.bicim === 'l' && oda.l) {
    const { A, B, a, b, kose = 'sag-ust' } = oda.l;
    // Temel biçim: sağ alt köşesi eksik L; diğer köşeler aynalanarak elde edilir.
    let n = [[0, 0], [A, 0], [A, B - b], [A - a, B - b], [A - a, B], [0, B]];
    if (kose.startsWith('sol')) n = n.map(([x, y]) => [A - x, y]).reverse();
    if (kose.endsWith('ust')) n = n.map(([x, y]) => [x, B - y]).reverse();
    return n.map(([x, y]) => ({ x, y }));
  }
  if (oda.bicim === 'cok' && oda.noktalar?.length >= 3) return oda.noktalar.map((n) => ({ x: n.x, y: n.y }));
  return [{ x: 0, y: 0 }, { x: oda.en, y: 0 }, { x: oda.en, y: oda.boy }, { x: 0, y: oda.boy }];
}

export function cokgenAlani(noktalar) {
  let alan = 0;
  for (let i = 0; i < noktalar.length; i++) {
    const a = noktalar[i], b = noktalar[(i + 1) % noktalar.length];
    alan += a.x * b.y - b.x * a.y;
  }
  return alan / 2;
}

/** Biçim değiştikten sonra oda.en / oda.boy (kapsayan kutu) ve köşe listesini düzenler. */
export function odayiDuzenle(oda) {
  if (oda.bicim === 'cok' && oda.noktalar?.length >= 3) {
    const minX = Math.min(...oda.noktalar.map((n) => n.x)), minY = Math.min(...oda.noktalar.map((n) => n.y));
    oda.noktalar = oda.noktalar.map((n) => ({ x: Math.round((n.x - minX) * 10) / 10, y: Math.round((n.y - minY) * 10) / 10 }));
  }
  if (oda.bicim === 'l' && oda.l) {
    oda.en = oda.l.A;
    oda.boy = oda.l.B;
  } else if (oda.bicim === 'cok') {
    oda.en = Math.max(...oda.noktalar.map((n) => n.x));
    oda.boy = Math.max(...oda.noktalar.map((n) => n.y));
  }
  return oda;
}

/** Duvar kenarları: başlangıç, birim yön, odanın içine bakan normal ve uzunluk. */
export function kenarlar(oda) {
  const n = odaNoktalari(oda);
  const yon = cokgenAlani(n) >= 0 ? 1 : -1;
  return n.map((p, i) => {
    const q = n[(i + 1) % n.length];
    const uzunluk = Math.hypot(q.x - p.x, q.y - p.y) || 1;
    const dx = (q.x - p.x) / uzunluk, dy = (q.y - p.y) / uzunluk;
    return { i, x0: p.x, y0: p.y, x1: q.x, y1: q.y, dx, dy, nx: -dy * yon, ny: dx * yon, uzunluk };
  });
}

const dikdortgenMi = (oda) => !oda.bicim || oda.bicim === 'dikdortgen';

export function duvarGeometrisi(oda, duvar) {
  const k = kenarlar(oda);
  const i = typeof duvar === 'number' ? duvar : (ESKI_DUVARLAR[duvar] ?? 0);
  return k[Math.min(Math.max(0, i), k.length - 1)];
}

export function duvarAdi(oda, i) {
  return dikdortgenMi(oda) ? DIKDORTGEN_ADLARI[i] : `${i + 1}. duvar`;
}

export function duvarEtiketi(oda, i, uzunluk) {
  const m = (uzunluk / 100).toLocaleString('tr-TR', { maximumFractionDigits: 2 });
  return dikdortgenMi(oda) ? `${DIKDORTGEN_ETIKET[i]} (${m} m)` : `${i + 1}. duvar (${m} m)`;
}

/** Kapının oda içinde süpürdüğü kare (köşe listesi). */
export function kapiAlani(oda, kapi) {
  const g = duvarGeometrisi(oda, kapi.duvar);
  const px = g.x0 + g.dx * kapi.konum, py = g.y0 + g.dy * kapi.konum;
  const qx = px + g.dx * kapi.genislik, qy = py + g.dy * kapi.genislik;
  const ix = g.nx * kapi.genislik, iy = g.ny * kapi.genislik;
  return [{ x: px, y: py }, { x: qx, y: qy }, { x: qx + ix, y: qy + iy }, { x: px + ix, y: py + iy }];
}

// ---------------------------------------------------------------- Mobilya

/** Döndürülmüş mobilyanın dört köşesi (sol üst köşeden saat yönünde). */
export function mobilyaKoseleri(m) {
  const r = (m.aci * Math.PI) / 180, c = Math.cos(r), s = Math.sin(r);
  const hw = m.w / 2, hd = m.d / 2;
  return [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]].map(([x, y]) => ({ x: m.cx + x * c - y * s, y: m.cy + x * s + y * c }));
}

export function kapsayan(noktalar) {
  const xs = noktalar.map((n) => n.x), ys = noktalar.map((n) => n.y);
  const x = Math.min(...xs), y = Math.min(...ys);
  return { x, y, en: Math.max(...xs) - x, boy: Math.max(...ys) - y };
}

export const mobilyaKutusu = (m) => kapsayan(mobilyaKoseleri(m));

/** Mobilya eksenlere paralel mi (0°, 90°, 180°, 270°)? */
export function eksenli(m) {
  const v = (((m.aci % 90) + 90) % 90);
  return v < 0.01 || v > 89.99;
}

export const aciyiDuzelt = (aci) => Math.round(((((aci % 360) + 360) % 360)) * 10) / 10 % 360;

// ---------------------------------------------------------------- Geometri

function eksenler(p) {
  return p.map((a, i) => {
    const b = p[(i + 1) % p.length];
    const dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy) || 1;
    return { x: -dy / L, y: dx / L };
  });
}

/** İki dışbükey çokgenin iç içe girme miktarı (cm). Pozitifse kesişiyorlar. */
export function icIceGirme(p, q) {
  let enAz = Infinity;
  for (const e of [...eksenler(p), ...eksenler(q)]) {
    let pMin = Infinity, pMax = -Infinity, qMin = Infinity, qMax = -Infinity;
    for (const n of p) { const v = n.x * e.x + n.y * e.y; pMin = Math.min(pMin, v); pMax = Math.max(pMax, v); }
    for (const n of q) { const v = n.x * e.x + n.y * e.y; qMin = Math.min(qMin, v); qMax = Math.max(qMax, v); }
    enAz = Math.min(enAz, Math.min(pMax, qMax) - Math.max(pMin, qMin));
  }
  return enAz;
}

export function noktaParcaMesafe(p, a, b) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const L2 = dx * dx + dy * dy;
  const t = L2 ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / L2)) : 0;
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
}

/** Kesişmeyen iki çokgen (veya çokgen ile doğru parçası) arasındaki en kısa uzaklık. */
export function cokgenMesafe(p, q) {
  let enAz = Infinity;
  const kenarlariGez = (a, b) => {
    for (let i = 0; i < b.length; i++) {
      const s = b[i], t = b[(i + 1) % b.length];
      for (const n of a) enAz = Math.min(enAz, noktaParcaMesafe(n, s, t));
    }
  };
  kenarlariGez(p, q);
  kenarlariGez(q, p);
  return enAz;
}

export function icinde(n, cokgen) {
  let ic = false;
  for (let i = 0, j = cokgen.length - 1; i < cokgen.length; j = i++) {
    const a = cokgen[i], b = cokgen[j];
    if ((a.y > n.y) !== (b.y > n.y) && n.x < ((b.x - a.x) * (n.y - a.y)) / (b.y - a.y) + a.x) ic = !ic;
  }
  return ic;
}

/** Işın (başlangıç + yön) ile doğru parçası kesişiminin uzaklığı; kesişmiyorsa Infinity. */
export function isinKesisim(o, yon, a, b) {
  const ex = b.x - a.x, ey = b.y - a.y;
  const pay = yon.x * ey - yon.y * ex;
  if (Math.abs(pay) < 1e-9) return Infinity;
  const t = ((a.x - o.x) * ey - (a.y - o.y) * ex) / pay;
  const u = ((a.x - o.x) * yon.y - (a.y - o.y) * yon.x) / pay;
  return t >= -1e-6 && u >= -1e-6 && u <= 1 + 1e-6 ? t : Infinity;
}

// ---------------------------------------------------------------- Eski kayıtlar

/** Eski sürümlerin kayıtlarını (x/y/en/boy mobilya, adlı duvarlar) yeni biçime çevirir. */
export function planiNormallestir(plan) {
  plan.oda ||= { en: 400, boy: 350 };
  plan.oda.bicim ||= 'dikdortgen';
  plan.mobilyalar ||= [];
  plan.acikliklar ||= [];
  plan.olculer ||= [];
  for (const m of plan.mobilyalar) {
    if (m.w !== undefined) continue;
    const yatay = (m.aci || 0) % 180 === 0;
    m.w = yatay ? m.en : m.boy;
    m.d = yatay ? m.boy : m.en;
    m.cx = m.x + m.en / 2;
    m.cy = m.y + m.boy / 2;
    m.aci ||= 0;
    delete m.x; delete m.y; delete m.en; delete m.boy;
  }
  for (const a of plan.acikliklar) {
    if (typeof a.duvar !== 'string') continue;
    // Yeni düzende alt ve sol duvarlar ters yönde ölçülür: konum ve kapı menteşesi buna göre çevrilir.
    if (a.duvar === 'alt' || a.duvar === 'sol') {
      const uzunluk = a.duvar === 'alt' ? plan.oda.en : plan.oda.boy;
      a.konum = uzunluk - a.konum - a.genislik;
      a.ters = !a.ters;
    }
    a.duvar = ESKI_DUVARLAR[a.duvar] ?? 0;
  }
  return plan;
}
