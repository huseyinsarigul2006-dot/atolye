// Araçlar arası haberleşme. Alıcı araç henüz açılmamışsa ileti bekletilir ve
// araç ilk açıldığında (dinle çağrıldığında) teslim edilir.
const dinleyiciler = new Map();
const bekleyenler = new Map();

export function gonder(ad, veri) {
  const dinleyici = dinleyiciler.get(ad);
  if (dinleyici) return dinleyici(veri);
  if (!bekleyenler.has(ad)) bekleyenler.set(ad, []);
  bekleyenler.get(ad).push(veri);
  return undefined;
}

export function dinle(ad, islev) {
  dinleyiciler.set(ad, islev);
  const bekleyen = bekleyenler.get(ad) || [];
  bekleyenler.delete(ad);
  for (const veri of bekleyen) islev(veri);
}
