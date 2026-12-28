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

const KODE: Record<Status, string> = { Hadir: 'H', Sakit: 'S', Izin: 'I', Alpa: 'A' };
const ASAL = { guru: 'm', scan: 's', selfie: 'f' } as const;

/** Menaruh satu catatan ke isi sesi; baris siswa lain dan kolom yang tidak dikenal dibiarkan. */
export function sisipkan(payload: string | undefined, c: Catatan, rombel: string): { payload: string; hadir: number } {
  type Isi = { rows?: Record<string, Sel> } & Record<string, unknown>;
  const p: Isi = payload ? (JSON.parse(payload) as Isi) : { v: 2, j: c.jenis ?? 'h', rb: rombel, rn: rombel, ket: '', rows: {} };
  const ket = c.ket ?? p.rows?.[c.siswaId]?.c; // tanpa keterangan baru, yang lama dipertahankan; '' menghapusnya
  const rows = { ...p.rows, [c.siswaId]: { s: KODE[c.status], t: c.waktu, m: ASAL[c.sumber], ...(ket ? { c: ket } : {}) } };
  const hasil = JSON.stringify({ ...p, rows });
  if (hasil.length > 19900) throw new Error('Sesi ini terlalu besar untuk disimpan.');
  return { payload: hasil, hadir: Object.values(rows).filter(r => r.s === 'H').length };
}
