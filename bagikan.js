// Kartu pencapaian untuk story dan postingan. Digambar di HP mahasiswa, tidak dikirim ke server.
// Isinya hanya poin permainan milik sendiri: tanpa NIM dan tanpa nilai akademik.
const UKURAN = { story: [1080, 1920, 250, 300], post: [1080, 1350, 80, 80] }; // lebar, tinggi, ruang atas dan bawah yang tertutup tombol Instagram atau WhatsApp

function pencapaian(p) {
  const r = p.peringkat, tim = (p.peringkatTim || []).find((t) => t.saya), hasil = [];
  if (r?.posisi && r.posisi <= 10) hasil.push({ pilihan: 'Peringkat ' + r.posisi, judul: 'Peringkat', besar: String(r.posisi), ket: 'dari ' + r.dari + ' mahasiswa' });
  if (tim && p.peringkatTim.length > 1 && tim.posisi <= 3) hasil.push({ pilihan: 'Tim peringkat ' + tim.posisi, judul: 'Tim ' + p.tim, besar: String(tim.posisi), ket: 'peringkat dari ' + p.peringkatTim.length + ' tim' });
  for (const l of (p.lencana || []).filter((l) => l.kini >= l.target).reverse()) hasil.push({ pilihan: 'Lencana ' + l.nama, judul: 'Lencana', besar: l.nama, ket: l.ket });
  if (p.total > 0) hasil.push({ pilihan: p.total + ' poin', judul: 'Terkumpul', besar: String(p.total), ket: 'poin di kelas' });
  return hasil;
}

async function gambarKartu(kanvas, x, jenis, nama, kelas) {
  await Promise.all(['800 100px "Barlow Condensed"', '600 100px "Barlow Condensed"'].map((f) => document.fonts.load(f)));
  const [L, T, atas, bawah] = UKURAN[jenis], g = kanvas.getContext('2d'), tepi = 84, lebar = L - tepi * 2;
  kanvas.width = L; kanvas.height = T;
  const huruf = (tebal, px) => { g.font = tebal + ' ' + px + 'px "Barlow Condensed", "Arial Narrow", sans-serif'; };
  // Teks panjang dipecah per kata, lalu dikecilkan sampai muat. Hasilnya tinggi blok teks.
  const tulis = (teks, y, px, warna, { tebal = 800, maks = 1, gambar = true } = {}) => {
    let baris;
    for (; ; px -= 4) {
      huruf(tebal, px); baris = [''];
      for (const kata of teks.split(/\s+/)) { const gabung = (baris.at(-1) + ' ' + kata).trim(); if (baris.at(-1) && g.measureText(gabung).width > lebar) baris.push(kata); else baris[baris.length - 1] = gabung; }
      if (px <= 32 || (baris.length <= maks && baris.every((b) => g.measureText(b).width <= lebar))) break;
    }
    g.fillStyle = warna;
    if (gambar) baris.slice(0, maks).forEach((b, i) => g.fillText(b, tepi, y + px * (.8 + i * .95), lebar));
    return px * (.8 + (Math.min(baris.length, maks) - 1) * .95);
  };
  const batas = T - bawah - 430; // awal panel terang
  g.fillStyle = '#244092'; g.fillRect(0, 0, L, T);
  g.fillStyle = '#3457b2'; g.beginPath(); g.moveTo(L, 0); g.lineTo(L, T); g.lineTo(L * .55, T); g.lineTo(L * .8, 0); g.fill();
  g.fillStyle = '#d6e4ff'; g.beginPath(); g.moveTo(0, batas); g.lineTo(L, batas - 110); g.lineTo(L, T); g.lineTo(0, T); g.fill();
  huruf(800, 130); g.fillStyle = '#fff'; g.fillText('Nxt', tepi, atas + 104);
  const titik = tepi + g.measureText('Nxt').width; g.fillStyle = '#e64626'; g.fillText('.', titik, atas + 104);

  const angkaSaja = /^\d+$/.test(x.besar), px = angkaSaja ? (jenis === 'story' ? 520 : 310) : jenis === 'story' ? 230 : 150, jarak = angkaSaja ? 50 : 50 + px * .2, isi = { maks: angkaSaja ? 1 : 3 };
  const tinggi = 80 + 40 + tulis(x.besar, 0, px, '#fff', { ...isi, gambar: false }) + jarak + 60, mulai = atas + 130;
  let y = mulai + (batas - 110 - mulai - tinggi) / 2;
  y += Math.max(80, tulis(x.judul, y, 100, '#d6e4ff')) + 40;
  y += tulis(x.besar, y, px, '#fff', isi) + jarak;
  tulis(x.ket, y, 72, '#fff', { tebal: 600 });

  y = batas + 40;
  if (nama) y += tulis(nama, y, 96, '#162050') + 28;
  tulis(kelas, y, 54, '#162050', { tebal: 600, maks: 2 });
  tulis('Your turn.', T - bawah - 150, 100, '#244092');
  tulis('nxt.fandipres.my.id', T - bawah - 44, 50, '#162050', { tebal: 600 });
}

let berkasKartu = null, kelasKartu = null, versiKartu = 0;
async function segarkanKartu() {
  const versi = ++versiKartu, kanvas = document.createElement('canvas'), x = pencapaian(kelasKartu)[$('pilihKartu').value], jenis = document.querySelector('[name=ukuranKartu]:checked').value;
  $('kirimKartu').disabled = true; berkasKartu = null;
  await gambarKartu(kanvas, x, jenis, $('namaKartu').checked ? $('nama').textContent : '', labelKelas(kelasKartu.kelas));
  const blob = await new Promise((r) => kanvas.toBlob(r, 'image/png'));
  if (versi !== versiKartu) return; // pilihannya sudah berganti selagi digambar
  if (!blob) { $('pesanKartu').textContent = 'Gambar tidak bisa dibuat di browser ini.'; return; }
  berkasKartu = new File([blob], 'nxt-' + jenis + '.png', { type: 'image/png' });
  URL.revokeObjectURL($('simpanKartu').href);
  $('gambarKartu').src = $('simpanKartu').href = URL.createObjectURL(blob); $('simpanKartu').download = berkasKartu.name;
  $('gambarKartu').alt = [x.judul, x.besar, x.ket].join(' ');
  $('kirimKartu').hidden = !navigator.canShare?.({ files: [berkasKartu] }); $('kirimKartu').disabled = false;
  $('pesanKartu').textContent = $('kirimKartu').hidden ? 'Browser ini tidak bisa membagikan gambar langsung. Simpan dulu, lalu unggah dari galeri.' : '';
}
function bukaKartu(p) {
  kelasKartu = p;
  $('pilihKartu').replaceChildren(...pencapaian(p).map((x, i) => el('option', x.pilihan, { value: i })));
  $('kartuBagikan').showModal(); segarkanKartu();
}
// Gambarnya sudah siap sebelum tombol ditekan, karena iPhone menolak berbagi kalau ada jeda setelah ketukan.
async function kirimKartu() {
  try { await navigator.share({ files: [berkasKartu] }); } catch (e) { if (e.name !== 'AbortError') $('pesanKartu').textContent = 'Tidak bisa dibagikan langsung. Simpan gambarnya, lalu unggah dari galeri.'; }
}
