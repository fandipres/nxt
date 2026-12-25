// Peluang tiap orang turun empat kali lipat untuk setiap giliran yang lebih banyak dari yang paling jarang terpilih.
// Orang yang baru saja terpilih tidak langsung terpilih lagi, kecuali tinggal dia sendiri.
function acakAdil(calon, terakhir, acak = Math.random) {
  const boleh = calon.length > 1 ? calon.filter((c) => c.nim !== terakhir) : calon;
  const min = Math.min(...boleh.map((c) => c.giliran));
  const bobot = boleh.map((c) => 4 ** (min - c.giliran));
  let r = acak() * bobot.reduce((a, b) => a + b, 0);
  for (let i = 0; i < boleh.length; i++) if ((r -= bobot[i]) < 0) return boleh[i];
  return boleh.at(-1);
}
if (typeof module !== 'undefined') module.exports = acakAdil;
