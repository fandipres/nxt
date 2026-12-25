// Dipakai acak nama dan battle: semua yang hadir maju sekali dulu sebelum ada yang maju lagi hari itu (hari).
// seluruh = di antara mereka, yang paling jarang maju di semua pertemuan (giliran) pasti lebih dulu.
function pilihGiliran(calon, jumlah, seluruh, terakhir, acak = Math.random) {
  const sisa = [...calon], hasil = [];
  const tersedikit = (a, kunci) => { const min = Math.min(...a.map((c) => c[kunci])); return a.filter((c) => c[kunci] === min); };
  while (hasil.length < jumlah && sisa.length) {
    let boleh = tersedikit(sisa, 'hari');
    if (boleh.length > 1) boleh = boleh.filter((c) => c.nim !== terakhir);
    if (seluruh) boleh = tersedikit(boleh, 'giliran');
    const c = boleh[Math.floor(acak() * boleh.length)];
    hasil.push(c); sisa.splice(sisa.indexOf(c), 1);
  }
  return hasil;
}
if (typeof module !== 'undefined') module.exports = pilihGiliran;
