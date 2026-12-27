import { expect, test } from 'vitest';
import { kodeCek, uraiBarcode } from './barcode';
test('hanya kartu berkode benar yang diterima', () => {
  expect(uraiBarcode(`TBSM|s1|${kodeCek('s1')}`)).toBe('s1');
  expect(uraiBarcode('TBSM|s1|0000')).toBeNull();
});
