// Perkiraan nilai akhir satu mata kuliah. nilai: [{ bobot, nilai }], nilai null = belum diisi. Pembulatannya sama dengan ROUND(...;0) di Excel dosen.
// kira = kalau yang masih kosong sama dengan rata-rata yang sudah diisi. rendah dan tinggi = kalau yang kosong semuanya 0 atau 100.
function prediksi(nilai, bonus = 0) {
  const ada = nilai.filter((n) => n.nilai !== null), jumlah = (a, fn) => a.reduce((t, n) => t + fn(n), 0);
  const terisi = jumlah(ada, (n) => n.bobot), total = jumlah(nilai, (n) => n.bobot), didapat = jumlah(ada, (n) => n.nilai * n.bobot);
  if (!(terisi > 0)) return null;
  const akhir = (kosong) => { const x = Math.round(Number(((didapat + kosong * (total - terisi)) / total).toFixed(6))); return Math.min(100, x + bonus); };
  return { kira: akhir(didapat / terisi), rendah: akhir(0), tinggi: akhir(100), sisa: ada.length < nilai.length };
}
if (typeof module !== 'undefined') module.exports = prediksi;
