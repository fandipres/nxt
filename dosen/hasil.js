function urutkan(daftar) {
  const urut = daftar.filter((m) => m.poin).sort((a, b) => b.poin - a.poin || String(a.nama).localeCompare(b.nama));
  urut.forEach((r, i) => { r.posisi = i && urut[i - 1].poin === r.poin ? urut[i - 1].posisi : i + 1; });
  return urut;
}
function gambarUrutan() {
  const urut = urutkan(anggota().map((m) => ({ nama: m.nama, poin: m.catatan.poin })));
  $('tigaBesar').replaceChildren(urut.length ? daftarPeringkat(urut.slice(0, 3)) : el('p', 'Belum ada poin. Siapa yang pertama?', { className: 'sedang' }));
  // Tim memakai rata-rata per anggota, sama dengan peringkatTim_ di server.
  const tim = document.querySelector('[name=papan]:checked').value === 'tim', isi = tim ? urutkan(timTetap(anggota()).map((t) => ({ nama: t.nama, poin: Math.round(t.anggota.reduce((n, m) => n + m.catatan.poin, 0) / t.anggota.length * 10) / 10 }))) : urut;
  $('ketPapan').hidden = !tim;
  $('papan').replaceChildren(isi.length ? daftarPeringkat(isi.slice(0, 10)) : el('p', tim ? 'Belum ada tim yang mendapat poin.' : 'Belum ada yang mendapat poin.', { className: 'sedang' }));
}
document.querySelectorAll('[name=papan]').forEach((r) => { r.onchange = gambarUrutan; });

// ---- Pertemuan: data satu tanggal, diambil saat dipilih
function gambarPilihan() {
  const lama = $('pilihPertemuan').value, daftar = (data.pertemuan || []).filter((p) => p.kelas === kelas);
  $('pilihPertemuan').replaceChildren(...daftar.map((p) => el('option', (p.ke ? 'Pertemuan ' + p.ke + ', ' : '') + tanggal(p.tanggal) + (p.topik ? ': ' + p.topik : ''), { value: p.tanggal, selected: p.tanggal === lama })));
  $('pilihPertemuan').hidden = !daftar.length;
}
let mintaPertemuan = 0;
async function bukaPertemuan() {
  const minta = ++mintaPertemuan, tgl = $('pilihPertemuan').value;
  $('isiPertemuan').hidden = true;
  if (!data || !tgl) return $('ketPertemuan').textContent = 'Belum ada pertemuan. Mulai dari Beranda.';
  $('ketPertemuan').textContent = 'Memuat...';
  const h = await kirim({ aksi: 'pertemuan', token: token(), kelas, tanggal: tgl });
  if (minta !== mintaPertemuan) return; // sudah memilih yang lain
  if (h.kode === 'sesi') return habis(h);
  const p = data.pertemuan.find((x) => x.kelas === kelas && x.tanggal === tgl);
  $('ketPertemuan').textContent = h.ok ? [new Date(tgl).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }), p && (jamPertemuan(p) || 'jam tidak tercatat')].filter(Boolean).join(', ') + '.' + (p?.topik ? ' Topik: ' + p.topik + '.' : '') : h.pesan;
  if (!h.ok) return;
  const total = new Map();
  for (const r of h.riwayat) total.set(r.nim, { nama: r.nama, poin: (total.get(r.nim)?.poin || 0) + r.poin });
  const urut = urutkan([...total.values()]), catatan = h.riwayat.filter((r) => !['battle', 'presentasi'].includes(r.jenis) || r.poin);
  $('papanPertemuan').replaceChildren(urut.length ? daftarPeringkat(urut.slice(0, 10)) : el('p', 'Tidak ada poin di pertemuan ini.'));
  $('hadirPertemuan').textContent = 'Tidak hadir: ' + (h.tidakHadir.join(', ') || 'tidak ada') + '. Izin: ' + (h.izin.join(', ') || 'tidak ada') + '.';
  $('riwayatPertemuan').replaceChildren(...(catatan.length ? catatan.map((r) => barisCatatan(r, () => { muat(); bukaPertemuan(); })) : [el('li', 'Belum ada catatan.')]));
  $('isiPertemuan').hidden = false;
}
$('pilihPertemuan').onchange = bukaPertemuan;
