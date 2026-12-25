// Prediksi nilai akhir satu kelas. nilai: [{ bobot, nilai }], nilai null = belum dinilai. Rumusnya sama dengan rekap di Code.gs.
// kira = kalau asesmen yang tersisa bernilai `andai` (bawaan: rata-rata sejauh ini). rendah dan tinggi = kalau semuanya 0 atau 100.
function prediksi(nilai, bonus = 0, andai) {
  const ada = nilai.filter((n) => n.nilai !== null), jumlah = (a, fn) => a.reduce((t, n) => t + fn(n), 0);
  const dinilai = jumlah(ada, (n) => n.bobot), total = jumlah(nilai, (n) => n.bobot), didapat = jumlah(ada, (n) => n.nilai * n.bobot);
  if (!(dinilai > 0)) return null;
  const akhir = (sisa) => { const x = (didapat + sisa * (total - dinilai)) / total; return Math.max(x, Math.min(100, x + bonus)); };
  return { kira: akhir(andai ?? didapat / dinilai), rendah: akhir(0), tinggi: akhir(100), sisa: total - dinilai };
}
if (typeof module !== 'undefined') module.exports = prediksi;
