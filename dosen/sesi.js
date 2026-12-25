// ---- Kuis dan tiket keluar. Mahasiswa menjawab di HP, layar ini menampilkan jumlah masuk dan hasilnya.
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
  const s = sesiKini, form = !s || (!s.buka && buatBaru), kuis = jenisSesi === 'kuis';
  $('aturSesi').hidden = !form; $('sesiBuka').hidden = form || !s.buka; $('sesiHasil').hidden = form || s.buka;
  if (form) {
    $('judulSesi').textContent = kuis ? 'Kuis' : 'Tiket keluar';
    $('barisKuis').hidden = !kuis; $('barisTiket').hidden = kuis;
    $('pertanyaan').required = !kuis; $('pilihKuis').required = kuis; $('poinTiket').required = !kuis;
    $('pilihKuis').replaceChildren(...daftarKuis.map((k) => el('option', k)));
    $('infoKuis').textContent = daftarKuis.length ? 'Soalnya diisi di sheet KUIS.' : 'Belum ada kuis. Isi dulu sheet KUIS, lalu buka lagi layar ini.';
    return;
  }
  if (s.buka) {
    $('ketSesi').textContent = (s.jenis === 'kuis' ? 'Kuis' : 'Tiket keluar') + ' terbuka, jawab di nxt.fandipres.my.id';
    $('namaSesi').textContent = s.judul;
    $('masukSesi').textContent = s.masuk + ' dari ' + anggota().length + ' sudah menjawab';
    return;
  }
  $('judulHasil').textContent = s.judul; $('ketHasil').textContent = s.masuk + ' jawaban masuk.';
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
  const h = await kirim({ aksi: 'mulaiSesi', token: token(), id: idSesi, kelas, jenis: jenisSesi, judul: kuis ? $('pilihKuis').value : $('pertanyaan').value, poin: kuis ? 0 : Number($('poinTiket').value) });
  b.disabled = false;
  if (h.kode === 'sesi') return habis(h);
  status(h.ok ? '' : h.pesan, !h.ok);
  if (h.ok) { idSesi = crypto.randomUUID(); bukaSesi(jenisSesi); }
};
$('tutupSesi').onclick = async () => {
  if (!confirm('Tutup sekarang? Yang belum mengirim tidak bisa menjawab lagi, dan poin langsung dibagikan.')) return;
  clearTimeout(jedaSesi); mintaSesi++; $('tutupSesi').disabled = true; status('Menutup...');
  const h = await kirim({ aksi: 'tutupSesi', token: token(), id: sesiKini.id });
  $('tutupSesi').disabled = false;
  if (h.kode === 'sesi') return habis(h);
  status(h.ok ? 'Tersimpan.' : h.pesan, !h.ok);
  if (h.ok) { muat(); jenisSesi = sesiKini.jenis; }
  bukaSesi();
};
$('sesiBaru').onclick = () => { buatBaru = true; bukaSesi(); };
