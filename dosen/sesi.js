// ---- Absen, kuis, dan tiket keluar. Mahasiswa menjawab di HP, layar ini menampilkan jumlah masuk dan hasilnya.
const JUDUL_SESI = { absen: 'Absen', kuis: 'Kuis', tiket: 'Tiket keluar', teman: 'Penilaian presentasi' };
let jenisSesi = 'kuis', jedaSesi, mintaSesi = 0, sesiKini = null, buatBaru = false;
async function bukaSesi(jenis) {
  if (jenis) { jenisSesi = jenis; buatBaru = false; for (const x of ['aturSesi', 'sesiBuka', 'sesiHasil']) $(x).hidden = true; $('sesiMuat').hidden = false; }
  clearTimeout(jedaSesi);
  const minta = ++mintaSesi, h = await kirim({ aksi: 'lihatSesi', token: token(), kelas, jenis: jenisSesi });
  if (minta !== mintaSesi || $('sesi').hidden) return;
  if (h.kode === 'sesi') return habis(h);
  if (!h.ok) { status(h.pesan, true); jedaSesi = setTimeout(bukaSesi, 10000); return; }
  $('sesiMuat').hidden = true;
  sesiKini = h.sesi; gambarSesi(h.kuis);
  if (sesiKini?.buka) jedaSesi = setTimeout(bukaSesi, 5000);
}
function gambarSesi(daftarKuis) {
  const s = sesiKini, form = !s || (!s.buka && buatBaru), kuis = jenisSesi === 'kuis', tiket = jenisSesi === 'tiket';
  $('aturSesi').hidden = !form; $('sesiBuka').hidden = form || !s.buka; $('sesiHasil').hidden = form || s.buka;
  if (form) {
    $('judulSesi').textContent = JUDUL_SESI[jenisSesi];
    $('barisKuis').hidden = !kuis; $('barisTiket').hidden = !tiket; $('barisAbsen').hidden = kuis || tiket;
    $('pertanyaan').required = tiket; $('pilihKuis').required = kuis; $('poinTiket').required = tiket;
    $('pilihKuis').replaceChildren(...daftarKuis.map((k) => el('option', k)));
    $('infoKuis').textContent = daftarKuis.length ? 'Soalnya diisi di sheet KUIS.' : 'Belum ada kuis. Isi dulu sheet KUIS, lalu buka lagi layar ini.';
    return;
  }
  if (s.buka) {
    $('ketSesi').textContent = JUDUL_SESI[s.jenis] + (s.kode ? '. Masukkan kode ini di nxt.fandipres.my.id' : ' terbuka, jawab di nxt.fandipres.my.id');
    $('namaSesi').textContent = s.kode || s.judul; $('namaSesi').classList.toggle('kode', !!s.kode);
    $('masukSesi').textContent = s.masuk + ' dari ' + anggota().length + (s.kode ? ' sudah absen' : ' sudah menjawab');
    $('tutupSesi').textContent = s.kode ? 'Tutup absen' : s.jenis === 'teman' ? 'Tutup penilaian' : 'Tutup dan bagikan poin';
    return;
  }
  $('judulHasil').textContent = s.judul; $('ketHasil').textContent = s.masuk + ' jawaban masuk.'; $('sesiBaru').textContent = s.jenis === 'absen' ? 'Buka lagi' : 'Buat baru';
  if (s.jenis === 'absen') {
    $('ketHasil').textContent = s.masuk + ' mahasiswa mengisi kode. Yang terlambat bisa ditandai hadir di Kehadiran, atau buka absen sekali lagi.';
    return $('daftarHasil').replaceChildren(el('a', 'Periksa kehadiran', { href: '#/orang' }));
  }
  if (s.jenis === 'tiket') {
    const b = el('button', 'Tampilkan jawaban', { className: 'utama', onclick: () => $('daftarHasil').replaceChildren(...s.jawaban.map((t) => el('p', t, { className: 'kartu' }))) });
    return $('daftarHasil').replaceChildren(...(s.jawaban.length ? [b] : []));
  }
  $('daftarHasil').replaceChildren(...s.soal.map((q, i) => {
    const kotak = el('div', undefined, { className: 'kartu' }); kotak.append(el('h2', (i + 1) + '. ' + q.s));
    q.p.forEach((teks, n) => {
      const baris = el('p', 'ABCD'[n] + '. ' + teks, { className: 'capaian' });
      if (n === q.k) baris.append(el('small', 'Jawaban benar', { className: 'status hijau' }));
      baris.append(el('b', q.pilih[n])); kotak.append(baris, el('progress', undefined, { max: s.masuk || 1, value: q.pilih[n], className: n === q.k ? 'benar' : '', ariaLabel: 'Pemilih ' + 'ABCD'[n] }));
    });
    return kotak;
  }));
}
let idSesi = crypto.randomUUID(); // tetap sama sampai berhasil, supaya kirim ulang tidak membuka dua sesi
$('aturSesi').onsubmit = async (e) => {
  e.preventDefault();
  const kuis = jenisSesi === 'kuis', b = $('aturSesi').querySelector('button'); b.disabled = true; status('Membuka...');
  const h = await kirim({ aksi: 'mulaiSesi', token: token(), id: idSesi, kelas, jenis: jenisSesi, judul: kuis ? $('pilihKuis').value : jenisSesi === 'absen' ? 'Absen' : $('pertanyaan').value, poin: jenisSesi === 'tiket' ? Number($('poinTiket').value) : 0 });
  b.disabled = false;
  if (h.kode === 'sesi') return habis(h);
  status(h.ok ? '' : h.pesan, !h.ok);
  if (h.ok) { idSesi = crypto.randomUUID(); bukaSesi(jenisSesi); }
};
$('tutupSesi').onclick = async () => {
  const { jenis, masuk } = sesiKini;
  if (!confirm(jenis === 'absen' ? (masuk ? 'Tutup absen? Yang belum mengisi dan tidak izin ditandai tidak hadir.' : 'Tutup absen? Belum ada yang mengisi, jadi kehadiran tidak diubah.')
    : 'Tutup sekarang? Yang belum mengirim tidak bisa menjawab lagi' + (jenis === 'teman' ? '.' : ', dan poin langsung dibagikan.'))) return;
  clearTimeout(jedaSesi); mintaSesi++; $('tutupSesi').disabled = true; status('Menutup...');
  const h = await kirim({ aksi: 'tutupSesi', token: token(), id: sesiKini.id });
  $('tutupSesi').disabled = false;
  if (h.kode === 'sesi') return habis(h);
  status(h.ok ? 'Tersimpan.' : h.pesan, !h.ok);
  if (h.ok) { muat(); if (jenis !== 'teman') jenisSesi = jenis; }
  bukaSesi();
};
$('sesiBaru').onclick = () => { buatBaru = true; bukaSesi(); };
