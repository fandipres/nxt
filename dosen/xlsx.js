// Membaca berkas Excel (.xlsx) langsung di browser, tanpa pustaka dan tanpa mengunggah berkasnya.
// Hasil bacaXlsx: satu larik baris untuk tiap sheet. .xlsx adalah ZIP berisi XML.
async function bacaXlsx(berkas) {
  const b = new Uint8Array(await berkas.arrayBuffer()), v = new DataView(b.buffer), teks = new TextDecoder();
  let akhir = b.length - 22; while (akhir >= 0 && v.getUint32(akhir, true) !== 0x06054b50) akhir--;
  if (akhir < 0) throw new Error('bukan xlsx');
  const isi = {};
  for (let i = 0, p = v.getUint32(akhir + 16, true); i < v.getUint16(akhir + 10, true); i++) {
    const cara = v.getUint16(p + 10, true), besar = v.getUint32(p + 20, true), nama = v.getUint16(p + 28, true), lokal = v.getUint32(p + 42, true);
    isi[teks.decode(b.subarray(p + 46, p + 46 + nama))] = { cara, besar, awal: lokal + 30 + v.getUint16(lokal + 26, true) + v.getUint16(lokal + 28, true) };
    p += 46 + nama + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
  }
  const buka = async (x) => { const d = b.subarray(x.awal, x.awal + x.besar); return new DOMParser().parseFromString(x.cara ? await new Response(new Blob([d]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text() : teks.decode(d), 'application/xml'); };
  const semua = (e, nama) => [...e.getElementsByTagNameNS('*', nama)], tulisan = (e) => semua(e, 't').filter((t) => t.parentNode.localName !== 'rPh').map((t) => t.textContent).join('');
  const bersama = isi['xl/sharedStrings.xml'] ? semua(await buka(isi['xl/sharedStrings.xml']), 'si').map(tulisan) : [];
  const lembar = Object.keys(isi).filter((n) => /^xl\/worksheets\/[^/]+\.xml$/.test(n)).sort((a, c) => a.localeCompare(c, 'en', { numeric: true }));
  return Promise.all(lembar.map(async (n) => semua(await buka(isi[n]), 'row').map((r) => {
    const baris = [];
    for (const c of semua(r, 'c')) {
      const huruf = (c.getAttribute('r') || '').replace(/\d/g, ''), jenis = c.getAttribute('t'), nilai = semua(c, 'v')[0]?.textContent ?? '';
      baris[huruf ? [...huruf].reduce((t, h) => t * 26 + h.charCodeAt(0) - 64, 0) - 1 : baris.length] = jenis === 's' ? bersama[nilai] : jenis === 'inlineStr' ? tulisan(c) : jenis === 'b' ? (nilai === '1' ? 'TRUE' : 'FALSE') : !jenis && nilai ? String(Number(nilai)) : nilai;
    }
    return Array.from(baris, (x) => String(x ?? '').trim());
  })));
}

// Mencari baris judul yang memuat NIM, Nama, dan Email di sheet mana pun, lalu mengambil baris di bawahnya. salah: baris yang tidak bisa dipakai.
function susunMahasiswa(lembar) {
  const pola = { nim: /^(nim|no(mor|\.)? induk( mahasiswa)?)$/i, nama: /^nama\b/i, email: /^(alamat )?(e-?mail|surel)\b/i };
  let kurang = ['NIM', 'Nama', 'Email'];
  for (const baris of lembar) for (let i = 0; i < baris.length; i++) {
    const letak = Object.fromEntries(Object.entries(pola).map(([k, p]) => [k, baris[i].findIndex((x) => p.test(x))]));
    if (letak.nim < 0) continue;
    kurang = [['Nama', letak.nama], ['Email', letak.email]].filter(([, n]) => n < 0).map(([k]) => k);
    if (kurang.length) continue;
    const orang = [], salah = [], ada = new Set();
    for (const r of baris.slice(i + 1)) {
      const [nim, nama, email] = [letak.nim, letak.nama, letak.email].map((n) => r[n] || '');
      if (!nim && !email) continue;
      const sebab = !/^\d{4,20}$/.test(nim) ? 'NIM bukan angka' : ada.has(nim) ? 'NIM ganda' : !nama ? 'nama kosong' : !/^[^\s@,;<>]+@[^\s@,;<>]+$/.test(email) ? 'email salah' : '';
      if (sebab) salah.push((nim || nama || email) + ' (' + sebab + ')'); else { ada.add(nim); orang.push({ nim, nama, email: email.toLowerCase() }); }
    }
    return { orang, salah, kurang: [] };
  }
  return { orang: [], salah: [], kurang };
}

// Mencari baris judul yang memuat Soal, A, B, dan Kunci. Isian yang salah tetap dibawa (k = -1, n = null), supaya bisa dibetulkan di formulir.
function susunKuis(lembar) {
  const pola = { s: /^(soal|pertanyaan)$/i, A: /^((pilihan|opsi) )?a$/i, B: /^((pilihan|opsi) )?b$/i, C: /^((pilihan|opsi) )?c$/i, D: /^((pilihan|opsi) )?d$/i, k: /^(kunci|jawaban)( jawaban| benar)?$/i, n: /^poin$/i };
  for (const baris of lembar) for (let i = 0; i < baris.length; i++) {
    const letak = Object.fromEntries(Object.entries(pola).map(([k, p]) => [k, baris[i].findIndex((x) => p.test(x))]));
    if (['s', 'A', 'B', 'k'].some((k) => letak[k] < 0)) continue;
    return baris.slice(i + 1).map((r) => {
      const isi = (k) => r[letak[k]] || '', kunci = isi('k').toUpperCase();
      return { s: isi('s'), p: ['A', 'B', 'C', 'D'].map(isi), k: /^[A-D]$/.test(kunci) ? 'ABCD'.indexOf(kunci) : -1, n: letak.n < 0 ? 5 : /^\d+$/.test(isi('n')) ? Number(isi('n')) : null };
    }).filter((q) => q.s || q.p.some(Boolean));
  }
  return null;
}
if (typeof module !== 'undefined') module.exports = Object.assign(susunMahasiswa, { susunKuis });
