import { expect, test } from 'vitest';
import { gabung, type Catatan } from './rekap';
const c = (sumber: Catatan['sumber'], waktu: number, status: Catatan['status']): Catatan =>
  ({ siswaId: 's1', tanggal: '2027-01-04', sumber, waktu, status });
test('isian guru mengalahkan selfie yang lebih baru', () => {
  expect(gabung([c('guru', 1, 'Izin'), c('selfie', 2, 'Hadir')]).map(x => x.status)).toEqual(['Izin']);
});
test('antar guru yang terbaru menang', () => {
  expect(gabung([c('guru', 2, 'Sakit'), c('guru', 1, 'Alpa')]).map(x => x.status)).toEqual(['Sakit']);
});
