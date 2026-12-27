import type { Akun } from '../../../entities/akun';
import type { Catatan } from '../domain/rekap';

/** Kontrak data. Versi Appwrite cukup memenuhi antarmuka ini; layar tidak berubah. */
export interface RepoAbsensi {
  siswa(sekolah: Akun['sekolah']): Promise<Akun[]>;
  catatan(tanggal: string): Promise<Catatan[]>;
  simpan(c: Catatan): Promise<void>;
}

export function repoContoh(): RepoAbsensi {
  const isi: Catatan[] = [];
  const daftar: Akun[] = ['Siswa Contoh A', 'Siswa Contoh B', 'Siswa Contoh C']
    .map((nama, i) => ({ id: `s${i + 1}`, nama, peran: 'siswa', sekolah: 'MEDINA', rombel: 'X TSM 1' }));
  return {
    siswa: async s => daftar.filter(a => a.sekolah === s),
    catatan: async t => isi.filter(c => c.tanggal === t),
    simpan: async c => { isi.push(c); },
  };
}
