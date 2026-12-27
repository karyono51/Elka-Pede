import type { Catatan, Status } from './rekap';

export interface Baris { id: string; jumlah: Record<Status, number>; manual: number; scan: number; selfie: number; total: number; persen: number }

/** Rumus aplikasi lama: total = hari yang punya isian di kelas itu; % hadir = Hadir / total. */
export function bulanan(ids: readonly string[], data: readonly Catatan[]): { hari: string[]; baris: Baris[] } {
  const hari = [...new Set(data.filter(c => ids.includes(c.siswaId)).map(c => c.tanggal))].sort();
  const baris = ids.map(id => {
    const milik = data.filter(c => c.siswaId === id);
    const jumlah: Record<Status, number> = { Hadir: 0, Sakit: 0, Izin: 0, Alpa: 0 };
    milik.forEach(c => { jumlah[c.status]++; });
    const selfie = milik.filter(c => c.sumber === 'selfie').length;
    const scan = milik.filter(c => c.sumber === 'scan').length;
    const total = hari.length;
    return { id, jumlah, manual: milik.length - selfie - scan, scan, selfie, total, persen: total ? Math.round(jumlah.Hadir * 100 / total) : 0 };
  });
  return { hari, baris };
}
