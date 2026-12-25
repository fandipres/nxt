function bersihPanggung(teks) {
  sekarang = null; $('terpilih').textContent = teks; $('hasil').hidden = true; $('mulai').hidden = false; $('panggung').className = 'panggung biru';
}
async function kocok(tempat, calon) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  for (let jeda = 50; jeda < 380; jeda *= 1.13) { for (const t of tempat) t.textContent = calon[Math.floor(Math.random() * calon.length)].nama; await tunggu(jeda); }
}
$('mulai').onclick = async () => {
  const calon = hadir();
  if (!calon.length) return bersihPanggung('Tidak ada nama tersisa');
  const pilihan = acakAdil(calon.map((m) => ({ ...m, giliran: m.catatan.giliran })), terakhir);
  mengacak = true; $('mulai').hidden = true; $('kelas').disabled = true; $('panggung').className = 'panggung biru';
  $('terpilih').setAttribute('aria-live', 'off');
  await kocok([$('terpilih')], calon);
  $('terpilih').setAttribute('aria-live', 'polite');
  $('terpilih').textContent = pilihan.nama;
  sekarang = pilihan; terakhir = pilihan.nim;
  $('panggung').className = 'panggung langit jadi'; $('hasil').hidden = false; $('kelas').disabled = !!battle; mengacak = false;
};
$('hasil').onclick = (e) => {
  const b = e.target.closest('button');
  if (!b || !sekarang) return;
  if (b.id === 'absen') { ubahAbsen(sekarang.nim); return bersihPanggung('Siapa berikutnya?'); }
  const s = sekarang, poin = Number(b.dataset.poin);
  bersihPanggung(poin ? s.nama + ' +' + poin : 'Siapa berikutnya?');
  catat([s.nim], 'giliran', poin, b.dataset.alasan);
};
$('hadirkan').onclick = () => { location.hash = '#/orang'; };
