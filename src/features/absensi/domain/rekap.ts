export type Status = 'Hadir' | 'Izin' | 'Sakit' | 'Alpa';
export interface Catatan { siswaId: string; tanggal: string; status: Status; jenis?: 'h' | 'p'; sumber: 'guru' | 'scan' | 'selfie'; waktu: number; ket?: string }

/** Satu status per siswa per hari: isian guru diutamakan, antar isian sejenis yang terbaru menang. */
export function gabung(catatan: readonly Catatan[]): Catatan[] {
  const peta = new Map<string, Catatan>();
  for (const c of catatan) {
    const k = `${c.siswaId}|${c.tanggal}|${c.jenis ?? 'h'}`;
    const lama = peta.get(k);
    const menang = !lama || ((c.sumber === 'selfie') === (lama.sumber === 'selfie') ? c.waktu > lama.waktu : lama.sumber === 'selfie');
    if (menang) peta.set(k, c);
  }
  return [...peta.values()];
}
