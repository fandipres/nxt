// Halaman Kelola. Sesinya di sessionStorage, jadi hilang saat tab ditutup, dan berbeda dari sesi halaman kelas.
const KUNCI = 'nxt_token_kelola', MENU = ['izin', 'perbaikan', 'nilai', 'tim', 'aktif', 'penilaian', 'tanya', 'rekap'];
let data, kelas, layar = 'izin', tabel = null;
const tampil = (id) => { for (const s of ['masuk', 'isi', 'memuat']) $(s).hidden = s !== id; };
const status = (t, galat) => { $('status').textContent = t; $('status').className = galat ? 'galat' : ''; if (t === 'Tersimpan.') setTimeout(() => { if ($('status').textContent === t) $('status').textContent = ''; }, 3000); };
const habis = (h) => { sessionStorage.removeItem(KUNCI); data = null; $('pesan').textContent = h.pesan; tampil('masuk'); };
const berubah = () => [...document.querySelectorAll('#barisIsian input')].filter((i) => i.value.trim() !== i.dataset.awal);
const bolehPindah = () => !berubah().length || confirm('Ada isian yang belum disimpan. Tinggalkan?');

async function minta(d) {
  const h = await kirim({ ...d, token: sessionStorage.getItem(KUNCI) });
  if (h.kode === 'sesi') habis(h); else if (!h.ok) status(h.pesan, true);
  return h;
}
async function muat() {
  if (!sessionStorage.getItem(KUNCI)) return tampil('masuk');
  if (!data) tampil('memuat');
  const h = await minta({ aksi: 'kelola' });
  if (!h.ok) { if (h.kode !== 'sesi' && !data) { $('pesan').textContent = h.pesan; tampil('masuk'); } return; }
  data = h; matkul = h.matkul || {}; $('lembar').href = h.url;
  const semua = [...new Set(data.mahasiswa.map((m) => m.kelas))].sort();
  if (!semua.includes(kelas)) kelas = semua[0];
  $('kelas').replaceChildren(...semua.map((k) => el('option', labelKelas(k), { value: k, selected: k === kelas })));
  tampil('isi'); gambar();
}
function gambar() {
  layar = MENU.find((m) => '#/' + m === location.hash) || 'izin';
  for (const s of MENU) if ($(s)) $(s).hidden = s !== layar;
  $('isian').hidden = layar !== 'nilai' && layar !== 'tim';
  document.querySelectorAll('[data-menu]').forEach((a, n) => { if (MENU[n] === layar) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  $('barisIsian').replaceChildren();
  if (layar === 'izin') gambarIzin();
  if (layar === 'nilai' || layar === 'tim') gambarIsian();
  if (layar === 'perbaikan') gambarPerbaikan();
  if (layar === 'aktif') gambarAktif();
  if (layar === 'penilaian') gambarPenilaian();
  clearTimeout(jedaTanya); if (layar === 'tanya') { gambarTanya(); segarkanTanya(); }
}
const kosong = (teks) => [el('p', teks, { className: 'kartu' })];

// ---- Perbaikan Sub-CPMK
function gambarPerbaikan() {
  const urut = ['Menunggu', 'Disetujui'], daftar = data.perbaikan.filter((p) => p.kelas === kelas).sort((a, b) => (urut.indexOf(b.status) >= 0) - (urut.indexOf(a.status) >= 0) || urut.indexOf(a.status) - urut.indexOf(b.status));
  $('daftarPerbaikan').replaceChildren(...(daftar.length ? daftar.map((p) => {
    const kotak = el('form', undefined, { className: 'kartu' }), atas = el('div', undefined, { className: 'capaian' }), tombol = el('div', undefined, { className: 'deret kiri' });
    atas.append(el('h2', p.nama), el('b', p.status, { className: 'status ' + ({ Selesai: 'biru' }[p.status] || WARNA_STATUS[p.status] || '') }));
    kotak.append(atas, el('p', p.cpmk + ', ' + p.sub + ': ' + angka(p.awal) + ' (batas ' + angka(data.batas) + '), diajukan ' + tanggal(p.waktu)), el('p', p.alasan));
    const putus = async (d, b) => { b.disabled = true; const h = await minta({ aksi: 'putusPerbaikan', id: p.id, ...d }); b.disabled = false; if (h.ok) { data.perbaikan = h.perbaikan; status('Tersimpan.'); gambarPerbaikan(); } };
    if (p.status === 'Menunggu' || p.status === 'Ditolak') {
      const t = el('textarea', p.tindak, { id: 't' + p.id, maxLength: 500, placeholder: 'Misalnya: kerjakan ulang soal nomor 2, kumpulkan di Teams paling lambat Jumat.' });
      kotak.append(el('label', 'Tindak lanjut untuk mahasiswa', { htmlFor: t.id }), t);
      tombol.append(el('button', 'Setujui', { type: 'button', className: 'garis', onclick: (e) => putus({ status: 'Disetujui', tindak: t.value }, e.target) }));
      if (p.status === 'Menunggu') tombol.append(el('button', 'Tolak', { type: 'button', className: 'garis', onclick: (e) => putus({ status: 'Ditolak', tindak: t.value }, e.target) }));
    } else {
      const n = el('input', undefined, { id: 'n' + p.id, type: 'number', min: 0, max: 100, step: 'any', value: p.hasil ?? '', required: true }), b = el('button', 'Simpan nilai perbaikan', { className: 'garis' });
      kotak.append(el('p', 'Tindak lanjut: ' + p.tindak), el('label', 'Nilai setelah perbaikan', { htmlFor: n.id }), n); tombol.append(b);
      kotak.onsubmit = async (e) => {
        e.preventDefault();
        const hasil = Number(n.value), baru = Math.min(hasil, data.maks), lain = [...new Set(p.asesmen.flatMap((a) => a.lain))];
        if (!confirm(baru > p.awal
          ? 'Nilai ' + p.nama + ' ditimpa menjadi ' + angka(baru) + ':\n' + p.asesmen.map((a) => a.nama + ' (sekarang ' + (a.nilai === '' ? 'kosong' : angka(a.nilai)) + ')').join('\n') + (lain.length ? '\n\nPERIKSA: asesmen ini juga dipakai ' + lain.join(', ') + ', jadi capaiannya ikut berubah.' : '')
          : 'Hasilnya tidak lebih tinggi dari nilai awal (' + angka(p.awal) + '), jadi nilai asesmennya memakai nilai yang lama.')) return;
        await putus({ status: 'Selesai', hasil }, b);
        const segar = await minta({ aksi: 'kelola' }); if (segar.ok) data = segar;
      };
    }
    kotak.addEventListener('submit', (e) => e.preventDefault());
    kotak.append(tombol); return kotak;
  }) : kosong('Belum ada pengajuan perbaikan di kelas ini.')));
}

// ---- Keaktifan selama semester. Yang perlu perhatian tampil paling atas.
const BATAS_HADIR = .75;
let tabelAktif = [];
function gambarAktif() {
  const isi = data.mahasiswa.filter((m) => m.kelas === kelas).map((m) => {
    const a = m.aktif, tanda = [a.pertemuan && a.hadir / a.pertemuan < BATAS_HADIR && 'Hadir di bawah 75%', !a.maju && 'Belum pernah maju'].filter(Boolean);
    const p = prediksi(data.nilai.filter((n) => n.nim === m.nim && n.kelas === kelas).map((n) => ({ bobot: n.bobot, nilai: n.nilai === '' ? null : Number(n.nilai) })));
    return { tanda, baris: [m.nim, m.nama, tanda.join(', '), a.hadir, a.izin, a.alpa, a.maju, a.battle, a.presentasi, a.kuis, a.poin, p ? Math.round(p.kira * 100) / 100 : ''] };
  }).sort((a, b) => b.tanda.length - a.tanda.length || String(a.baris[1]).localeCompare(b.baris[1]));
  const n = data.mahasiswa.find((m) => m.kelas === kelas)?.aktif.pertemuan || 0;
  $('ketAktif').textContent = 'Dari ' + n + ' pertemuan yang tercatat. Prediksi nilai memakai rata-rata asesmen yang sudah dinilai, belum termasuk bonus poin.';
  tabelAktif = [['NIM', 'Nama', 'Perlu perhatian', 'Hadir', 'Izin', 'Tidak hadir', 'Maju', 'Battle', 'Presentasi', 'Kuis', 'Poin', 'Prediksi nilai'], ...isi.map((x) => x.baris)];
  $('tabelAktif').replaceChildren(buatTabel(tabelAktif));
}
$('unduhAktif').onclick = () => unduhCsv(tabelAktif, 'keaktifan-' + kelas + '.csv');

function gambarPenilaian() {
  const daftar = data.penilaian.filter((p) => p.kelas === kelas);
  $('daftarPenilaian').replaceChildren(...(daftar.length ? daftar.map((p) => {
    const kotak = el('div', undefined, { className: 'kartu' }); kotak.append(el('h2', p.judul), el('p', tanggal(p.waktu) + ', ' + p.orang + ' penilai' + (p.buka ? ', masih terbuka' : ''), { className: 'redup' }));
    if (p.orang) for (const r of p.rata) { const x = el('p', r.aspek, { className: 'capaian' }); x.append(el('b', angka(r.nilai) + ' dari 5')); kotak.append(x); }
    if (p.komentar.length) { const ul = el('ul', undefined, { className: 'baris' }); ul.append(...p.komentar.map((k) => el('li', k))); kotak.append(ul); }
    return kotak;
  }) : kosong('Belum ada penilaian. Buka dari Aktivitas > Presentasi di halaman kelas.')));
}

// ---- Pertanyaan anonim
let jedaTanya;
function gambarTanya() {
  const urut = ['Tampil', 'Baru', 'Selesai'], daftar = data.tanya.filter((t) => t.kelas === kelas).sort((a, b) => urut.indexOf(a.status) - urut.indexOf(b.status));
  $('daftarTanya').replaceChildren(...(daftar.length ? daftar.map((t) => {
    const kotak = el('div', undefined, { className: 'kartu' }), tombol = el('div', undefined, { className: 'deret kiri' });
    kotak.append(el('p', t.isi), el('p', tanggal(t.waktu) + ', ' + ({ Tampil: 'sedang tampil', Baru: 'belum dibahas', Selesai: 'selesai' }[t.status] || t.status), { className: 'redup' }));
    for (const [teks, s] of [['Tampilkan', 'Tampil'], ['Selesai', 'Selesai']]) if (t.status !== s) tombol.append(el('button', teks, { className: 'garis', onclick: async (e) => {
      e.target.disabled = true; const h = await minta({ aksi: 'putusTanya', id: t.id, status: s }); e.target.disabled = false;
      if (h.ok) { data.tanya = h.tanya; gambarTanya(); }
    } }));
    kotak.append(tombol); return kotak;
  }) : kosong('Belum ada pertanyaan di kelas ini.')));
}
async function segarkanTanya() {
  const h = await kirim({ aksi: 'daftarTanya', token: sessionStorage.getItem(KUNCI) });
  if (layar !== 'tanya' || !data) return;
  if (h.kode === 'sesi') return habis(h);
  if (h.ok && JSON.stringify(h.tanya) !== JSON.stringify(data.tanya)) { data.tanya = h.tanya; gambarTanya(); }
  clearTimeout(jedaTanya); jedaTanya = setTimeout(segarkanTanya, 10000);
}
const WARNA_STATUS = { Disetujui: 'hijau', Ditolak: 'merah', Menunggu: 'krem' };
function gambarIzin() {
  const daftar = data.izin.filter((z) => z.kelas === kelas).sort((a, b) => (b.status === 'Menunggu') - (a.status === 'Menunggu'));
  $('daftarIzin').replaceChildren(...(daftar.length ? daftar.map((z) => {
    const kotak = el('div', undefined, { className: 'kartu' }), atas = el('div', undefined, { className: 'capaian' }), tombol = el('div', undefined, { className: 'deret kiri' });
    atas.append(el('h2', z.nama), el('b', z.status, { className: 'status ' + (WARNA_STATUS[z.status] || '') }));
    for (const [teks, s] of [['Setujui', 'Disetujui'], ['Tolak', 'Ditolak']]) if (z.status !== s) tombol.append(el('button', teks, { className: 'garis', onclick: async (e) => {
      e.target.disabled = true;
      const h = await minta({ aksi: 'putusIzin', id: z.id, status: s });
      e.target.disabled = false;
      if (h.ok) { z.status = s; status('Tersimpan.'); gambarIzin(); }
    } }));
    kotak.append(atas, el('p', tanggal(z.tanggal) + ', ' + z.jenis + ', NIM ' + z.nim), el('p', z.alasan), tombol);
    return kotak;
  }) : [el('p', 'Belum ada pengajuan izin di kelas ini.', { className: 'kartu' })]));
}

// ---- Nilai dan tim memakai isian yang sama
function gambarIsian() {
  const nilai = layar === 'nilai', milik = data.nilai.filter((n) => n.kelas === kelas), komponen = [...new Map(milik.map((n) => [n.komponen, n.bobot]))];
  $('judulIsian').textContent = nilai ? 'Nilai' : 'Tim';
  $('komponen').hidden = !nilai || !komponen.length; $('acakTim').hidden = nilai;
  const pilih = $('komponen').value;
  $('komponen').replaceChildren(...komponen.map(([k, b]) => el('option', k + ' (' + angka(b) + '%)', { value: k, selected: k === pilih })));
  $('ketIsian').textContent = nilai ? (komponen.length ? 'Isi 0 sampai 100. Kosong berarti belum dinilai. Satu kolom dari Excel bisa ditempel langsung, urutannya mengikuti daftar ini.' : 'Belum ada asesmen di kelas ini. Atur lewat menu Nxt. nomor 7 di spreadsheet.') : 'Nama tim yang sama berarti satu tim. Kosong berarti belum punya tim.';
  const k = $('komponen').value, orang = data.mahasiswa.filter((m) => m.kelas === kelas);
  $('formIsian').hidden = nilai && !komponen.length;
  $('barisIsian').replaceChildren(...orang.map((m) => {
    const baris = nilai ? milik.find((n) => n.nim === m.nim && n.komponen === k) : m, awal = String((nilai ? baris?.nilai : m.tim) ?? '').replace('.', nilai ? ',' : '.');
    const label = el('label', undefined, { className: 'isian' }), nama = el('span', m.nama); nama.append(el('small', m.nim));
    const input = el('input', undefined, { value: awal, inputMode: nilai ? 'decimal' : 'text', maxLength: 40, disabled: !baris, placeholder: baris ? '' : 'Belum ada baris', autocomplete: 'off' });
    input.dataset.awal = awal; input.dataset.nim = m.nim; label.append(nama, input); return label;
  }));
}
$('acakTim').onsubmit = (e) => {
  e.preventDefault();
  const nama = [...new Set($('namaTim').value.split(',').map((x) => x.trim().slice(0, 40)).filter(Boolean))], semua = [...document.querySelectorAll('#barisIsian input')];
  if (nama.length < 2) return status('Tulis minimal 2 nama tim.', true);
  if (semua.some((i) => i.value.trim()) && !confirm('Tim yang sudah terisi akan diganti. Lanjutkan?')) return;
  acakUrut(semua).forEach((i, n) => { i.value = nama[n % nama.length]; });
  status('Sudah dibagi. Periksa dulu, lalu simpan.');
};
$('barisIsian').onpaste = (e) => {
  const teks = e.clipboardData.getData('text').replace(/\r/g, '').replace(/\n$/, '').split('\n');
  if (teks.length < 2) return;
  e.preventDefault();
  const semua = [...document.querySelectorAll('#barisIsian input')], mulai = semua.indexOf(e.target);
  teks.forEach((t, i) => { const x = semua[mulai + i]; if (x && !x.disabled) x.value = t.split('\t')[0].trim(); });
  status(teks.length + ' baris ditempel. Periksa dulu, lalu simpan.');
};
$('barisIsian').oninput = (e) => e.target.setCustomValidity('');
$('formIsian').onsubmit = async (e) => {
  e.preventDefault();
  const nilai = layar === 'nilai', ubah = berubah(), isi = [];
  if (!ubah.length) return status('Tidak ada yang berubah.');
  for (const i of ubah) {
    const t = i.value.trim(), n = nilai && t ? Number(t.replace(',', '.')) : t;
    if (nilai && t && !(n >= 0 && n <= 100)) { i.setCustomValidity('Isi angka 0 sampai 100.'); return i.reportValidity(); }
    isi.push({ nim: i.dataset.nim, isi: n });
  }
  const b = $('formIsian').querySelector('button'); b.disabled = true; status('Menyimpan...');
  const h = await minta({ aksi: 'simpanIsian', jenis: layar, kelas, komponen: $('komponen').value, isi });
  b.disabled = false;
  if (!h.ok) return;
  for (const i of ubah) i.dataset.awal = i.value.trim();
  status('Tersimpan.');
  const baru = await minta({ aksi: 'kelola' }); if (baru.ok) data = baru;
};
addEventListener('beforeunload', (e) => { if (berubah().length) e.preventDefault(); });

// ---- Rekap
$('buatRekap').onclick = async () => {
  $('buatRekap').disabled = true; status('Menghitung...');
  const h = await minta({ aksi: 'rekap' });
  $('buatRekap').disabled = false;
  if (!h.ok) return;
  status(''); tabel = h.tabel;
  $('ketRekap').textContent = h.baris + ' baris. Nilai belum lengkap: ' + h.belum + '.' + (h.asing ? ' Periksa: ' + h.asing + ' baris di sheet NILAI tidak cocok dengan daftar mahasiswa.' : '');
  $('tabelRekap').replaceChildren(buatTabel(tabel)); $('unduh').hidden = false;
};
$('unduh').onclick = () => unduhCsv(tabel, 'rekap-nxt.csv');
function buatTabel(isi) {
  const t = el('table'), kepala = el('thead'), badan = el('tbody');
  isi.forEach((r, i) => { const tr = el('tr'); tr.append(...r.map((x) => el(i ? 'td' : 'th', typeof x === 'number' ? angka(x) : x))); (i ? badan : kepala).append(tr); });
  t.append(kepala, badan); return t;
}
function unduhCsv(tabel, nama) {
  // Excel berbahasa Indonesia memakai titik koma sebagai pemisah dan koma untuk desimal.
  const koma = (1.1).toLocaleString().includes(','), pisah = koma ? ';' : ',';
  const sel = (x) => (typeof x === 'number' ? (koma ? String(x).replace('.', ',') : String(x)) : '"' + String(x).replace(/"/g, '""') + '"');
  const url = URL.createObjectURL(new Blob(['\ufeff' + tabel.map((r) => r.map(sel).join(pisah)).join('\r\n')], { type: 'text/csv' }));
  el('a', undefined, { href: url, download: nama }).click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
}

let alamat = location.hash;
addEventListener('hashchange', () => {
  if (location.hash === alamat) return;
  if (!bolehPindah()) return history.replaceState(null, '', alamat || '#/izin');
  alamat = location.hash; if (data) gambar();
});
$('kelas').onchange = () => { if (!bolehPindah()) { $('kelas').value = kelas; return; } kelas = $('kelas').value; gambar(); };
let komponenLama;
$('komponen').onfocus = () => { komponenLama = $('komponen').value; };
$('komponen').onchange = () => { if (!bolehPindah()) { $('komponen').value = komponenLama; return; } komponenLama = $('komponen').value; gambarIsian(); };
$('form').onsubmit = async (e) => {
  e.preventDefault();
  const b = $('form').querySelector('button'); b.disabled = true; $('pesan').textContent = 'Memeriksa...';
  const h = await kirim({ aksi: 'loginDosen', sandi: $('sandi').value, kelola: true });
  b.disabled = false; $('sandi').value = ''; $('pesan').textContent = h.ok ? '' : h.pesan;
  if (h.ok) { sessionStorage.setItem(KUNCI, h.token); muat(); }
};
$('keluar').onclick = () => {
  if (!bolehPindah()) return;
  kirim({ aksi: 'keluar', token: sessionStorage.getItem(KUNCI) }); sessionStorage.removeItem(KUNCI);
  data = null; tabel = null; clearTimeout(jedaTanya); for (const x of ['daftarPerbaikan', 'tabelAktif', 'daftarPenilaian', 'daftarTanya']) $(x).replaceChildren(); $('tabelRekap').replaceChildren(); $('daftarIzin').replaceChildren(); $('barisIsian').replaceChildren(); $('unduh').hidden = true; tampil('masuk');
};
muat();
