// ---- Pertanyaan anonim. Dipilih dari Kelola, jadi isi yang belum dibaca tidak pernah sampai ke layar ini.
let jedaTanya, mintaTanya = 0;
async function segarkanTanya() {
  clearTimeout(jedaTanya);
  if ($('tanya').hidden || !data || !token()) return;
  const minta = ++mintaTanya, h = await kirim({ aksi: 'lihatTanya', token: token(), kelas });
  if (minta !== mintaTanya || $('tanya').hidden) return;
  if (h.kode === 'sesi') return habis(h);
  if (h.ok) {
    const isi = h.tampil || 'Ada pertanyaan?';
    if ($('isiTanya').textContent !== isi) $('isiTanya').textContent = isi;
    $('isiTanya').classList.toggle('panjang', isi.length > 60);
    $('ketTanya').textContent = h.menunggu + ' pertanyaan menunggu. Kirim tanpa nama dari menu Live di nxt.fandipres.my.id';
  }
  jedaTanya = setTimeout(segarkanTanya, 5000);
}
