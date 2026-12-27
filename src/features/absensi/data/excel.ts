import type { Akun } from '../../../entities/akun';
import type { Catatan } from '../domain/rekap';
import { bulanan } from '../domain/bulanan';

/** Tiga lembar seperti aplikasi lama: Rekap, Harian, Data. Pustaka dimuat hanya saat diekspor. */
export async function eksporExcel(siswa: Akun[], data: Catatan[], jenis: string, bulan: string, rombel: string) {
  const XLSX = await import('xlsx');
  const { hari, baris } = bulanan(siswa.map(s => s.id), data);
  const nama = (id: string) => siswa.find(s => s.id === id)?.nama ?? id;
  const sumber = (c: Catatan) => (c.sumber === 'selfie' ? 'Absen selfie' : c.sumber === 'scan' ? 'Scan barcode' : 'Manual guru');
  const lembar = {
    Rekap: [['No', 'Nama', 'Hadir', 'Sakit', 'Izin', 'Alpa', 'Jumlah hari', '% Hadir', 'Dari scan', 'Dari manual', 'Dari selfie'],
      ...baris.map((b, i) => [i + 1, nama(b.id), b.jumlah.Hadir, b.jumlah.Sakit, b.jumlah.Izin, b.jumlah.Alpa, b.total, b.persen, b.scan, b.manual, b.selfie])],
    Harian: [['No', 'Nama', ...hari],
      ...siswa.map((s, i) => [i + 1, s.nama, ...hari.map(h => data.find(c => c.siswaId === s.id && c.tanggal === h)?.status[0] ?? '')])],
    Data: [['Tanggal', 'Nama', 'Status', 'Sumber', 'Jam', 'Catatan'],
      ...data.filter(c => siswa.some(s => s.id === c.siswaId)).map(c => [c.tanggal, nama(c.siswaId), c.status, sumber(c), new Date(c.waktu).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }), c.ket ?? ''])],
  };
  const wb = XLSX.utils.book_new();
  for (const [judul, isi] of Object.entries(lembar)) {
    const ws = XLSX.utils.aoa_to_sheet(isi);
    ws['!cols'] = isi[0]!.map((_, i) => ({ wch: i === 1 ? 28 : 12 }));
    XLSX.utils.book_append_sheet(wb, ws, judul);
  }
  XLSX.writeFile(wb, `Absensi_${jenis}_${rombel.replaceAll(' ', '_')}_${bulan}.xlsx`);
}
