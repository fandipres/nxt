// ---- Alur satu pertemuan: mulai, jalankan aktivitas, akhiri. Poin hanya bisa diberikan selama pertemuan berjalan.
const BUTUH_PERTEMUAN = ['poin', 'acak', 'battle', 'presentasi', 'kuis'];
const hariWib = () => new Date(Date.now() + 7 * 36e5).toISOString().slice(0, 10);
const pertemuanKini = () => (data?.pertemuan || []).find((p) => p.kelas === kelas && p.tanggal === hariWib());
const berjalan = () => { const p = pertemuanKini(); return !!p?.mulai && !p.selesai; };

let isianMulai = '';
function gambarMulai() {
  const p = pertemuanKini(), jalan = berjalan(), kunci = kelas + JSON.stringify(p || '');
  $('mulaiPertemuan').hidden = jalan; $('jalanPertemuan').hidden = !jalan;
  if (jalan) $('ketJalan').textContent = 'Pertemuan ' + p.ke + (p.topik ? ': ' + p.topik : '') + '. Mulai pukul ' + p.mulai + '.';
  if (kunci === isianMulai) return; // yang sedang diketik tidak tertimpa saat data disegarkan
  isianMulai = kunci;
  $('ketMulai').textContent = p?.selesai ? 'Pertemuan hari ini diakhiri pukul ' + p.selesai + '.' : 'Isi topik, lalu mulai.';
  $('nomorPertemuan').value = p?.ke || Math.max(0, ...data.pertemuan.filter((x) => x.kelas === kelas).map((x) => Number(x.ke) || 0)) + 1;
  $('topikPertemuan').value = p?.topik || '';
  $('mulaiPertemuan').querySelector('button').textContent = p?.selesai ? 'Lanjutkan pertemuan' : 'Mulai pertemuan';
}
async function ubahPertemuan(b, d) {
  b.disabled = true; status('Menyimpan...');
  const h = await kirim({ token: token(), kelas, ...d });
  b.disabled = false;
  if (h.kode === 'sesi') return habis(h);
  status(h.ok ? 'Tersimpan.' : h.pesan, !h.ok);
  if (h.ok) { data.pertemuan = h.pertemuan; gambar(); $('pilihPertemuan').value = hariWib(); }
}
$('mulaiPertemuan').onsubmit = (e) => {
  e.preventDefault();
  ubahPertemuan(e.target.querySelector('button'), { aksi: 'mulaiPertemuan', ke: Number($('nomorPertemuan').value), topik: $('topikPertemuan').value });
};
$('akhiriPertemuan').onclick = (e) => {
  if (battle) return status('Battle masih berjalan. Selesaikan dulu.', true);
  if (confirm('Akhiri pertemuan ini? Setelah itu poin tidak bisa diberikan, kecuali pertemuannya dilanjutkan.')) ubahPertemuan(e.target, { aksi: 'akhiriPertemuan' });
};
