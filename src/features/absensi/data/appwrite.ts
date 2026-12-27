import type { Akun } from '../../../entities/akun';
import { keAkun } from '../../../entities/akun';
import { semua } from '../../../shared/api/appwrite';
import { dariSesi } from '../domain/dokumen';
import type { RepoAbsensi } from './repo';

/** Sambungan asli, sengaja HANYA MEMBACA sampai aturan simpan disamakan dengan aplikasi lama. */
export function repoAppwrite(): RepoAbsensi {
  return {
    bacaSaja: true,
    siswa: async sekolah => (await semua('akun'))
      .filter(d => String(d.peran).includes('siswa') && d.aktif !== false && (sekolah === 'ALL' || d.sekolah === sekolah))
      .map(d => keAkun(d.$id, d)).sort((a, b) => a.nama.localeCompare(b.nama, 'id')),
    catatan: async bulan => (await semua('observasi')).flatMap(dariSesi).filter(c => c.tanggal.startsWith(bulan)),
    simpan: async () => { throw new Error('Mode baca saja.'); },
  };
}
