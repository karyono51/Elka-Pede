import { expect, test } from 'vitest';
import { uraiTempel } from './tempel';
test('baris benar diterima, ganda dan salah ditolak', () => {
  const r = uraiTempel('Ani\tx\nBudi;XI;budi@a.id\nani;X\nCici;7', []);
  expect(r.baru.map(s => `${s.nama} ${s.kelas}`)).toEqual(['Ani X', 'Budi XI']);
  expect(r.salah).toHaveLength(2);
});
