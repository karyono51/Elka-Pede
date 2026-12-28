import { expect, test } from 'vitest';
import { dariSesi, sisipkan } from './dokumen';
test('sesi lama terbaca, dokumen lain diabaikan', () => {
  const d = { tipe: 'absen', kategori: 'praktik', tanggal: '2027-01-04', payload: '{"rows":{"a":{"s":"S","t":5,"m":"s","c":"x"}}}' };
  expect(dariSesi(d)).toEqual([{ siswaId: 'a', status: 'Sakit', tanggal: '2027-01-04', jenis: 'p', sumber: 'scan', waktu: 5, ket: 'x' }]);
  expect(dariSesi({ tipe: 'obs' })).toEqual([]);
});

test('menambah siswa tidak menghapus baris lain', () => {
  const awal = sisipkan(undefined, { siswaId: 'a', tanggal: 'x', status: 'Hadir', sumber: 'guru', waktu: 1 }, 'Kelas X');
  const dua = sisipkan(awal.payload, { siswaId: 'b', tanggal: 'x', status: 'Alpa', sumber: 'scan', waktu: 2 }, 'Kelas X');
  expect(dua.hadir).toBe(1);
  expect(dariSesi({ tipe: 'absen', tanggal: 'x', payload: dua.payload }).map(c => `${c.siswaId} ${c.status}`)).toEqual(['a Hadir', 'b Alpa']);
});

test('ganti status tidak menghapus keterangan', () => {
  const c = { siswaId: 'a', tanggal: 'x', sumber: 'guru' as const };
  const awal = sisipkan(undefined, { ...c, status: 'Sakit', waktu: 1, ket: 'Demam' }, 'Kelas X');
  const lagi = sisipkan(awal.payload, { ...c, status: 'Izin', waktu: 2 }, 'Kelas X');
  expect(dariSesi({ tipe: 'absen', tanggal: 'x', payload: lagi.payload })[0]?.ket).toBe('Demam');
});
