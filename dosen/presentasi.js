// ---- Presentasi. Urutan disimpan di browser ini per kelas: { jenis, isi: [{ id, selesai }] }, selesai = urutan selesainya.
const URUTAN = 'nxt_presentasi';
const semuaUrutan = () => JSON.parse(localStorage.getItem(URUTAN) || '{}');
function simpanUrutan(u) { localStorage.setItem(URUTAN, JSON.stringify({ ...semuaUrutan(), [kelas]: u })); gambarPresentasi(); }
const penyaji = (jenis) => new Map(jenis === 'tim' ? timTetap().map((t) => [t.nama.toLowerCase(), { nama: t.nama, anggota: t.anggota.map((m) => m.nama) }]) : hadir().map((m) => [m.nim, { nama: m.nama, anggota: [] }]));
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
  $('selesaiPresentasi').hidden = !p; $('tunda').hidden = sisa.length < 2; $('mundur').hidden = sisa.length === tampilan.length;
  const urut = [...tampilan.filter((x) => x.selesai).sort((a, b) => a.selesai - b.selesai), ...sisa];
  $('daftarPresentasi').replaceChildren(...urut.map((x, i) => {
    const li = el('li', undefined, { className: x === kini ? 'kini' : x.selesai ? 'sudah' : '' });
    if (x === kini) li.setAttribute('aria-current', 'step');
    li.append(el('b', i + 1), el('span', nama(x))); if (x.selesai) li.append(el('small', 'Selesai')); return li;
  }));
  const absenNya = u.isi.length - tampilan.length;
  $('ketAntrean').textContent = absenNya ? absenNya + ' lainnya tidak hadir hari ini, dan muncul lagi saat hadir.' : '';
}
function ubahUrutan(fn) {
  const u = semuaUrutan()[kelas], ada = penyaji(u.jenis);
  fn(u.isi, u.isi.find((x) => !x.selesai && ada.has(x.id))); simpanUrutan(u);
}
$('aturPresentasi').onsubmit = (e) => {
  e.preventDefault();
  const jenis = document.querySelector('[name=penyaji]:checked').value;
  const isi = jenis === 'tim' ? timTetap(anggota()).map((t) => ({ id: t.nama.toLowerCase(), nama: t.nama })) : anggota().map((m) => ({ id: m.nim, nama: m.nama }));
  if (!isi.length) return status(jenis === 'tim' ? 'Belum ada tim di kelas ini. Isi dulu kolom Tim di sheet TIM.' : 'Belum ada mahasiswa di kelas ini.', true);
  status(''); simpanUrutan({ jenis, isi: acakUrut(isi) });
};
$('selesaiPresentasi').onclick = () => ubahUrutan((isi, kini) => { kini.selesai = Math.max(0, ...isi.map((x) => x.selesai || 0)) + 1; });
$('tunda').onclick = () => ubahUrutan((isi, kini) => { isi.push(...isi.splice(isi.indexOf(kini), 1)); });
$('mundur').onclick = () => ubahUrutan((isi) => { const akhir = Math.max(...isi.map((x) => x.selesai || 0)), x = isi.find((y) => y.selesai === akhir); delete x.selesai; isi.unshift(...isi.splice(isi.indexOf(x), 1)); });
$('ulangPresentasi').onclick = () => { if (confirm('Buat urutan baru? Urutan sekarang dan tanda selesainya hilang.')) simpanUrutan(undefined); };
