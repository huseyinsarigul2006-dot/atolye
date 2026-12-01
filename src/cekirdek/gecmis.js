// Geri al / yinele geçmişi. Araç, durumunun bir anlık görüntüsünü (al) ve geri yüklemeyi (yukle) verir.
// Görüntüler metin olarak saklanır; büyük ve değişmeyen parçalar (ör. DWG altlığı) `ek` ile başvuru olarak tutulur.

export function gecmisOlustur({ al, yukle, degisti = () => {}, sinir = 100, gecikme = 400 }) {
  let geri = [];
  let ileri = [];
  let son = al();
  let zamanlayici = null;

  const ayni = (a, b) => a.metin === b.metin && a.ek === b.ek;

  /** Şimdiki durum öncekinden farklıysa geçmişe ekler. */
  function kaydet() {
    clearTimeout(zamanlayici);
    zamanlayici = null;
    const simdi = al();
    if (ayni(simdi, son)) return;
    geri.push(son);
    if (geri.length > sinir) geri.shift();
    ileri = [];
    son = simdi;
    degisti();
  }

  /** Yazarken her tuşta değil, kısa bir duraksamadan sonra kaydeder. */
  function isaretle() {
    clearTimeout(zamanlayici);
    zamanlayici = setTimeout(kaydet, gecikme);
  }

  function adim(kaynak, hedef) {
    kaydet(); // bekleyen değişiklik varsa önce onu geçmişe al
    if (!kaynak.length) return false;
    hedef.push(son);
    son = kaynak.pop();
    yukle(son);
    degisti();
    return true;
  }

  return {
    kaydet,
    isaretle,
    geriAl: () => adim(geri, ileri),
    yinele: () => adim(ileri, geri),
    sifirla() {
      clearTimeout(zamanlayici);
      geri = [];
      ileri = [];
      son = al();
      degisti();
    },
    get geriVar() { return geri.length > 0 || zamanlayici !== null; },
    get ileriVar() { return ileri.length > 0; },
  };
}

export const GERI_SIMGE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/></svg>';
export const ILERI_SIMGE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 14 5-5-5-5"/><path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13"/></svg>';

/** Ctrl+Z / Ctrl+Y / Ctrl+Shift+Z kısayolları; işlendiyse true döner. */
export function gecmisKisayolu(o, gecmis) {
  if (!(o.ctrlKey || o.metaKey) || o.altKey) return false;
  const tus = o.key.toLowerCase();
  if (tus === 'z' && !o.shiftKey) gecmis.geriAl();
  else if (tus === 'y' || (tus === 'z' && o.shiftKey)) gecmis.yinele();
  else return false;
  o.preventDefault();
  return true;
}
