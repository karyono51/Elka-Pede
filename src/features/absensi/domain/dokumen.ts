import type { Catatan, Status } from './rekap';

const STATUS: Record<string, Status> = { H: 'Hadir', S: 'Sakit', I: 'Izin', A: 'Alpa' };
type Sel = { s?: string; t?: number; m?: string; c?: string };

/** Dokumen sesi aplikasi lama (koleksi observasi, tipe 'absen') menjadi catatan per siswa. */
export function dariSesi(d: Record<string, unknown>): Catatan[] {
  if (d.tipe !== 'absen') return [];
  let rows: Record<string, Sel> = {};
  try { rows = (JSON.parse(String(d.payload ?? '{}')) as { rows?: Record<string, Sel> }).rows ?? {}; } catch { return []; }
  return Object.entries(rows).flatMap(([siswaId, r]) => {
    const status = STATUS[r.s ?? ''];
    return status ? [{ siswaId, status, tanggal: String(d.tanggal), jenis: d.kategori === 'praktik' ? 'p' as const : 'h' as const,
      sumber: r.m === 's' ? 'scan' as const : r.m === 'f' ? 'selfie' as const : 'guru' as const, waktu: r.t ?? 0, ket: r.c }] : [];
  });
}
