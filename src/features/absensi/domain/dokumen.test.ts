import { expect, test } from 'vitest';
import { dariSesi } from './dokumen';
test('sesi lama terbaca, dokumen lain diabaikan', () => {
  const d = { tipe: 'absen', kategori: 'praktik', tanggal: '2027-01-04', payload: '{"rows":{"a":{"s":"S","t":5,"m":"s","c":"x"}}}' };
  expect(dariSesi(d)).toEqual([{ siswaId: 'a', status: 'Sakit', tanggal: '2027-01-04', jenis: 'p', sumber: 'scan', waktu: 5, ket: 'x' }]);
  expect(dariSesi({ tipe: 'obs' })).toEqual([]);
});
