// Dipakai acak nama dan battle: semua yang hadir maju sekali dulu sebelum ada yang maju lagi hari itu (hari).
// seluruh = di antara mereka, yang paling jarang maju di semua pertemuan (giliran) pasti lebih dulu, lalu yang total kegiatannya paling sedikit (total).
function pilihGiliran(calon, jumlah, seluruh, terakhir, acak = Math.random) {
  const sisa = [...calon], hasil = [];
  const tersedikit = (a, kunci) => { const n = (c) => c[kunci] || 0, min = Math.min(...a.map(n)); return a.filter((c) => n(c) === min); };
  while (hasil.length < jumlah && sisa.length) {
    let boleh = tersedikit(sisa, 'hari');
    if (boleh.length > 1) boleh = boleh.filter((c) => c.nim !== terakhir);
    if (seluruh) boleh = tersedikit(tersedikit(boleh, 'giliran'), 'total');
    const c = boleh[Math.floor(acak() * boleh.length)];
    hasil.push(c); sisa.splice(sisa.indexOf(c), 1);
  }
  return hasil;
}
// Pasangan battle berikutnya. calon: [{ id, hari, giliran }], temu: { 'a|b': berapa kali bertemu }.
// Yang belum pernah bertemu didahulukan, lalu yang hari ini dan selama ini paling jarang battle, lalu yang total kegiatannya paling sedikit. wajib: id yang harus ikut. kecuali: kunci pasangan yang baru dilewati.
const kunciPasangan = (a, b) => [a, b].sort().join('|');
function pilihPasangan(calon, temu = {}, { wajib, kecuali } = {}, acak = Math.random) {
  let semua = calon.flatMap((a, i) => calon.slice(i + 1).map((b) => ({ dua: [a, b], kunci: kunciPasangan(a.id, b.id) }))).filter((p) => !wajib || p.dua.some((c) => c.id === wajib));
  if (semua.length > 1) semua = semua.filter((p) => p.kunci !== kecuali);
  for (const nilai of [(p) => temu[p.kunci] || 0, (p) => p.dua[0].hari + p.dua[1].hari, (p) => p.dua[0].giliran + p.dua[1].giliran, (p) => (p.dua[0].total || 0) + (p.dua[1].total || 0)]) {
    const min = Math.min(...semua.map(nilai)); semua = semua.filter((p) => nilai(p) === min);
  }
  return semua[Math.floor(acak() * semua.length)] || null;
}
if (typeof module !== 'undefined') module.exports = Object.assign(pilihGiliran, { pilihPasangan });
