import { expect, test } from 'vitest';
import { bulanan } from './bulanan';
test('persen dihitung dari hari yang berisi di kelas', () => {
  const r = bulanan(['a', 'b'], [
    { siswaId: 'a', tanggal: '2027-01-04', status: 'Hadir', sumber: 'guru', waktu: 1 },
    { siswaId: 'b', tanggal: '2027-01-05', status: 'Sakit', sumber: 'selfie', waktu: 2 },
  ]);
  expect(r.hari).toHaveLength(2);
  expect(r.baris.map(b => b.persen)).toEqual([50, 0]);
});
