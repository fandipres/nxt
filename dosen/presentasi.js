// ---- Presentasi. Urutan disimpan di browser ini per kelas: { jenis, poin, isi: [{ id, selesai, tercatat }] }, selesai = urutan selesainya.
// Selesai = tercatat di POIN dan masuk peringkat. tercatat mencegah poin ganda kalau dosen menekan Kembali satu.
const URUTAN = 'nxt_presentasi';
const semuaUrutan = () => JSON.parse(localStorage.getItem(URUTAN) || '{}');
function simpanUrutan(u) { localStorage.setItem(URUTAN, JSON.stringify({ ...semuaUrutan(), [kelas]: u })); gambarPresentasi(); }
const penyaji = (jenis) => new Map(jenis === 'tim' ? timTetap().map((t) => [t.nama.toLowerCase(), { nama: t.nama, anggota: t.anggota.map((m) => m.nama), nim: t.anggota.map((m) => m.nim) }]) : hadir().map((m) => [m.nim, { nama: m.nama, anggota: [], nim: [m.nim] }]));
// Yang tidak hadir tetap punya tempat di urutan, tetapi baru muncul lagi saat hadir.
function gambarPresentasi() {
  const u = semuaUrutan()[kelas];
  $('aturPresentasi').hidden = !!u; $('jalan').hidden = !u;
  if (!u) return;
  const ada = penyaji(u.jenis), tampilan = u.isi.filter((x) => ada.has(x.id) || x.selesai), sisa = tampilan.filter((x) => !x.selesai), kini = sisa[0], p = kini && ada.get(kini.id);
  const nama = (x) => ada.get(x.id)?.nama || x.nama;
  $('ketPenyaji').textContent = p ? 'Presentasi ke-' + (tampilan.length - sisa.length + 1) + ' dari ' + tampilan.length : '';
  $('penyaji').textContent = p ? p.nama : 'Semua sudah presentasi';
  $('anggotaPenyaji').textContent = p ? p.anggota.join(', ') : '';
  $('selesaiPresentasi').textContent = 'Selesai' + (u.poin && !kini?.tercatat ? ' +' + u.poin : '') + ', lanjut';
  $('selesaiPresentasi').hidden = !p; $('tunda').hidden = sisa.length < 2; $('mundur').hidden = sisa.length === tampilan.length;
  const urut = [...tampilan.filter((x) => x.selesai).sort((a, b) => a.selesai - b.selesai), ...sisa];
  $('daftarPresentasi').replaceChildren(...urut.map((x, i) => {
    const li = el('li', undefined, { className: x === kini ? 'kini' : x.selesai ? 'sudah' : '' });
    if (x === kini) li.setAttribute('aria-current', 'step');
    li.append(el('b', i + 1), el('span', nama(x))); if (x.selesai) li.append(el('small', 'Selesai')); return li;
  }));
  const absenNya = u.isi.length - tampilan.length;
  gambarPenilaian();
  $('ketAntrean').textContent = absenNya ? absenNya + ' lainnya tidak hadir hari ini, dan muncul lagi saat hadir.' : '';
}
// Penilaian teman bisa dimatikan di samping panggung, diingat di browser ini. Kalau mati, presentasinya hanya didaftarkan supaya bisa dinilai dosen di Kelola.
$('pakaiTeman').checked = localStorage.getItem('nxt_teman') !== 'mati';
$('pakaiTeman').onchange = () => { localStorage.setItem('nxt_teman', $('pakaiTeman').checked ? 'nyala' : 'mati'); gambarPenilaian(); };
// x.sesi = Id yang tetap sama kalau dikirim ulang. x.dinilai = sudah terdaftar di server.
async function daftarkanDosen(x, p) {
  const milik = kelas, h = await kirim({ aksi: 'mulaiSesi', token: token(), id: x.sesi, kelas, jenis: 'dosen', judul: p.nama, penyaji: p.nim, poin: 0 });
  if (h.kode === 'sesi') return habis(h);
  if (!h.ok) return status('Belum bisa dinilai di Kelola. ' + h.pesan, true);
  tandaiDinilai(milik, x.id); status(p.nama + ' bisa dinilai di Kelola > Presentasi.');
}
function tandaiDinilai(milik, id) {
  const semua = semuaUrutan(), x = semua[milik]?.isi.find((y) => y.id === id); if (!x) return;
  x.dinilai = true; localStorage.setItem(URUTAN, JSON.stringify(semua)); gambarPresentasi();
}
const barisKini = () => { const u = semuaUrutan()[kelas], ada = u && penyaji(u.jenis); return u?.isi.find((y) => !y.selesai && ada.has(y.id)); };
// ---- Penilaian oleh teman. Di layar hanya jumlah penilai; rata-ratanya dilihat penyaji di HP dan dosen di Kelola.
let penilaian = null, jedaPenilaian, idPenilaian = crypto.randomUUID();
const kiniPenyaji = () => { const x = barisKini(); return x && penyaji(semuaUrutan()[kelas].jenis).get(x.id); };
async function segarkanPenilaian() {
  clearTimeout(jedaPenilaian); penilaian = null; gambarPenilaian();
  if ($('presentasi').hidden || !data || !token()) return;
  const milik = kelas, h = await kirim({ aksi: 'lihatSesi', token: token(), kelas, jenis: 'teman' });
  if (milik !== kelas || $('presentasi').hidden) return;
  if (h.kode === 'sesi') return habis(h);
  penilaian = h.ok && h.sesi?.buka && h.sesi.jenis === 'teman' ? h.sesi : null; gambarPenilaian();
  clearTimeout(jedaPenilaian); if (penilaian) jedaPenilaian = setTimeout(pantauPenilaian, 8000);
}
async function pantauPenilaian() { // seperti segarkan, tetapi tombolnya tidak berkedip
  const lama = penilaian, h = await kirim({ aksi: 'lihatSesi', token: token(), kelas, jenis: 'teman' });
  if (penilaian !== lama || $('presentasi').hidden) return;
  if (h.ok) penilaian = h.sesi?.buka && h.sesi.jenis === 'teman' ? h.sesi : null;
  gambarPenilaian(); if (penilaian) jedaPenilaian = setTimeout(pantauPenilaian, 8000);
}
function gambarPenilaian() {
  const teman = $('pakaiTeman').checked;
  $('nilaiTeman').hidden = !penilaian && (!kiniPenyaji() || (!teman && !!barisKini().dinilai));
  $('nilaiTeman').textContent = penilaian ? 'Tutup penilaian' : teman ? 'Buka penilaian teman' : 'Siapkan nilai dosen';
  $('ketPenilaian').textContent = penilaian ? penilaian.judul + ' sedang dinilai di HP, ' + penilaian.masuk + ' sudah menilai.' : '';
}
async function tutupPenilaian() {
  const { id } = penilaian; clearTimeout(jedaPenilaian);
  const h = await kirim({ aksi: 'tutupSesi', token: token(), id });
  if (h.kode === 'sesi') return habis(h);
  status(h.ok ? 'Tersimpan.' : h.pesan, !h.ok); segarkanPenilaian();
}
$('nilaiTeman').onclick = async () => {
  $('nilaiTeman').disabled = true;
  try {
    if (penilaian) return await tutupPenilaian();
    const p = kiniPenyaji(), { id } = barisKini(), milik = kelas;
    if (!$('pakaiTeman').checked) { ubahUrutan((isi, x) => { x.sesi ??= crypto.randomUUID(); }); return await daftarkanDosen(barisKini(), p); }
    const h = await kirim({ aksi: 'mulaiSesi', token: token(), id: idPenilaian, kelas, jenis: 'teman', judul: p.nama, penyaji: p.nim, poin: 0 });
    if (h.kode === 'sesi') return habis(h);
    if (!h.ok) return status(h.pesan, true);
    status(''); idPenilaian = crypto.randomUUID(); tandaiDinilai(milik, id); await segarkanPenilaian();
  } finally { $('nilaiTeman').disabled = false; }
};
function ubahUrutan(fn) {
  const u = semuaUrutan()[kelas], ada = penyaji(u.jenis);
  fn(u.isi, u.isi.find((x) => !x.selesai && ada.has(x.id))); simpanUrutan(u);
}
$('aturPresentasi').onsubmit = (e) => {
  e.preventDefault();
  const jenis = document.querySelector('[name=penyaji]:checked').value;
  const isi = jenis === 'tim' ? timTetap(anggota()).map((t) => ({ id: t.nama.toLowerCase(), nama: t.nama, kali: Math.max(...t.anggota.map((m) => m.catatan.presentasi)), total: t.anggota.reduce((n, m) => n + totalKegiatan(m), 0) / t.anggota.length })) : anggota().map((m) => ({ id: m.nim, nama: m.nama, kali: m.catatan.presentasi, total: totalKegiatan(m) }));
  if (!isi.length) return status(jenis === 'tim' ? 'Belum ada tim di kelas ini. Isi dulu di Kelola > Tim.' : 'Belum ada mahasiswa di kelas ini.', true);
  status(''); simpanUrutan({ jenis, poin: Number($('poinPresentasi').value), isi: acakUrut(isi).sort((a, b) => a.kali - b.kali || a.total - b.total) }); // yang jarang presentasi lebih dulu, lalu yang jarang ikut kegiatan apa pun
};
$('selesaiPresentasi').onclick = () => {
  const { jenis, poin = 0 } = semuaUrutan()[kelas], ada = penyaji(jenis);
  let nims, daftarkan;
  ubahUrutan((isi, kini) => {
    kini.selesai = Math.max(0, ...isi.map((x) => x.selesai || 0)) + 1;
    if (!kini.tercatat) nims = ada.get(kini.id).nim;
    kini.tercatat = true;
    if (!$('pakaiTeman').checked && !kini.dinilai) { kini.sesi ??= crypto.randomUUID(); daftarkan = [kini, ada.get(kini.id)]; } // supaya tetap bisa dinilai setelah kelas
  });
  if (nims) catat(nims, 'presentasi', poin, 'Presentasi');
  if (penilaian) tutupPenilaian();
  if (daftarkan) daftarkanDosen(...daftarkan);
};
$('tunda').onclick = () => ubahUrutan((isi, kini) => { isi.push(...isi.splice(isi.indexOf(kini), 1)); });
$('mundur').onclick = () => ubahUrutan((isi) => { const akhir = Math.max(...isi.map((x) => x.selesai || 0)), x = isi.find((y) => y.selesai === akhir); delete x.selesai; isi.unshift(...isi.splice(isi.indexOf(x), 1)); status('Poinnya tetap tercatat. Batalkan lewat Beri poin kalau salah.'); });
$('ulangPresentasi').onclick = () => { if (confirm('Buat urutan baru? Urutan sekarang dan tanda selesainya hilang.')) simpanUrutan(undefined); };
