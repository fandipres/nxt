// Dipakai halaman mahasiswa dan dosen.
const GAS_URL = 'https://script.google.com/macros/s/AKfycbxrtZ-VLlMY89Da0QUomuC_rOaSwubvmhiWnd8mHhLb7ZQ9yN3VU67A4WgpokJnMspcmQ/exec'; // alamat web app Apps Script, berakhiran /exec
// Server uji (node dev/server.js) hanya di port 8787; Live Server dan lainnya tetap memakai Google.
const API = location.port === '8787' ? '/api' : GAS_URL;
const $ = (id) => document.getElementById(id);
const tunggu = (ms) => new Promise((r) => setTimeout(r, ms));

// Apps Script membatasi permintaan bersamaan, jadi kegagalan sesaat dicoba lagi dengan jeda acak.
async function kirim(d) {
  if (!API) return { ok: false, pesan: 'Situs ini belum tersambung ke server.' };
  for (let i = 0; ; i++) {
    let h = { ok: false, kode: 'jaringan', pesan: 'Tidak bisa terhubung. Periksa internetmu, lalu coba lagi.' };
    // Tanpa header content-type JSON, karena Apps Script tidak melayani preflight CORS.
    try { h = await (await fetch(API, { method: 'POST', body: JSON.stringify(d), credentials: 'omit' })).json(); } catch {}
    if (h.kode === 'aksi') h.pesan = 'Versi server di Google belum diperbarui. Buat deployment versi baru.';
    if (!['sibuk', 'jaringan'].includes(h.kode) || i === 3) return h;
    await tunggu(1000 * 2 ** i + Math.random() * 1000);
  }
}
function el(nama, teks, atribut) { const e = document.createElement(nama); if (teks !== undefined) e.textContent = teks; return Object.assign(e, atribut); }
let matkul = {}; // { kelas: mata kuliah }, dari server
let semester = {}; // { kelas: semester }, dari server
// Mata kuliah kedua di satu kelas disimpan sebagai "IF-B - Basis Data"; yang ditampilkan cukup "IF-B".
const kelasSaja = (k) => { const akhir = ' - ' + (matkul[k] || '').replace(/[,|]/g, ''); return matkul[k] && k.toLowerCase().endsWith(akhir.toLowerCase()) ? k.slice(0, -akhir.length) : k; };
const labelKelas = (k) => (matkul[k] ? kelasSaja(k) + ': ' + matkul[k] : k);
const teksSemester = (k) => (semester[k] ? 'Semester ' + semester[k].replace(/^semester\s+/i, '') : '');
const ketKelas = (k) => [matkul[k] && 'Kelas ' + kelasSaja(k), teksSemester(k)].filter(Boolean).join(', ');
const namaMatkul = (k) => matkul[k] || 'Kelas ' + k; // untuk mahasiswa: mata kuliah dulu, bukan kelas
function acakUrut(daftar) {
  const a = [...daftar];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
const angka = (n) => n.toLocaleString('id-ID', { maximumFractionDigits: 2 });
const tanggal = (t) => new Date(t).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
const tanggalJam = (t) => tanggal(t) + ' pukul ' + new Date(t).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
const jamPertemuan = (p) => (p.mulai ? (p.selesai ? p.mulai + ' sampai ' + p.selesai : 'mulai ' + p.mulai) : '');
// daftar: [{ posisi, nama, poin, saya }], sudah urut.
function daftarPeringkat(daftar, saya = '(kamu)') {
  const ol = el('ol', undefined, { className: 'peringkat' });
  ol.append(...daftar.map((r, i) => {
    const li = el('li', undefined, { className: (i < 3 ? 'p' + (i + 1) : '') + (r.saya ? ' saya' : '') }), nama = el('span', r.nama);
    li.style.setProperty('--i', i);
    if (r.saya) nama.append(' ', el('small', saya));
    li.append(el('span', r.posisi), nama, el('span', angka(r.poin)));
    return li;
  }));
  return ol;
}
