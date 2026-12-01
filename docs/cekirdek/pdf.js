// Tek sayfalık, gerçek kâğıt boyutunda PDF üretir. Sayfa, tuvaldeki görüntünün tamamıdır;
// görüntü sayfaya tam oturtulduğu için tuvaldeki ölçek kâğıtta birebir korunur.
// Çizimler kayıpsız (Flate), fotoğraflar JPEG olarak gömülür. Dış kütüphane kullanmaz.

const kodla = (metin) => new TextEncoder().encode(metin);
const MM_PT = 72 / 25.4;

/** Safari'de tuval alanı ~16,7 milyon pikselle sınırlı; bu sınırın altında kalan en yüksek çözünürlük. */
export function cozunurlukSec(enMm, boyMm, enCok = 300) {
  const sinir = Math.sqrt(15.5e6 / (enMm * boyMm)) * 25.4;
  return Math.max(72, Math.min(enCok, Math.floor(sinir)));
}

async function sikistir(baytlar) {
  const akis = new Blob([baytlar]).stream().pipeThrough(new CompressionStream('deflate'));
  return new Uint8Array(await new Response(akis).arrayBuffer());
}

async function goruntuVerisi(tuval, kayipsiz) {
  if (kayipsiz && typeof CompressionStream === 'function') {
    const { data } = tuval.getContext('2d').getImageData(0, 0, tuval.width, tuval.height);
    const rgb = new Uint8Array(tuval.width * tuval.height * 3);
    for (let i = 0, j = 0; i < data.length; i += 4, j += 3) {
      rgb[j] = data[i]; rgb[j + 1] = data[i + 1]; rgb[j + 2] = data[i + 2];
    }
    return { filtre: 'FlateDecode', baytlar: await sikistir(rgb) };
  }
  const blob = await new Promise((coz) => tuval.toBlob(coz, 'image/jpeg', 0.92));
  return { filtre: 'DCTDecode', baytlar: new Uint8Array(await blob.arrayBuffer()) };
}

/** PDF metin dizesi: Türkçe karakterler için UTF-16BE onaltılık biçim. */
function pdfMetni(metin) {
  let hex = 'FEFF';
  for (const k of String(metin)) {
    const kod = k.codePointAt(0);
    if (kod > 0xffff) continue;
    hex += kod.toString(16).padStart(4, '0').toUpperCase();
  }
  return `<${hex}>`;
}

/**
 * @param {{ tuval: HTMLCanvasElement, enMm: number, boyMm: number, baslik?: string, kayipsiz?: boolean }} secenek
 * @returns {Promise<Uint8Array>}
 */
export async function pdfOlustur({ tuval, enMm, boyMm, baslik = 'Atölye', kayipsiz = false }) {
  const W = (enMm * MM_PT).toFixed(3), H = (boyMm * MM_PT).toFixed(3);
  const goruntu = await goruntuVerisi(tuval, kayipsiz);
  const icerik = kodla(`q ${W} 0 0 ${H} 0 0 cm /Im0 Do Q\n`);

  const parcalar = [];
  const konumlar = [];
  let uzunluk = 0;
  const ekle = (p) => { const b = typeof p === 'string' ? kodla(p) : p; parcalar.push(b); uzunluk += b.length; };
  const nesne = (no, govde, akis) => {
    konumlar[no] = uzunluk;
    ekle(`${no} 0 obj\n${govde}\n`);
    if (akis) { ekle('stream\n'); ekle(akis); ekle('\nendstream\n'); }
    ekle('endobj\n');
  };

  ekle('%PDF-1.4\n');
  ekle(new Uint8Array([0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a]));
  nesne(1, '<< /Type /Catalog /Pages 2 0 R >>');
  nesne(2, '<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
  nesne(3, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>`);
  nesne(4, `<< /Type /XObject /Subtype /Image /Width ${tuval.width} /Height ${tuval.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /${goruntu.filtre} /Length ${goruntu.baytlar.length} >>`, goruntu.baytlar);
  nesne(5, `<< /Length ${icerik.length} >>`, icerik);
  nesne(6, `<< /Title ${pdfMetni(baslik)} /Producer ${pdfMetni('Atölye')} >>`);

  const xref = uzunluk;
  let tablo = 'xref\n0 7\n0000000000 65535 f \n';
  for (let i = 1; i <= 6; i++) tablo += `${String(konumlar[i]).padStart(10, '0')} 00000 n \n`;
  ekle(`${tablo}trailer\n<< /Size 7 /Root 1 0 R /Info 6 0 R >>\nstartxref\n${xref}\n%%EOF\n`);

  const sonuc = new Uint8Array(uzunluk);
  let i = 0;
  for (const p of parcalar) { sonuc.set(p, i); i += p.length; }
  return sonuc;
}

/** Kâğıt ölçüleri (mm, dikey). */
export const KAGITLAR = { A4: [210, 297], A3: [297, 420], A2: [420, 594], A1: [594, 841] };
