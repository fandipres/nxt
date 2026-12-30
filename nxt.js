// Dipakai halaman mahasiswa dan dosen.
const GAS_URL = 'https://script.google.com/macros/s/AKfycbzK-0SEGZm7a9eJyRH9S4eme3esswRY6NgyGe_RuQtX4vUsbewFmcc_94bHcCLx1Rbj/exec'; // alamat web app Apps Script, berakhiran /exec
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
// Kelas yang dipakai lagi untuk mata kuliah atau semester lain disimpan sebagai "IF-B - Basis Data"; yang ditampilkan cukup "IF-B". Sama dengan kunciKelas_ di Code.gs.
const kelasSaja = (k) => [semester[k], matkul[k]].reduce((h, x) => { const akhir = ' - ' + (x || '').replace(/[,|]/g, ''); return x && h.toLowerCase().endsWith(akhir.toLowerCase()) ? h.slice(0, -akhir.length) : h; }, k);
// Semester terbaru di atas: urut tahun, lalu Ganjil, Genap, Pendek.
const urutKelas = (daftar) => { const s = (k) => (semester[k]?.match(/\d{4}/)?.[0] || '') + (semester[k] || ''); return [...new Set(daftar)].sort((a, b) => (s(a) < s(b) ? 1 : s(a) > s(b) ? -1 : a.localeCompare(b, 'id', { numeric: true }))); };
function isiPilihanKelas(select, daftar, kini) {
  const grup = [...new Set(daftar.map((k) => semester[k] || ''))], opsi = (k) => el('option', labelKelas(k), { value: k, selected: k === kini });
  select.replaceChildren(...(grup.length < 2 ? daftar.map(opsi) : grup.map((g) => { const o = el('optgroup', undefined, { label: g ? 'Semester ' + g : 'Tanpa semester' }); o.append(...daftar.filter((k) => (semester[k] || '') === g).map(opsi)); return o; })));
}
const labelKelas = (k) => (matkul[k] ? kelasSaja(k) + ': ' + matkul[k] : k);
const teksSemester = (k) => (semester[k] ? 'Semester ' + semester[k].replace(/^semester\s+/i, '') : '');
const ketKelas = (k) => [matkul[k] && 'Kelas ' + kelasSaja(k), teksSemester(k)].filter(Boolean).join(', ');
const namaMatkul = (k) => matkul[k] || 'Kelas ' + k; // untuk mahasiswa: mata kuliah dulu, bukan kelas
// Nilai presentasi: dosen dan teman di kolom terpisah, lalu gabungannya. Dipakai HP penyaji dan Kelola.
function tabelPenilaian(p) {
  const aspek = (p.dosen || p.rata || []).map((r) => r.aspek), t = el('table', undefined, { className: 'nilai-presentasi' }), badan = el('tbody'), nilai = (daftar, i) => (daftar ? angka(daftar[i].nilai) : '-');
  const kepala = el('tr'), atas = el('thead'); kepala.append(...['Skala 1 sampai 5', 'Dosen', ...(p.teman === false ? [] : ['Teman'])].map((x) => el('th', x, { scope: 'col' }))); atas.append(kepala);
  aspek.forEach((a, i) => { const tr = el('tr'); tr.append(el('th', a, { scope: 'row' }), el('td', nilai(p.dosen, i))); if (p.teman !== false) tr.append(el('td', nilai(p.rata, i))); badan.append(tr); });
  t.append(atas, badan); return t;
}
const ketGabungan = (p, cukup) => (p.gabungan === null ? (p.teman === false ? 'Belum dinilai dosen.' : 'Nilai gabungan muncul setelah dosen menilai.') : p.teman === false ? 'Nilai ' + angka(p.gabungan) + ' dari 100, dari dosen.' : 'Nilai gabungan ' + angka(p.gabungan) + ' dari 100, ' + (cukup ? 'dosen ' + p.bobot + '% dan teman ' + (100 - p.bobot) + '%.' : 'dari nilai dosen saja, karena penilai temannya kurang dari 3.'));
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
