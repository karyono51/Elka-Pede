export interface Baru { nama: string; kelas: 'X' | 'XI' | 'XII'; email: string }

/** Satu siswa per baris: Nama, Kelas, Email (boleh kosong). Pemisah: tab (salinan Excel) atau titik koma. */
export function uraiTempel(teks: string, sudahAda: readonly string[] = []): { baru: Baru[]; salah: string[] } {
  const ada = new Set(sudahAda.map(n => n.toLowerCase()));
  const baru: Baru[] = [], salah: string[] = [];
  teks.split('\n').forEach((baris, i) => {
    if (!baris.trim()) return;
    const [nama = '', kelas = '', email = ''] = baris.split(/\t|;/).map(x => x.trim());
    const k = kelas.toUpperCase();
    if (!nama || nama.length > 128 || (k !== 'X' && k !== 'XI' && k !== 'XII') || (email && !/^\S+@\S+\.\S+$/.test(email))) salah.push(`Baris ${i + 1}: periksa nama, kelas (X, XI, XII), atau email.`);
    else if (ada.has(nama.toLowerCase())) salah.push(`Baris ${i + 1}: ${nama} sudah ada.`);
    else { ada.add(nama.toLowerCase()); baru.push({ nama, kelas: k, email: email.toLowerCase() }); }
  });
  return { baru, salah };
}
