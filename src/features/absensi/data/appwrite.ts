import { keAkun, type Akun } from '../../../entities/akun';
import { ambil, semua, tulis } from '../../../shared/api/appwrite';
import { dariSesi, sisipkan } from '../domain/dokumen';
import type { Catatan } from '../domain/rekap';
import type { RepoAbsensi } from './repo';

const hash = (s: string) => Array.from(s).reduce((h, ch) => ((h << 5) + h + ch.charCodeAt(0)) >>> 0, 5381).toString(36);

/** Satu dokumen per pengisi, rombel, tanggal, dan jenis, seperti aplikasi lama. */
export function repoAppwrite(pengisi: Akun): RepoAbsensi {
  const rombelSiswa = new Map<string, string>();
  let antre: Promise<unknown> = Promise.resolve();

  const simpanSatu = async (c: Catatan) => {
    const rombel = rombelSiswa.get(c.siswaId) ?? 'Tanpa kelas';
    const jenis = c.jenis ?? 'h';
    const id = `ab-${c.tanggal.replaceAll('-', '').slice(2)}-${jenis}-${hash(rombel)}-${hash(pengisi.id)}`;
    const lama = await ambil('observasi', id);
    const isi = sisipkan(lama ? String(lama.payload) : undefined, c, rombel);
    await tulis('observasi', id, lama ? { payload: isi.payload, skor: isi.hadir, ts: Date.now() } : {
      tipe: 'absen', tanggal: c.tanggal, kategori: jenis === 'p' ? 'praktik' : 'hadir', payload: isi.payload, skor: isi.hadir, ts: Date.now(),
      guruId: pengisi.id, guru: pengisi.nama.slice(0, 120), pengamatId: pengisi.id, pengamat: pengisi.nama.slice(0, 120),
      mapel: jenis === 'p' ? 'Praktik' : 'Kehadiran', kelas: (rombel.split(' ')[1] ?? '-').slice(0, 8),
    }, !lama);
  };

  return {
    siswa: async sekolah => {
      const daftar = (await semua('akun'))
        .filter(d => String(d.peran).includes('siswa') && d.aktif !== false && (sekolah === 'ALL' || d.sekolah === sekolah))
        .map(d => {
          const a = keAkun(d.$id, d);
          if (sekolah === 'ALL' && d.sekolah === 'DF') a.rombel = `${a.rombel ?? 'Tanpa kelas'} (Darul Fatwa)`;
          return a;
        })
        .sort((a, b) => a.nama.localeCompare(b.nama, 'id'));
      daftar.forEach(a => rombelSiswa.set(a.id, a.rombel ?? 'Tanpa kelas'));
      return daftar;
    },
    catatan: async bulan => (await semua('observasi')).flatMap(dariSesi).filter(c => c.tanggal.startsWith(bulan)),
    // Disimpan berurutan supaya dua ketukan cepat tidak saling menimpa baris dalam satu dokumen.
    simpan: c => {
      const giliran = antre.then(() => simpanSatu(c));
      antre = giliran.catch(() => undefined);
      return giliran;
    },
  };
}
