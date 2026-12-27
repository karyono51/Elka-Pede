export type Peran = 'admin' | 'guru' | 'siswa';
export type Sekolah = 'MEDINA' | 'DF' | 'ALL';
export interface Akun { id: string; nama: string; peran: Peran; sekolah: Sekolah; rombel?: string }

/** Kolom peran lama bisa berisi gabungan, misalnya "guru,pengujiin". Tanpa sekolah dianggap tidak cocok sekolah mana pun. */
export function keAkun(id: string, d: Record<string, unknown>): Akun {
  const p = String(d.peran ?? '');
  return {
    id, nama: String(d.nama ?? d.email ?? id),
    peran: p.includes('admin') ? 'admin' : p.includes('guru') ? 'guru' : 'siswa',
    sekolah: (d.sekolah === 'MEDINA' || d.sekolah === 'DF' ? d.sekolah : p.includes('admin') ? 'ALL' : '') as Sekolah,
    rombel: d.kelas ? `Kelas ${String(d.kelas)}` : undefined,
  };
}
